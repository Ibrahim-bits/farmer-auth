import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthTextInput } from '@/components/auth/auth-text-input';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { setPassword, upsertSellerProfile } from '@/services/supabase/auth';
import { completeDevRegistration } from '@/services/supabase/dev-registration';
import { useRegistration } from '@/state/registration-context';

export default function PasswordScreen() {
  const { infoConfirmed, devRegistrationId, markPasswordCreated, phone, ocrData, sellerPhotoPath, cnicFrontPath, cnicBackPath } = useRegistration();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!infoConfirmed) router.replace('/registration/verify-info'); }, [infoConfirmed]);

  async function submit() {
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { setError('پاس ورڈ کم از کم 8 حروف اور ایک عدد پر مشتمل ہونا چاہیے۔'); return; }
    if (password !== confirmation) { setError('دونوں پاس ورڈ ایک جیسے نہیں ہیں۔'); return; }
    setError(undefined);
    setLoading(true);
    try {
      if (devRegistrationId) { await completeDevRegistration(devRegistrationId, password); }
      else if (isSupabaseConfigured && phone && ocrData) {
        await setPassword(password);
        await upsertSellerProfile({ ...ocrData, mobileE164: phone.e164, sellerPhotoPath, cnicFrontPath, cnicBackPath });
      }
      // Never place the password in registration context or persistent storage.
      markPasswordCreated();
      router.push('/registration/complete');
    } catch {
      setError('اکاؤنٹ مکمل نہیں ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  }

  if (!infoConfirmed) return null;
  const strength = password.length === 0 ? '' : password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password) ? 'مضبوط پاس ورڈ' : 'مزید مضبوط پاس ورڈ بنائیں';

  return (
    <AuthScreen currentStep={6} subtitle="اپنے اکاؤنٹ کے لیے محفوظ پاس ورڈ بنائیں۔" title="اپنا پاس ورڈ بنائیں" totalSteps={6} footer={<AuthButton label="واپس جائیں" onPress={() => router.back()} variant="text" />}>
      <View style={styles.form}>
        <AuthTextInput autoCapitalize="none" error={error} label="پاس ورڈ" onChangeText={(value) => { setPassword(value); setError(undefined); }} placeholder="کم از کم 8 حروف" secureTextEntry={!visible} value={password} />
        <AuthTextInput autoCapitalize="none" label="پاس ورڈ دوبارہ درج کریں" onChangeText={(value) => { setConfirmation(value); setError(undefined); }} secureTextEntry={!visible} value={confirmation} />
        <Pressable accessibilityRole="button" onPress={() => setVisible((value) => !value)} style={styles.toggle}>
          <MaterialCommunityIcons color={COLORS.primary} name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} />
          <UrduText tone="secondary" variant="caption">{visible ? 'پاس ورڈ چھپائیں' : 'پاس ورڈ دکھائیں'}</UrduText>
        </Pressable>
        {strength ? <UrduText tone={strength === 'مضبوط پاس ورڈ' ? 'success' : 'secondary'} variant="caption" style={styles.strength}>{strength}</UrduText> : null}
        <AuthButton label="آگے بڑھیں" loading={loading} onPress={submit} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: SPACING.lg }, toggle: { alignItems: 'center', alignSelf: 'flex-end', flexDirection: 'row-reverse', gap: SPACING.sm, minHeight: 44 }, strength: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.sm, padding: SPACING.sm, textAlign: 'center' } });
