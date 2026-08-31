import { router } from 'expo-router';
import {
  useEffect,
  useState,
} from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import {
  CapturePlaceholder,
  type CaptureAsset,
} from '@/components/auth/capture-placeholder';
import { UrduText } from '@/components/auth/urdu-text';
import { SPACING } from '@/constants/theme';
import { useRegistration } from '@/state/registration-context';
import { uploadOwnedImage } from '@/services/supabase/storage';

export default function SellerPhotoScreen() {
  const {
    phoneVerified,
    devRegistrationId,
    infoConfirmed,
    markSellerPhotoConfirmed,
    setSellerPhotoPath,
  } = useRegistration();

  const [asset, setAsset] =
    useState<CaptureAsset | null>(
      null,
    );

  const [uploading, setUploading] =
    useState(false);

  const [error, setError] =
    useState<string>();

  useEffect(() => {
    if (
      !phoneVerified &&
      !devRegistrationId
    ) {
      router.replace(
        '/registration/phone',
      );
    }
  }, [
    phoneVerified,
    devRegistrationId,
  ]);

  async function savePhoto() {
    if (!asset) return;

    setUploading(true);
    setError(undefined);

    try {
      const path =
        await uploadOwnedImage(
          'seller-faces',
          'seller-photo.jpg',
          asset,
        );

      setSellerPhotoPath(
        path,
      );

      markSellerPhotoConfirmed();

      /*
       * Development:
       * ID → OCR → information confirmation → password
       */
      if (
        __DEV__ &&
        devRegistrationId &&
        infoConfirmed
      ) {
        router.push(
          '/registration/password',
        );
        return;
      }

      /*
       * Production:
       * OTP → face → ID
       */
      router.push(
        '/registration/id-front',
      );
    } catch {
      setError(
        'تصویر محفوظ نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔',
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <AuthScreen
      currentStep={6}
      subtitle="یہ تصویر بعد میں آپ کی شناخت کی تصدیق کے لیے استعمال ہوگی۔"
      title="اپنی تصویر محفوظ کریں"
      totalSteps={6}
      footer={
        <AuthButton
          label="واپس جائیں"
          onPress={() =>
            router.back()
          }
          variant="text"
        />
      }
    >
      <View
        style={styles.content}
      >
        <UrduText tone="secondary">
          اپنا چہرہ بیضوی فریم کے اندر رکھیں اور اچھی روشنی میں صاف
          تصویر لیں۔
        </UrduText>

        <CapturePlaceholder
          asset={asset}
          error={error}
          facing="front"
          guide="face"
          instruction="اپنا چہرہ فریم کے درمیان رکھیں۔"
          onAsset={(next) => {
            setAsset(next);
            setError(undefined);
          }}
          onRetake={() => {
            setAsset(null);
            setError(undefined);
          }}
          title="چہرے کی واضح تصویر"
        />

        <AuthButton
          disabled={!asset}
          label="تصویر محفوظ کریں"
          loading={uploading}
          onPress={savePhoto}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: SPACING.lg,
  },
});
