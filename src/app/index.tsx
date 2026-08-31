import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';

export default function WelcomeScreen() {
  return (
    <AuthScreen footer={<UrduText tone="secondary" variant="caption" style={styles.footer}>کسانوں کے لیے آسان اور محفوظ بازار</UrduText>}>
      <View style={styles.hero}>
        <View accessibilityLabel="کسان مارکیٹ" style={styles.iconCircle}>
          <MaterialCommunityIcons color={COLORS.primary} name="sprout" size={48} />
        </View>
        <UrduText variant="display" style={styles.title}>کسان مارکیٹ</UrduText>
        <UrduText tone="secondary" style={styles.description}>اپنی پیداوار براہِ راست فروخت کریں</UrduText>
      </View>
      <View style={styles.actions}>
        <AuthButton icon="account-plus-outline" label="اکاؤنٹ بنائیں" onPress={() => router.push('/registration/phone')} />
        <AuthButton label="لاگ اِن کریں" onPress={() => router.push('/login' as never)} variant="secondary" />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingTop: SPACING.xxl },
  iconCircle: { alignItems: 'center', backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.xl, height: 104, justifyContent: 'center', marginBottom: SPACING.lg, width: 104 },
  title: { textAlign: 'center' },
  description: { marginTop: SPACING.sm, textAlign: 'center' },
  actions: { gap: SPACING.md },
  footer: { textAlign: 'center' },
});
