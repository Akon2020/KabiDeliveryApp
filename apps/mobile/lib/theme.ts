import { createContext, useContext } from 'react';
import { colors, palette, type Tone } from '@/domain';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Theme {
  dark: boolean;
  bg: string;
  surface: string;
  /** Fond des champs, pastilles et zones secondaires posées sur une carte. */
  muted: string;
  border: string;
  text: string;
  textSecondary: string;
  placeholder: string;
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  link: string;
  star: string;
  danger: string;
  tones: Record<Tone, { fg: string; bg: string }>;
  mapLand: string;
  mapBlock: string;
  mapRoad: string;
  mapWater: string;
}

export const lightTheme: Theme = {
  dark: false,
  bg: '#F2F4F8',
  surface: palette.white,
  muted: '#F0F2F6',
  border: palette.gray200,
  text: colors.text,
  textSecondary: colors.textSecondary,
  placeholder: '#6F7C92',
  primary: palette.navy500,
  onPrimary: palette.white,
  accent: palette.teal700,
  onAccent: palette.white,
  link: palette.teal700,
  star: palette.amber500,
  danger: '#B91C1C',
  tones: {
    neutral: { fg: palette.gray600, bg: palette.gray100 },
    info: { fg: '#1D4ED8', bg: palette.blue50 },
    success: { fg: '#166534', bg: palette.green50 },
    warning: { fg: palette.amber500, bg: palette.amber50 },
    danger: { fg: '#B91C1C', bg: palette.red50 },
    brand: { fg: palette.teal700, bg: '#E7F2EF' },
  },
  mapLand: '#E4E9ED',
  mapBlock: '#F1F4F6',
  mapRoad: palette.white,
  mapWater: '#CDE2E9',
};

export const darkTheme: Theme = {
  dark: true,
  bg: '#08122F',
  surface: '#121F49',
  muted: '#1C2A5B',
  border: '#2A3970',
  text: '#F4F6FB',
  textSecondary: '#A9B4D0',
  placeholder: '#8C98B8',
  primary: '#3758C9',
  onPrimary: palette.white,
  accent: palette.teal700,
  onAccent: palette.white,
  link: palette.teal300,
  star: '#F0A04B',
  danger: '#FCA5A5',
  tones: {
    neutral: { fg: '#C3CCE2', bg: '#22305F' },
    info: { fg: '#A9BFFF', bg: '#1E2F70' },
    success: { fg: '#86EFAC', bg: '#12392F' },
    warning: { fg: '#F7B267', bg: '#40300F' },
    danger: { fg: '#FCA5A5', bg: '#4A1D2C' },
    brand: { fg: palette.teal300, bg: '#123B38' },
  },
  mapLand: '#101C42',
  mapBlock: '#1B2950',
  mapRoad: '#E7ECF7',
  mapWater: '#16364A',
};

export const ThemeContext = createContext<{ theme: Theme; textScale: number }>({
  theme: lightTheme,
  textScale: 1,
});

export const useTheme = () => useContext(ThemeContext).theme;

export const font = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;
