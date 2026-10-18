/**
 * Unified Theme Export for Farmers Market Design System (Agri-Culture UI)
 */

import { colors, statusColors } from './colors';
import { fontFamilies, fontWeights, typographyScale } from './typography';
type ViewStyle = Record<string, any>;

export * from './colors';
export * from './typography';

export const borderRadius = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  full: 9999,
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  18: 72,
  20: 80,
  24: 96,
  base: 8,
  gutter: 16,
  touchTarget: 44,
} as const;

/**
 * Green-tinted organic elevation & shadow system
 * Uses #012d1d (primary forest green) shadow base instead of harsh black
 */
export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } satisfies ViewStyle,

  soft: {
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  } satisfies ViewStyle,

  card: {
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  } satisfies ViewStyle,

  level1: {
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 5,
  } satisfies ViewStyle,

  level2: {
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  } satisfies ViewStyle,

  level3: {
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.22,
    shadowRadius: 36,
    elevation: 12,
  } satisfies ViewStyle,
} as const;

export const theme = {
  colors,
  statusColors,
  fonts: fontFamilies,
  fontWeights,
  typography: typographyScale,
  borderRadius,
  spacing,
  shadows,
} as const;

export default theme;
