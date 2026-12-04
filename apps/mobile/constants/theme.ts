import { colors, palette } from '@/domain/brand/tokens';

/**
 * Thème de l'application mobile, dérivé des jetons de marque (domain/brand/tokens.ts).
 * Les noms de clés historiques sont conservés pour éviter toute régression dans les écrans.
 */
export const theme = {
  brandTeal: colors.brandTeal,
  brandNavy: colors.brandNavy,
  primary: colors.primary,
  primaryLight: colors.primarySoft,
  primaryDark: palette.teal900,
  accent: colors.secondary,
  accentLight: colors.secondarySoft,
  bg: colors.background,
  surface: colors.surface,
  text: colors.text,
  textSecondary: colors.textSecondary,
  textLight: palette.gray400,
  success: colors.success,
  successLight: colors.successSoft,
  error: colors.danger,
  errorLight: colors.dangerSoft,
  border: colors.border,
  divider: colors.surfaceMuted,
} as const;

export const Colors = {
  light: {
    text: theme.text,
    background: theme.bg,
    tint: theme.primary,
    tabIconDefault: theme.textLight,
    tabIconSelected: theme.primary,
    icon: theme.textSecondary,
  },
  dark: {
    text: palette.gray100,
    background: palette.navy900,
    tint: palette.teal300,
    tabIconDefault: palette.gray500,
    tabIconSelected: palette.teal300,
    icon: palette.gray400,
  },
} as const;
