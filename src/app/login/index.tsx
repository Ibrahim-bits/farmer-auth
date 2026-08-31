import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthTextInput } from '@/components/auth/auth-text-input';
import { UrduText } from '@/components/auth/urdu-text';
import { SPACING } from '@/constants/theme';
import { validatePakistaniMobileNumber } from '@/services/auth/phone';
import { startDevelopmentLogin } from '@/services/supabase/login';
import { useLogin } from '@/state/login-context';

export default function LoginScreen() {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { setDevelopmentLoginSession } = useLogin();

  async function login() {
    const result = validatePakistaniMobileNumber(mobile);
    if (!result.valid) return setError(result.error);
    if (!password) return setError('براہِ کرم پاس ورڈ درج کریں۔');
    setLoading(true);
    setError(undefined);
    try {
      setDevelopmentLoginSession(await startDevelopmentLogin(result.phone.e164, password));
      router.push('/login/face' as never);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'لاگ اِن مکمل نہیں ہو سکا۔');
    } finally {
      setLoading(false);
    }
  }

  return <AuthScreen subtitle="اپنے محفوظ اکاؤنٹ میں داخل ہوں۔" title="لاگ اِن" footer={<AuthButton label="واپس جائیں" onPress={() => router.back()} variant="text" />}><View style={styles.form}>
    <UrduText tone="secondary" variant="caption" style={styles.note}>ڈویلپمنٹ لاگ اِن: موبائل نمبر، پاس ورڈ اور چہرے کی تصدیق ضروری ہے۔</UrduText>
    <AuthTextInput autoComplete="tel" error={error} inputMode="tel" keyboardType="phone-pad" label="موبائل نمبر" onChangeText={(value) => { setMobile(value); setError(undefined); }} placeholder="0300 1234567" value={mobile} />
    <AuthTextInput autoCapitalize="none" autoComplete="current-password" label="پاس ورڈ" onChangeText={(value) => { setPassword(value); setError(undefined); }} secureTextEntry value={password} />
    <AuthButton label="لاگ اِن" loading={loading} onPress={login} />
  </View></AuthScreen>;
}

const styles = StyleSheet.create({ form: { gap: SPACING.lg }, note: { textAlign: 'center' } });
