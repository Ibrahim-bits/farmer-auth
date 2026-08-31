import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, SPACING } from '@/constants/theme';
import { ProgressIndicator } from './progress-indicator';
import { UrduText } from './urdu-text';

type AuthScreenProps = {
  title?: string;
  subtitle?: string;
  currentStep?: number;
  totalSteps?: number;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthScreen({ title, subtitle, currentStep, totalSteps, children, footer }: AuthScreenProps) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', default: undefined })} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            {currentStep && totalSteps ? <ProgressIndicator currentStep={currentStep} totalSteps={totalSteps} /> : null}
            {title ? <UrduText variant="title" style={styles.title}>{title}</UrduText> : null}
            {subtitle ? <UrduText tone="secondary" style={styles.subtitle}>{subtitle}</UrduText> : null}
            {children}
          </View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: COLORS.background, flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: SPACING.lg },
  content: { flex: 1, gap: SPACING.lg, marginHorizontal: 'auto', maxWidth: 520, width: '100%' },
  title: { marginTop: SPACING.sm },
  subtitle: { marginTop: -SPACING.sm },
  footer: { marginHorizontal: 'auto', marginTop: SPACING.xl, maxWidth: 520, width: '100%' },
});
