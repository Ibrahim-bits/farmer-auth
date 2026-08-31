import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { UrduText } from './urdu-text';

type AuthTextInputProps = TextInputProps & { label: string; error?: string; helperText?: string };

export function AuthTextInput({ label, error, helperText, style, ...props }: AuthTextInputProps) {
  const supportingText = error ?? helperText;
  return (
    <View style={styles.container}>
      <UrduText variant="label" style={styles.label}>{label}</UrduText>
      <TextInput accessibilityLabel={label} placeholderTextColor={COLORS.textSecondary} style={[styles.input, error ? styles.inputError : undefined, style]} textAlign="right" {...props} />
      {supportingText ? <UrduText tone={error ? 'error' : 'secondary'} variant="caption" style={styles.supportingText}>{supportingText}</UrduText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  label: { paddingHorizontal: SPACING.xs },
  input: { backgroundColor: COLORS.inputBackground, borderColor: COLORS.border, borderRadius: RADIUS.md, borderWidth: 1, color: COLORS.text, fontSize: 18, minHeight: 58, paddingHorizontal: SPACING.md },
  inputError: { borderColor: COLORS.error },
  supportingText: { paddingHorizontal: SPACING.xs },
});
