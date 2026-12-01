// WearAgain Exact Editorial Color Palette & Design Tokens
export const colors = {
  // Brand Forest Greens
  forestGreen: '#173B2A',
  forestGreenDark: '#12261B',
  forestGreenLight: '#254E38',
  forestGreenHover: '#132E20',
  sage: '#8FA89B',
  sageLight: '#E3EFE5',
  sageMint: '#D7E7DE',

  // Warm Editorial Neutrals
  warmIvory: '#F3F5F0',
  background: '#F3F5F0',
  softBeige: '#EDF2EB',
  sand: '#E4EBE2',
  cardSand: '#F5F6F2',
  lightGrey: '#F3F5F0',
  taupe: '#B58D69',
  taupeLight: '#E6DFD3',

  // Surfaces & Text
  card: '#FFFFFF',
  cardSecondary: '#F7F8F5',
  border: '#DCE4DC',
  borderLight: '#E3E8E1',
  charcoal: '#171B19',
  text: '#171B19',
  textSecondary: '#666C68',
  textMuted: '#959B97',
  mutedGrey: '#8A918D',
  white: '#FFFFFF',

  // Accents & System
  amberWarm: '#D97706',
  sunYellow: '#F59E0B',
  terracotta: '#C86D51',
  success: '#183827',
  successLight: '#E8F5E9',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',

  // Tab & Navigation
  tabIconDefault: '#8A918D',
  tabIconSelected: '#183827',
};

export const typography = {
  headingFamily: 'System',
  bodyFamily: 'System',
  sizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    '2xl': 28,
    '3xl': 34,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const shadows = {
  sm: {
    shadowColor: '#171B19',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#171B19',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#171B19',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
};

export const darkColors = {
  // Brand Forest Greens (High Contrast)
  forestGreen: '#4CAF7D',
  forestGreenDark: '#2E7D52',
  forestGreenLight: '#388E5C',
  forestGreenHover: '#43A36E',
  sage: '#6B8F7F',
  sageLight: '#1E3028',
  sageMint: '#243D2F',

  // Deep Editorial Dark Backgrounds
  warmIvory: '#141715',
  background: '#141715',
  softBeige: '#1F2421',
  sand: '#262D29',
  cardSand: '#222824',
  lightGrey: '#222824',
  taupe: '#8B6E50',
  taupeLight: '#3D3530',

  // Surfaces & Text
  card: '#1F2421',
  cardSecondary: '#262D29',
  border: '#333D37',
  borderLight: '#2B332E',
  charcoal: '#F0F4F1',
  text: '#F0F4F1',
  textSecondary: '#A2B0A7',
  textMuted: '#6E7C73',
  mutedGrey: '#5A6360',
  white: '#FFFFFF',

  // Accents & System
  amberWarm: '#F5A623',
  sunYellow: '#FBBF24',
  terracotta: '#E07A5F',
  success: '#4CAF7D',
  successLight: '#1E3028',
  warning: '#F5A623',
  warningLight: '#3D3010',
  error: '#EF5350',
  errorLight: '#3D1010',

  // Tab & Navigation
  tabIconDefault: '#6E7C73',
  tabIconSelected: '#4CAF7D',
};
