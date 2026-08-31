import { StyleSheet, Text, type TextProps } from 'react-native';

import { COLORS, TYPOGRAPHY } from '@/constants/theme';

type UrduTextProps = TextProps & {
  tone?: 'default' | 'secondary' | 'error' | 'success' | 'inverse';
  variant?: 'display' | 'title' | 'body' | 'label' | 'caption';
};

export function UrduText({ style, tone = 'default', variant = 'body', ...props }: UrduTextProps) {
  return <Text {...props} style={[styles.base, styles[variant], styles[tone], style]} />;
}

const styles = StyleSheet.create({
  base: { writingDirection: 'rtl', textAlign: 'right' },
  display: { fontSize: TYPOGRAPHY.display, fontWeight: '800', lineHeight: 44 },
  title: { fontSize: TYPOGRAPHY.title, fontWeight: '800', lineHeight: 36 },
  body: { fontSize: TYPOGRAPHY.body, fontWeight: '400', lineHeight: 28 },
  label: { fontSize: TYPOGRAPHY.label, fontWeight: '700', lineHeight: 22 },
  caption: { fontSize: TYPOGRAPHY.caption, fontWeight: '400', lineHeight: 21 },
  default: { color: COLORS.text },
  secondary: { color: COLORS.textSecondary },
  error: { color: COLORS.error },
  success: { color: COLORS.success },
  inverse: { color: COLORS.white },
});
