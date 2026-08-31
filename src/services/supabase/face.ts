import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import type { CaptureAsset } from '@/components/auth/capture-placeholder';
import { requireSupabase } from '@/lib/supabase/client';
import { validateImageAsset } from './storage';

export type FaceVerificationResult = {
  ok: boolean;
  matched: boolean;
  similarity: number;
  reason?: 'no_face_match' | 'no_comparable_face';
};

export async function captureAssetToBase64(asset: CaptureAsset) {
  const validationError = validateImageAsset(asset);
  if (validationError) throw new Error(validationError);

  if (Platform.OS !== 'web') {
    return FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }

  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error('Unable to read image');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image'));
    reader.onload = () => {
      const value = reader.result;
      if (typeof value !== 'string') return reject(new Error('Unable to read image'));
      resolve(value.replace(/^data:image\/(?:jpeg|jpg|png|webp);base64,/i, ''));
    };
    reader.readAsDataURL(blob);
  });
}

export async function verifyDevelopmentFace(
  registrationId: string,
  imageBase64: string,
): Promise<FaceVerificationResult> {
  const { data, error } = await requireSupabase().functions.invoke(
    'dev-verify-face',
    { body: { registration_id: registrationId, image_base64: imageBase64 } },
  );

  if (error || !data?.ok || typeof data.matched !== 'boolean' || typeof data.similarity !== 'number') {
    throw new Error(error?.message || 'چہرے کی جانچ مکمل نہیں ہو سکی۔');
  }

  return data as FaceVerificationResult;
}
