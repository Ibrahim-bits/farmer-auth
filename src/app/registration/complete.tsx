import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, SPACING } from '@/constants/theme';
import { useRegistration } from '@/state/registration-context';

export default function RegistrationCompleteScreen() {
  const { reset } = useRegistration();

  const handleReturnToHome = () => {
    // Clear the completed registration state first.
    reset();

    // Return to the actual welcome page.
    // "/" is src/app/index.tsx, which contains:
    // "اکاؤنٹ بنائیں" and "لاگ اِن کریں"
    router.push('/');
  };

  return (
    <AuthScreen>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons
            color={COLORS.primary}
            name="check-circle-outline"
            size={72}
          />
        </View>

        <UrduText
          variant="title"
          style={styles.center}
        >
          اکاؤنٹ کامیابی سے بن گیا
        </UrduText>

        <UrduText
          tone="secondary"
          style={styles.center}
        >
          آپ کی رجسٹریشن مکمل ہو گئی ہے۔
        </UrduText>

        <AuthButton
          label="پہلے صفحے پر جائیں"
          onPress={handleReturnToHome}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flex: 1,
    gap: SPACING.lg,
    justifyContent: 'center',
  },

  iconCircle: {
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderRadius: 56,
    height: 112,
    justifyContent: 'center',
    width: 112,
  },

  center: {
    textAlign: 'center',
  },
});
