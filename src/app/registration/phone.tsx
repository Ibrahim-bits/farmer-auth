import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthTextInput } from '@/components/auth/auth-text-input';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { validatePakistaniMobileNumber } from '@/services/auth/phone';
import { otpGateway } from '@/services/auth/otp';
import { useRegistration } from '@/state/registration-context';
import { createDevRegistration } from '@/services/supabase/dev-registration';

export default function RegistrationPhoneScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [submittedPhone, setSubmittedPhone] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [devLoading, setDevLoading] = useState(false);
  const [devDiagnostic, setDevDiagnostic] = useState<string>();
  const { setPhone, setDevRegistrationId } = useRegistration();

  async function continueRegistration() {
    const result = validatePakistaniMobileNumber(phoneNumber);
    if (!result.valid) {
      setSubmittedPhone(undefined);
      setError(result.error);
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      await otpGateway.requestOtp(result.phone);
      setPhone(result.phone);
      setPhoneNumber(result.phone.display);
      setSubmittedPhone(result.phone.display);
      router.push('/registration/otp');
    } catch {
      setError('تصدیقی کوڈ بھیجا نہیں جا سکا۔ براہِ کرم دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  }

  async function bypassOtpForDevelopment() {
    if (process.env.NODE_ENV === 'production') return;
    const result = validatePakistaniMobileNumber(phoneNumber);
    if (!result.valid) { setError(result.error); return; }
    setDevLoading(true); setError(undefined); setDevDiagnostic(undefined);
    try { const id = await createDevRegistration(result.phone.e164); setPhone(result.phone); setDevRegistrationId(id); setDevLoading(false); router.push('/registration/id-front'); }
    catch (cause) { setError('ترقیاتی رجسٹریشن شروع نہیں ہو سکی۔'); setDevDiagnostic(cause instanceof Error ? cause.message.slice(0, 120) : 'Unknown error'); setDevLoading(false); }
  }

  return (
    <AuthScreen currentStep={1} subtitle="تصدیق کے لیے اپنا پاکستانی موبائل نمبر درج کریں۔" title="موبائل نمبر درج کریں" totalSteps={8} footer={<AuthButton label="واپس جائیں" onPress={() => router.back()} variant="text" />}>
      <View style={styles.form}>
        <View style={styles.infoCard}>
          <MaterialCommunityIcons color={COLORS.primary} name="shield-check-outline" size={25} />
          <UrduText tone="secondary" variant="caption" style={styles.infoText}>آپ کا نمبر صرف اکاؤنٹ کی حفاظت اور تصدیق کے لیے استعمال ہوگا۔</UrduText>
        </View>
        <AuthTextInput autoComplete="tel" error={error} helperText="مثال: 0300 1234567" inputMode="tel" keyboardType="phone-pad" label="اپنا موبائل نمبر درج کریں" onChangeText={(value) => { setPhoneNumber(value); if (error) setError(undefined); if (submittedPhone) setSubmittedPhone(undefined); }} placeholder="0300 1234567" value={phoneNumber} />
        {submittedPhone ? (
          <View accessibilityRole="alert" style={styles.pendingCard}>
            <MaterialCommunityIcons color={COLORS.success} name="check-circle-outline" size={22} />
            <UrduText tone="success" variant="caption" style={styles.pendingText}>نمبر {submittedPhone} درست ہے۔ تصدیقی کوڈ بھیجنے کی سہولت اگلے مرحلے میں شامل ہوگی۔</UrduText>
          </View>
        ) : null}
        <AuthButton icon="arrow-left" label="تصدیقی کوڈ حاصل کریں" loading={loading} onPress={continueRegistration} />
        {process.env.NODE_ENV !== 'production' ? <Pressable accessibilityRole="button" disabled={devLoading} onPress={bypassOtpForDevelopment} style={styles.devButton}><UrduText tone="secondary" variant="label">OTP کے بغیر ٹیسٹنگ کے لیے آگے بڑھیں</UrduText><UrduText tone="secondary" variant="caption">صرف ڈویلپمنٹ ٹیسٹنگ کے لیے</UrduText></Pressable> : null}
        {devDiagnostic ? <UrduText tone="secondary" variant="caption" style={styles.diagnostic}>ڈویلپمنٹ ایرر: {devDiagnostic}</UrduText> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: SPACING.lg },
  infoCard: { alignItems: 'flex-start', backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.md, flexDirection: 'row-reverse', gap: SPACING.sm, padding: SPACING.md },
  infoText: { flex: 1 },
  pendingCard: { alignItems: 'flex-start', backgroundColor: '#ECF8EF', borderColor: '#BCE1C5', borderRadius: RADIUS.md, borderWidth: 1, flexDirection: 'row-reverse', gap: SPACING.sm, padding: SPACING.md },
  pendingText: { flex: 1 },
  devButton: { alignItems: 'center', backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary, borderRadius: RADIUS.md, borderWidth: 1, gap: SPACING.xs, padding: SPACING.md },
  diagnostic: { textAlign: 'center' },
});
