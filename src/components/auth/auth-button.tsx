import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { UrduText } from './urdu-text';

type AuthButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text';
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function AuthButton({ label, onPress, variant = 'primary', disabled = false, loading = false, icon, style, testID }: AuthButtonProps) {
  const isDisabled = disabled || loading;
  const iconColor = variant === 'primary' ? COLORS.white : COLORS.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[variant], isDisabled && styles.disabled, pressed && !isDisabled && styles.pressed, style]}
      testID={testID}>
      <View style={styles.content}>
        {loading ? <ActivityIndicator color={iconColor} /> : null}
        {!loading && icon ? <MaterialCommunityIcons color={iconColor} name={icon} size={21} /> : null}
        <UrduText tone={variant === 'primary' ? 'inverse' : 'default'} variant="label" style={styles.label}>{label}</UrduText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, borderRadius: RADIUS.md, justifyContent: 'center', paddingHorizontal: SPACING.lg },
  primary: { backgroundColor: COLORS.primary },
  secondary: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1 },
  text: { alignSelf: 'flex-end', minHeight: 44, paddingHorizontal: SPACING.sm },
  content: { alignItems: 'center', flexDirection: 'row-reverse', gap: SPACING.sm, justifyContent: 'center' },
  label: { textAlign: 'center' },
  pressed: { opacity: 0.86 },
  disabled: { backgroundColor: COLORS.disabled },
});
