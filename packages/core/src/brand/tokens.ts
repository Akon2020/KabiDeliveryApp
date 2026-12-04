/**
 * Jetons de design Kabi Delivery.
 *
 * Couleurs de marque extraites des logos officiels :
 * - navy  #00247F : texte "Kabi" et silhouette du logo (logo.png)
 * - teal  #258675 : fond de la version couleur du logo (iconn.jpg)
 *
 * Contrastes vérifiés (WCAG 2.1) :
 * - blanc sur navy #00247F : 13.47
 * - blanc sur teal #258675 : 4.43 (grands textes et surfaces uniquement)
 * - blanc sur teal700 #1E6F61 : 6.0 (boutons et textes courants)
 */

export const palette = {
  navy50: '#EEF1FA',
  navy100: '#D5DCF1',
  navy300: '#7C8FCF',
  navy500: '#00247F',
  navy700: '#001A5C',
  navy900: '#0B1B3F',

  teal50: '#E9F4F2',
  teal100: '#C9E6E0',
  teal300: '#6DB7A9',
  teal500: '#258675',
  teal700: '#1E6F61',
  teal900: '#12443C',

  white: '#FFFFFF',
  gray50: '#F6F8FB',
  gray100: '#EDF1F5',
  gray200: '#DEE4EB',
  gray400: '#9AA6B6',
  gray500: '#64748B',
  gray600: '#5B6B85',
  gray800: '#26334A',

  green500: '#16A34A',
  green50: '#DCFCE7',
  amber500: '#B45309',
  amber50: '#FEF3C7',
  red500: '#DC2626',
  red50: '#FEE2E2',
  blue500: '#2563EB',
  blue50: '#DBEAFE',
} as const;

export const colors = {
  brandNavy: palette.navy500,
  brandTeal: palette.teal500,

  primary: palette.teal700,
  primaryHover: palette.teal900,
  primarySoft: palette.teal50,
  onPrimary: palette.white,

  secondary: palette.navy500,
  secondaryHover: palette.navy700,
  secondarySoft: palette.navy50,
  onSecondary: palette.white,

  background: palette.gray50,
  surface: palette.white,
  surfaceMuted: palette.gray100,
  border: palette.gray200,

  text: palette.navy900,
  textSecondary: palette.gray600,
  textMuted: palette.gray500,
  textInverse: palette.white,

  success: palette.green500,
  successSoft: palette.green50,
  warning: palette.amber500,
  warningSoft: palette.amber50,
  danger: palette.red500,
  dangerSoft: palette.red50,
  info: palette.blue500,
  infoSoft: palette.blue50,
} as const;

export type ColorToken = keyof typeof colors;

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'brand';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  neutral: { fg: palette.gray600, bg: palette.gray100 },
  info: { fg: palette.blue500, bg: palette.blue50 },
  success: { fg: palette.green500, bg: palette.green50 },
  warning: { fg: palette.amber500, bg: palette.amber50 },
  danger: { fg: palette.red500, bg: palette.red50 },
  brand: { fg: palette.teal700, bg: palette.teal50 },
};

/** Police proposée, proche des formes du logo. A charger avec expo-font et next/font. */
export const typography = {
  fontFamily: {
    heading: 'Poppins',
    body: 'Poppins',
  },
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 34,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.45,
  },
} as const;

/** Espacements sur une grille de 4. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
} as const;

export const shadows = {
  card: { color: palette.navy900, opacity: 0.06, radius: 12, offsetY: 4 },
  raised: { color: palette.navy900, opacity: 0.12, radius: 20, offsetY: 8 },
} as const;

/** Taille minimale d'une zone tactile (points). */
export const MIN_TOUCH_TARGET = 44;
