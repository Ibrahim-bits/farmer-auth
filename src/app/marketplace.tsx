import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, SPACING } from '@/constants/theme';

export default function MarketplacePlaceholder() {
  return <AuthScreen><View style={styles.content}><MaterialCommunityIcons color={COLORS.primary} name="storefront-outline" size={72} /><UrduText variant="title" style={styles.center}>مارکیٹ پلیس</UrduText><UrduText tone="secondary" style={styles.center}>لاگ اِن کامیاب ہو گیا۔ مارکیٹ پلیس جلد شامل کی جائے گی۔</UrduText><AuthButton label="پہلے صفحے پر جائیں" onPress={() => router.replace('/')} /></View></AuthScreen>;
}
const styles = StyleSheet.create({ content: { alignItems: 'center', flex: 1, gap: SPACING.lg, justifyContent: 'center' }, center: { textAlign: 'center' } });
