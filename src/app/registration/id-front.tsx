import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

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

export default function IdFrontScreen() {
  const {
    phoneVerified,
    devRegistrationId,
    markIdFrontConfirmed,
    setCnicFrontPath,
  } = useRegistration();

  const [asset, setAsset] = useState<CaptureAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Production requires phone verification.
    // Development bypass uses a dev registration UUID instead.
    if (!phoneVerified && !devRegistrationId) {
      router.replace('/registration/phone');
    }
  }, [phoneVerified, devRegistrationId]);

  async function saveImage() {
    if (!asset) return;

    setUploading(true);
    setError(undefined);

    try {
      const path = await uploadOwnedImage(
        'seller-documents',
        'cnic-front.jpg',
        asset,
      );

      setCnicFrontPath(path);
      markIdFrontConfirmed();

      router.push('/registration/id-back');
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
      currentStep={3}
      subtitle="شناختی کارڈ کو فریم کے اندر رکھیں۔"
      title="شناختی کارڈ کی تصویر لیں"
      totalSteps={6}
      footer={
        <AuthButton
          label="واپس جائیں"
          onPress={() => router.back()}
          variant="text"
        />
      }
    >
      <View style={styles.content}>
        <UrduText tone="secondary">
          شناختی کارڈ کے سامنے والے حصے کی تصویر لیں۔ کارڈ کے چاروں کنارے
          واضح نظر آنے چاہئیں۔
        </UrduText>

        <CapturePlaceholder
          asset={asset}
          error={error}
          instruction="کارڈ کو مستطیل فریم کے اندر رکھیں۔"
          onAsset={(next) => {
            setAsset(next);
            setError(undefined);
          }}
          onRetake={() => {
            setAsset(null);
            setError(undefined);
          }}
          title="CNIC کا سامنے والا حصہ"
        />

        <AuthButton
          disabled={!asset}
          label="تصویر محفوظ کریں"
          loading={uploading}
          onPress={saveImage}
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