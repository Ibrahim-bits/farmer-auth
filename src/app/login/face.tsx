import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { CapturePlaceholder, type CaptureAsset } from '@/components/auth/capture-placeholder';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { captureAssetToBase64, type FaceVerificationResult } from '@/services/supabase/face';
import { verifyDevelopmentLoginFace } from '@/services/supabase/login';
import { useLogin } from '@/state/login-context';

export default function LoginFaceScreen() {
  const { developmentLoginSession, clearDevelopmentLoginSession } = useLogin();
  const [asset, setAsset] = useState<CaptureAsset | null>(null);
  const [result, setResult] = useState<FaceVerificationResult>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (!developmentLoginSession) router.replace('/login' as never); }, [developmentLoginSession]);

  function continueToMarketplace() {
    clearDevelopmentLoginSession();
    router.replace('/marketplace' as never);
  }

  async function verify() {
    if (!asset || !developmentLoginSession) return;
    setLoading(true); setError(undefined); setResult(undefined);
    try {
      const nextResult = await verifyDevelopmentLoginFace(developmentLoginSession, await captureAssetToBase64(asset));
      setResult(nextResult);
    } catch (cause) {
      clearDevelopmentLoginSession();
      setError(cause instanceof Error ? cause.message : 'چہرے کی تصدیق مکمل نہیں ہو سکی۔');
    } finally { setLoading(false); }
  }

  return <AuthScreen subtitle="اپنے چہرے کو فریم کے اندر رکھیں اور اچھی روشنی میں تصویر لیں۔" title="چہرے کی تصدیق کریں" footer={<AuthButton label="لاگ اِن پر واپس جائیں" onPress={() => { clearDevelopmentLoginSession(); router.replace('/login' as never); }} variant="text" />}><View style={styles.content}>
    <CapturePlaceholder asset={asset} facing="front" guide="face" instruction="اپنا چہرہ فریم کے درمیان رکھیں۔" onAsset={(next) => { setAsset(next); setError(undefined); setResult(undefined); }} onRetake={() => { setAsset(null); setError(undefined); setResult(undefined); }} title="موجودہ چہرے کی تصویر" />
    {result ? <View style={[styles.result, result.matched ? styles.match : styles.noMatch]}><UrduText tone={result.matched ? 'success' : 'error'} variant="label">{result.matched ? 'رجسٹریشن کامیاب ہو گئی ہے' : 'چہرہ مماثل نہیں ہے'}</UrduText><UrduText tone="secondary">مماثلت: {result.similarity.toFixed(2)}%</UrduText>{result.matched ? <AuthButton label="مارکیٹ پلیس پر جائیں" onPress={continueToMarketplace} /> : null}</View> : null}
    {error ? <UrduText tone="error" style={styles.error}>{error}</UrduText> : null}
    <AuthButton disabled={!asset} label="چہرے کی تصدیق کریں" loading={loading} onPress={verify} />
  </View></AuthScreen>;
}

const styles = StyleSheet.create({ content: { gap: SPACING.lg }, error: { textAlign: 'center' }, result: { borderRadius: RADIUS.md, gap: SPACING.xs, padding: SPACING.md }, match: { backgroundColor: '#ECF8EF', borderColor: '#BCE1C5', borderWidth: 1 }, noMatch: { backgroundColor: '#FFF1F1', borderColor: '#F1B5B5', borderWidth: 1 } });
