import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { CapturePlaceholder, type CaptureAsset } from '@/components/auth/capture-placeholder';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { captureAssetToBase64, type FaceVerificationResult, verifyDevelopmentFace } from '@/services/supabase/face';
import { useRegistration } from '@/state/registration-context';

export default function DevelopmentFaceTestScreen() {
  const { devRegistrationId, sellerPhotoPath } = useRegistration();
  const [asset, setAsset] = useState<CaptureAsset | null>(null);
  const [result, setResult] = useState<FaceVerificationResult>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!__DEV__) router.replace('/');
    else if (!devRegistrationId || !sellerPhotoPath) router.replace('/registration/seller-photo');
  }, [devRegistrationId, sellerPhotoPath]);

  if (!__DEV__) return null;

  async function verify() {
    if (!asset || !devRegistrationId) return;
    setLoading(true);
    setError(undefined);
    setResult(undefined);
    try {
      const imageBase64 = await captureAssetToBase64(asset);
      setResult(await verifyDevelopmentFace(devRegistrationId, imageBase64));
    } catch {
      setError('چہرے کی جانچ مکمل نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreen currentStep={6} subtitle="یہ صرف ڈویلپمنٹ ٹیسٹنگ کے لیے ہے۔" title="چہرے کی جانچ کریں" totalSteps={6} footer={<AuthButton label="رجسٹریشن جاری رکھیں" onPress={() => router.replace('/registration/password')} variant="text" />}>
      <View style={styles.content}>
        <CapturePlaceholder asset={asset} facing="front" guide="face" instruction="جس چہرے کی جانچ کرنی ہے اسے فریم کے درمیان رکھیں۔" onAsset={(next) => { setAsset(next); setError(undefined); setResult(undefined); }} onRetake={() => { setAsset(null); setError(undefined); setResult(undefined); }} title="جانچ کے لیے چہرے کی تصویر" />
        {result ? <View style={[styles.result, result.matched ? styles.match : styles.noMatch]}><UrduText tone={result.matched ? 'success' : 'error'} variant="label">{result.matched ? 'چہرہ مماثل ہے' : 'چہرہ مماثل نہیں ہے'}</UrduText><UrduText tone="secondary">مماثلت: {result.similarity.toFixed(2)}%</UrduText>{result.reason ? <UrduText tone="secondary" variant="caption">قابلِ موازنہ چہرہ نہیں ملا۔</UrduText> : null}</View> : null}
        {error ? <UrduText tone="error" style={styles.error}>{error}</UrduText> : null}
        <AuthButton disabled={!asset} label="چہرے کی جانچ کریں" loading={loading} onPress={verify} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: SPACING.lg },
  error: { textAlign: 'center' },
  result: { borderRadius: RADIUS.md, gap: SPACING.xs, padding: SPACING.md },
  match: { backgroundColor: '#ECF8EF', borderColor: '#BCE1C5', borderWidth: 1 },
  noMatch: { backgroundColor: '#FFF1F1', borderColor: '#F1B5B5', borderWidth: 1 },
});
