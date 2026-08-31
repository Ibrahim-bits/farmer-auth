import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthTextInput } from '@/components/auth/auth-text-input';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { otpGateway } from '@/services/auth/otp';
import { createDevRegistration } from '@/services/supabase/dev-registration';
import { useRegistration } from '@/state/registration-context';

export default function RegistrationOtpScreen() {
  const { phone, markPhoneVerified, setDevRegistrationId } = useRegistration();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!phone) router.replace('/registration/phone');
  }, [phone]);
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  async function verify() {
    if (!phone || !/^\d{6}$/.test(code)) {
      setError('براہِ کرم چھ ہندسوں کا تصدیقی کوڈ درج کریں۔');
      return;
    }
    setLoading(true);
    try {
      const verified = await otpGateway.verifyOtp(phone, code);
      if (!verified) { setError('کوڈ درست نہیں ہے۔'); return; }
      markPhoneVerified();
      router.push('/registration/seller-photo');
    } catch {
      setError('کوڈ درست نہیں ہے یا اس کی مدت ختم ہو گئی ہے۔');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!phone || secondsLeft > 0) return;
    setLoading(true);
    try {
      await otpGateway.resendOtp(phone);
      setSecondsLeft(30);
      setError(undefined);
    } catch {
      setError('نیا کوڈ بھیجا نہیں جا سکا۔ براہِ کرم دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  }

  async function bypassOtpForDevelopment() {
    if (!__DEV__) return;
    setLoading(true);
    try {
      if (!phone) throw new Error('Missing phone');
      const id = await createDevRegistration(phone.e164);
      setDevRegistrationId(id); markPhoneVerified(); router.push('/registration/id-front');
    } catch { setError('ترقیاتی اکاؤنٹ سے سائن اِن نہیں ہو سکا۔'); }
    finally { setLoading(false); }
  }

  return (
    <AuthScreen currentStep={2} subtitle={phone ? `آپ کے نمبر ${phone.display} پر تصدیقی کوڈ بھیجا گیا ہے۔` : undefined} title="تصدیقی کوڈ درج کریں" totalSteps={6} footer={<AuthButton label="واپس جائیں" onPress={() => router.back()} variant="text" />}>
      <View style={styles.form}>
        <AuthTextInput autoComplete="one-time-code" error={error} inputMode="numeric" keyboardType="number-pad" label="تصدیقی کوڈ درج کریں" maxLength={6} onChangeText={(value) => { setCode(value.replace(/\D/g, '')); setError(undefined); }} placeholder="------" textAlign="center" value={code} />
        <UrduText tone="secondary" variant="caption" style={styles.hint}>کوڈ چھ ہندسوں پر مشتمل ہے۔</UrduText>
        <AuthButton label="تصدیق کریں" loading={loading} onPress={verify} />
        <AuthButton disabled={secondsLeft > 0 || loading} label={secondsLeft > 0 ? `نیا کوڈ ${secondsLeft} سیکنڈ بعد` : 'نیا کوڈ بھیجیں'} onPress={resend} variant="secondary" />
        {process.env.NODE_ENV !== 'production' ? <Pressable accessibilityRole="button" onPress={bypassOtpForDevelopment} style={styles.devLink}><UrduText tone="secondary" variant="caption">OTP کے بغیر ٹیسٹنگ کے لیے آگے بڑھیں</UrduText></Pressable> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: SPACING.lg },
  hint: { textAlign: 'center' },
  devLink: { alignItems: 'center', padding: SPACING.sm },
});
