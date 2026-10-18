/**
 * Agri-Culture Design System Color Tokens
 * Exact palette definitions for Farmers Market Mobile Applications.
 */

export const colors = {
  // ==========================================================================
  // 1. PRIMARY FOREST GREENS
  // ==========================================================================
  primary: {
    DEFAULT: '#012d1d', // primary-950: Main brand tone, headings, navbar
    50: '#d8f3dc',
    100: '#b7e4c7',
    200: '#95d5b2',
    300: '#74c69d',
    400: '#52b788',
    500: '#40916c',
    600: '#2d6a4f',
    700: '#1b4332',
    800: '#012d1d',
    900: '#002114',
    // Semantic naming
    container: '#1b4332',
    onPrimary: '#ffffff',
    onContainer: '#86af99',
    inverse: '#a5d0b9',
    fixed: '#c1ecd4',
    fixedDim: '#a5d0b9',
    onFixed: '#002114',
    onFixedVariant: '#274e3d',
    brand: '#86af99',
  },

  // ==========================================================================
  // 2. SECONDARY OLIVE & ELECTRIC LIME ACCENTS
  // ==========================================================================
  secondary: {
    DEFAULT: '#516600', // Deep olive green
    container: '#c5f02e', // Electric lime / Chartreuse CTA
    onSecondary: '#ffffff',
    onContainer: '#556a00', // Dark olive text on lime
    fixed: '#c8f232',
    fixedDim: '#add500',
    onFixed: '#171e00',
    onFixedVariant: '#3d4d00',
    lime: '#c5f02e',
    olive: '#516600',
  },

  // ==========================================================================
  // 3. TERTIARY WARM SLATE
  // ==========================================================================
  tertiary: {
    DEFAULT: '#262622',
    container: '#3c3c37',
    onTertiary: '#ffffff',
    onContainer: '#a8a6a0',
  },

  // ==========================================================================
  // 4. AGRI-CULTURE SURFACE & NEUTRAL HIERARCHY
  // ==========================================================================
  surface: {
    DEFAULT: '#f7faf5', // Main app background
    background: '#f7faf5',
    dim: '#d8dbd6',
    bright: '#f7faf5',
    lowest: '#ffffff', // Pure white card surfaces
    low: '#f1f4f0', // Subtle card container
    container: '#ecefea', // Inputs, pill containers
    high: '#e6e9e4', // Skeleton loading base
    highest: '#e0e3df', // Card borders, dividers
    variant: '#e0e3df',
    tint: '#3f6653',
    inverse: '#2d312e',
    inverseOnSurface: '#eff2ed',
  },

  // ==========================================================================
  // 5. TEXT & TYPOGRAPHY COLORS
  // ==========================================================================
  text: {
    primary: '#191c1a', // High-contrast dark charcoal
    primaryDark: '#2b342e',
    secondary: '#414844', // Medium charcoal gray
    secondaryDark: '#414942',
    tertiary: '#717973', // Muted caption gray
    tertiaryDark: '#727971',
    muted: '#717973',
    white: '#ffffff',
    inverse: '#eff2ed',
    limeOnDark: '#c5f02e',
    darkOnLime: '#012d1d',
  },

  // ==========================================================================
  // 6. BORDER & OUTLINE TOKENS
  // ==========================================================================
  border: {
    DEFAULT: '#c1c8c2',
    outline: '#717973',
    variant: '#c1c8c2',
    light: '#e0e3df',
    dark: '#2d6a4f',
    subtle: 'rgba(1, 45, 29, 0.08)',
  },

  // ==========================================================================
  // 7. STATUS & FEEDBACK TOKENS
  // ==========================================================================
  feedback: {
    success: {
      DEFAULT: '#2e7d32',
      dark: '#15803d',
      light: '#16a34a',
      bg: '#e8f5e9',
      text: '#1b5e20',
      border: '#a5d6a7',
    },
    warning: {
      DEFAULT: '#f59e0b',
      dark: '#d97706',
      bg: '#fffbeb',
      text: '#b45309',
      border: '#fde68a',
    },
    error: {
      DEFAULT: '#ba1a1a',
      dark: '#93000a',
      light: '#ef4444',
      bg: '#ffdad6',
      text: '#93000a',
      border: '#ffb4ab',
    },
    info: {
      DEFAULT: '#0284c7',
      dark: '#0369a1',
      bg: '#e0f2fe',
      text: '#075985',
      border: '#bae6fd',
    },
  },
} as const;

/**
 * Status and Badge Semantic Color Mapping
 */
export const statusColors = {
  // Produce status
  fresh: {
    bg: colors.primary.fixed,
    text: colors.primary.onFixed,
    border: colors.primary.fixedDim,
  },
  organic: {
    bg: colors.primary.container,
    text: colors.secondary.container,
    border: colors.primary.DEFAULT,
  },
  verified: {
    bg: '#d8f3dc',
    text: '#012d1d',
    border: '#95d5b2',
  },
  spotlight: {
    bg: colors.secondary.container,
    text: colors.primary.DEFAULT,
    border: colors.secondary.fixedDim,
  },
  lowStock: {
    bg: '#fef3c7',
    text: '#92400e',
    border: '#fcd34d',
  },
  outOfStock: {
    bg: colors.feedback.error.bg,
    text: colors.feedback.error.text,
    border: colors.feedback.error.border,
  },

  // Order & Delivery status
  pending: {
    bg: colors.feedback.warning.bg,
    text: colors.feedback.warning.text,
    border: colors.feedback.warning.border,
  },
  processing: {
    bg: colors.surface.container,
    text: colors.text.secondary,
    border: colors.border.DEFAULT,
  },
  inTransit: {
    bg: colors.primary.container,
    text: colors.primary.onContainer,
    border: colors.primary.DEFAULT,
  },
  delivered: {
    bg: colors.feedback.success.bg,
    text: colors.feedback.success.text,
    border: colors.feedback.success.border,
  },
  cancelled: {
    bg: colors.feedback.error.bg,
    text: colors.feedback.error.text,
    border: colors.feedback.error.border,
  },
} as const;

export type ThemeColors = typeof colors;
