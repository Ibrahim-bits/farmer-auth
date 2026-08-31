import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import type { CaptureAsset } from '@/components/auth/capture-placeholder';
import { requireSupabase } from '@/lib/supabase/client';
import { mapSupabaseError } from './errors';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MIN_IMAGE_DIMENSION = 320;

export function validateImageAsset(
  asset: CaptureAsset | null,
) {
  if (
    !asset?.uri ||
    !asset.width ||
    !asset.height
  ) {
    return 'تصویر درست نہیں ہے۔ براہِ کرم دوبارہ تصویر لیں۔';
  }

  if (
    asset.width < MIN_IMAGE_DIMENSION ||
    asset.height < MIN_IMAGE_DIMENSION
  ) {
    return 'تصویر کا سائز بہت چھوٹا ہے۔ براہِ کرم واضح تصویر لیں۔';
  }

  if (
    asset.fileSize &&
    asset.fileSize > MAX_IMAGE_BYTES
  ) {
    return 'تصویر بہت بڑی ہے۔ براہِ کرم دوبارہ تصویر لیں۔';
  }

  return undefined;
}

export async function uploadPrivateImage(
  bucket:
    | 'seller-documents'
    | 'seller-faces',
  path: string,
  asset: CaptureAsset,
) {
  const validationError =
    validateImageAsset(asset);

  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const client = requireSupabase();

    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();

    if (userError || !user) {
      throw (
        userError ??
        new Error('No authenticated user')
      );
    }

    if (!path.startsWith(`${user.id}/`)) {
      throw new Error(
        'Storage path is not owned by the authenticated user',
      );
    }

    if (Platform.OS !== 'web') {
      const info =
        await FileSystem.getInfoAsync(asset.uri);

      if (
        info.exists &&
        info.size &&
        info.size > MAX_IMAGE_BYTES
      ) {
        throw new Error(
          'Image exceeds size limit',
        );
      }
    }

    const response =
      await fetch(asset.uri);

    if (!response.ok) {
      throw new Error(
        'Unable to read image',
      );
    }

    const body =
      await response.arrayBuffer();

    const { error } =
      await client.storage
        .from(bucket)
        .upload(path, body, {
          contentType:
            asset.mimeType ||
            'image/jpeg',
          upsert: true,
        });

    if (error) {
      throw error;
    }

    return path;
  } catch (error) {
    const mapped =
      mapSupabaseError(error);

    if (
      mapped.code === 'unknown' &&
      mapped.message ===
        'Supabase request failed'
    ) {
      throw new Error(
        'تصویر اپ لوڈ نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔',
      );
    }

    throw mapped;
  }
}

/**
 * Development upload path.
 *
 * This does NOT require a Supabase Auth user.
 * Instead, the development registration UUID is sent
 * to the development Edge Function.
 */
export async function uploadDevImage(
  bucket:
    | 'seller-documents'
    | 'seller-faces',
  filename: string,
  asset: CaptureAsset,
  registrationId: string,
) {
  const validationError =
    validateImageAsset(asset);

  if (validationError) {
    throw new Error(validationError);
  }

  if (!registrationId) {
    throw new Error(
      'Development registration is missing.',
    );
  }

  const form = new FormData();

  form.append(
    'registrationId',
    registrationId,
  );

  form.append(
    'bucket',
    bucket,
  );

  form.append(
    'filename',
    filename,
  );

  const response =
    await fetch(asset.uri);

  if (!response.ok) {
    throw new Error(
      'Unable to read image',
    );
  }

  const imageBuffer =
    await response.arrayBuffer();

  const blob = new Blob(
    [imageBuffer],
    {
      type:
        asset.mimeType ||
        'image/jpeg',
    },
  );

  form.append(
    'file',
    blob,
    filename,
  );

  const supabase =
    requireSupabase();

  const {
    data,
    error,
  } = await supabase.functions.invoke(
    'dev-upload-registration-file',
    {
      body: form,
    },
  );

  if (error) {
    console.error(
      'Development upload error:',
      error.message,
    );

    throw new Error(
      error.message ||
        'تصویر اپ لوڈ نہیں ہو سکی۔',
    );
  }

  if (!data?.path) {
    throw new Error(
      'سرور نے تصویر کا راستہ واپس نہیں کیا۔',
    );
  }

  return data.path as string;
}

/**
 * Selects the correct upload implementation.
 *
 * DEV:
 *   development registration UUID → Edge Function
 *
 * PRODUCTION:
 *   authenticated Supabase user → private Storage
 */
export async function uploadOwnedImage(
  bucket:
    | 'seller-documents'
    | 'seller-faces',
  filename: string,
  asset: CaptureAsset,
) {
  const devId =
    __DEV__
      ? (
          globalThis as {
            __DEV_REGISTRATION_ID?: string;
          }
        ).__DEV_REGISTRATION_ID
      : undefined;

  if (devId) {
    return uploadDevImage(
      bucket,
      filename,
      asset,
      devId,
    );
  }

  const client =
    requireSupabase();

  const {
    data: { user },
    error,
  } =
    await client.auth.getUser();

  if (error || !user) {
    throw new Error(
      'No authenticated user',
    );
  }

  return uploadPrivateImage(
    bucket,
    `${user.id}/${filename}`,
    asset,
  );
}