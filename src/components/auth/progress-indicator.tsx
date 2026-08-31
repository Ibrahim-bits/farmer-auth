import { StyleSheet, View } from 'react-native';

import { COLORS, RADIUS, SPACING } from '@/constants/theme';

type ProgressIndicatorProps = { currentStep: number; totalSteps: number };

export function ProgressIndicator({ currentStep, totalSteps }: ProgressIndicatorProps) {
  return <View accessibilityLabel={`مرحلہ ${currentStep} از ${totalSteps}`} style={styles.row}>{Array.from({ length: totalSteps }, (_, index) => <View key={index} style={[styles.segment, index < currentStep && styles.active]} />)}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', gap: SPACING.xs },
  segment: { backgroundColor: COLORS.border, borderRadius: RADIUS.pill, flex: 1, height: 5 },
  active: { backgroundColor: COLORS.primary },
});
