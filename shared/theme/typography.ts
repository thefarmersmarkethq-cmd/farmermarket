/**
 * Agri-Culture Design System Typography Tokens
 * Dual font hierarchy: Montserrat (Display & Headers) + Manrope (Body & UI)
 */

const Platform = {
  select: <T>(obj: { ios?: T; android?: T; default?: T }): T => (obj.default ?? obj.ios ?? obj.android) as T,
};
type TextStyle = Record<string, any>;

export const fontFamilies = {
  // Heading Font (Montserrat)
  heading: {
    regular: 'Montserrat-Regular',
    medium: 'Montserrat-Medium',
    semiBold: 'Montserrat-SemiBold',
    bold: 'Montserrat-Bold',
    black: 'Montserrat-Black',
  },

  // Display Font (Montserrat)
  display: {
    semiBold: Platform.select({
      ios: 'Montserrat-SemiBold',
      android: 'Montserrat-SemiBold',
      default: 'Montserrat-SemiBold',
    }),
    bold: Platform.select({
      ios: 'Montserrat-Bold',
      android: 'Montserrat-Bold',
      default: 'Montserrat-Bold',
    }),
    black: Platform.select({
      ios: 'Montserrat-Black',
      android: 'Montserrat-Black',
      default: 'Montserrat-Black',
    }),
  },

  // Body Font (Manrope)
  body: {
    regular: Platform.select({
      ios: 'Manrope-Regular',
      android: 'Manrope-Regular',
      default: 'Manrope-Regular',
    }),
    medium: Platform.select({
      ios: 'Manrope-Medium',
      android: 'Manrope-Medium',
      default: 'Manrope-Medium',
    }),
    semiBold: Platform.select({
      ios: 'Manrope-SemiBold',
      android: 'Manrope-SemiBold',
      default: 'Manrope-SemiBold',
    }),
    bold: Platform.select({
      ios: 'Manrope-Bold',
      android: 'Manrope-Bold',
      default: 'Manrope-Bold',
    }),
  },
} as const;

export const fontWeights = {
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  black: '900' as const,
};

export const fontSizes = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const typographyScale = {
  // Hero / Display
  hero: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    fontFamily: fontFamilies.display.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,

  // Headline 1
  h1: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    fontFamily: fontFamilies.display.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,

  // Headline 2
  h2: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
    fontFamily: fontFamilies.display.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,

  // Headline 3 / Section Header
  h3: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.1,
    fontFamily: fontFamilies.display.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,

  // Subtitle / Card Title
  title: {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.semiBold,
    fontWeight: fontWeights.semiBold,
  } satisfies TextStyle,

  // Large Body (Inputs, CTA Buttons)
  bodyLarge: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.regular,
    fontWeight: fontWeights.regular,
  } satisfies TextStyle,

  bodyLargeSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.semiBold,
    fontWeight: fontWeights.semiBold,
  } satisfies TextStyle,

  // Standard Body
  body: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.regular,
    fontWeight: fontWeights.regular,
  } satisfies TextStyle,

  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.medium,
    fontWeight: fontWeights.medium,
  } satisfies TextStyle,

  bodySemiBold: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontFamily: fontFamilies.body.semiBold,
    fontWeight: fontWeights.semiBold,
  } satisfies TextStyle,

  // Caption / Metadata / Timestamp
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontFamily: fontFamilies.body.medium,
    fontWeight: fontWeights.medium,
  } satisfies TextStyle,

  captionBold: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontFamily: fontFamilies.body.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,

  // Micro / Overline / Badge Text
  overline: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
    fontFamily: fontFamilies.body.bold,
    fontWeight: fontWeights.bold,
  } satisfies TextStyle,
};

export type TypographyScale = typeof typographyScale;

export const typography = {
  fontFamilies,
  fontWeights,
  fontSizes,
  fonts: fontFamilies,
  sizes: fontSizes,
  typographyScale,
};

export type Typography = typeof typography;

export default typography;
