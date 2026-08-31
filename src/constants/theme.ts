/** Shared visual tokens for the portable Farmer Marketplace auth module. */
export const COLORS = {
  background: '#F4FBF4',
  surface: '#FFFFFF',
  primary: '#317A43',
  primaryPressed: '#246334',
  primarySoft: '#E3F3E5',
  text: '#1D2B20',
  textSecondary: '#5E6E61',
  border: '#CFE1D1',
  inputBackground: '#FBFDFC',
  error: '#B42318',
  errorSoft: '#FEF0EE',
  success: '#197A3B',
  white: '#FFFFFF',
  disabled: '#AEBEB0',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  display: 30,
  title: 24,
  body: 16,
  label: 14,
  caption: 13,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#183A20',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
} as const;

// Compatibility exports for retained Expo starter helpers. New auth code uses
// the uppercase tokens above.
export const Colors = {
  light: {
    background: COLORS.background,
    backgroundElement: COLORS.surface,
    backgroundSelected: COLORS.primarySoft,
    text: COLORS.text,
    textSecondary: COLORS.textSecondary,
  },
  dark: {
    background: '#142016',
    backgroundElement: '#203124',
    backgroundSelected: '#2D5234',
    text: '#F4FBF4',
    textSecondary: '#BED0C0',
  },
} as const;

export type ThemeColor = keyof (typeof Colors)['light'];

export const Fonts = {
  mono: 'monospace',
} as const;

export const Spacing = {
  half: 4,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
} as const;

export const MaxContentWidth = 1120;
