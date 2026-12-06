import { Appearance } from 'react-native';

export const THEME_MODE_STORAGE_KEY = 'safesafar-theme-mode';

function readSavedThemeMode(): string | null {
  try {
    return typeof window === 'undefined'
      ? null
      : window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
  } catch {
    return null;
  }
}

// A saved light preference takes precedence over the OS on web; native
// startup applies its saved Appearance override before the app is shown.
const savedThemeMode = readSavedThemeMode();
const useDarkColors = savedThemeMode === 'light'
  ? false
  : Appearance.getColorScheme() === 'dark';

// Warm editorial travel palette, with severity colors kept semantic.
export const theme = {
  colors: {
    // Pure white page, the same as the reference travel apps. The
    // previous warm canvas read as aged paper; white reads as clean.
    canvas: '#F7F4EF',
    surface: '#FFFFFF',
    // Warm sand surfaces for grouped content, quiet chips and fields.
    muted: '#F1ECE5',
    mutedStrong: '#E7DED4',
    field: '#F1ECE5',
    surfaceSunken: '#F1ECE5',
    // Near-black text, cool. Never pure black.
    text: '#292724',
    textSubtle: '#6F675F',
    textMuted: '#8C857D',
    textDisabled: '#B9B9C2',
    textInverse: '#FFFFFF',
    textOnBrand: '#FFFFFF',
    // Brand. Solid on actions and active states, exactly as the
    // reference uses its accent; tints are only for quiet marking.
    brand: '#B85C43',
    brandPressed: '#984832',
    brandSoft: '#FFFFFF',
    link: '#9E4B35',
    backgroundBrandBold: '#B85C43',
    backgroundSelected: '#F4E4DC',
    borderSelected: '#B85C43',
    border: '#EDEDF0',
    hairline: '#EDEDF0',
    borderStrong: '#D8D8DE',
    borderInput: '#E4E4E9',
    borderFocused: '#B85C43',
    textSelected: '#9E4B35',
    // Photo wash only, never a surface.
    blanket: '#0A1018',
    // Semantic roles. Vivid colour means one thing only: safety.
    danger: {
      background: '#FFECEB',
      backgroundBold: '#C9372C',
      text: '#AE2E24',
      textBolder: '#5D1F1A',
      icon: '#C9372C',
      border: '#E2483D',
    },
    warning: {
      background: '#FFF5DB',
      backgroundBold: '#FBC828',
      text: '#9E4C00',
      textBolder: '#693200',
      textInverse: '#292A2E',
      icon: '#E06C00',
      border: '#E06C00',
    },
    success: {
      background: '#EFFFD6',
      backgroundBold: '#5B7F24',
      text: '#4C6B1F',
      textBolder: '#37471F',
      icon: '#6A9A23',
      border: '#6A9A23',
    },
    information: {
      background: '#E9F2FE',
      backgroundBold: '#1868DB',
      text: '#1558BC',
      textBolder: '#123263',
      icon: '#357DE8',
      border: '#357DE8',
    },
    ...(useDarkColors
      ? {
          canvas: '#1D1C1A', surface: '#292724', muted: '#34312E', mutedStrong: '#45403B',
          field: '#34312E', surfaceSunken: '#34312E', text: '#F7F1E9', textSubtle: '#C3BAB0',
          textMuted: '#A79D92', textDisabled: '#746C63', textOnBrand: '#FFFFFF', brand: '#D17A5F', brandPressed: '#8F422F',
          brandSoft: '#3A2D28', link: '#E5A08B', backgroundBrandBold: '#A14E38',
          backgroundSelected: '#3A2D28', borderSelected: '#D17A5F', border: '#48413B',
          hairline: '#48413B', borderStrong: '#655B52', borderInput: '#655B52',
          borderFocused: '#D17A5F', textSelected: '#E5A08B', blanket: '#0A0908',
          danger: { background: '#3B2524', backgroundBold: '#C9372C', text: '#FFB6AB', textBolder: '#FFE0DC', icon: '#FF8176', border: '#E86E63' },
          warning: { background: '#3A3021', backgroundBold: '#FBC828', text: '#FFCE81', textBolder: '#FFE3B3', textInverse: '#292A2E', icon: '#FFB24B', border: '#E6A13F' },
          success: { background: '#263321', backgroundBold: '#5B7F24', text: '#B6D68B', textBolder: '#D8EBC0', icon: '#9EC36C', border: '#8FAF5E' },
          information: { background: '#24313A', backgroundBold: '#357DE8', text: '#A8C9FF', textBolder: '#D5E5FF', icon: '#8FC0FF', border: '#6689A1' },
        }
      : {}),
  },
  mode: useDarkColors ? 'dark' : 'light',
  typography: {
    // The reference apps lead with a large, tight, bold headline and
    // let everything else be small. That contrast is most of what
    // reads as modern; a flat ramp reads as a form.
    display: {
      fontSize: 32,
      fontFamily: 'Poppins-Bold',
      fontWeight: '700' as const,
      lineHeight: 38,
      letterSpacing: -1,
    },
    question: {
      fontSize: 28,
      fontFamily: 'Poppins-Bold',
      fontWeight: '700' as const,
      lineHeight: 34,
      letterSpacing: -0.7,
    },
    sectionTitle: { fontSize: 19, fontFamily: 'Poppins-SemiBold', fontWeight: '700' as const, lineHeight: 25 },
    heading: { fontSize: 17, fontFamily: 'Poppins-SemiBold', fontWeight: '600' as const, lineHeight: 23 },
    // Body is 17pt: the minimum readable body size on a phone.
    body: { fontSize: 17, fontFamily: 'Poppins-Regular', fontWeight: '400' as const, lineHeight: 25 },
    bodySmall: { fontSize: 15, fontFamily: 'Poppins-Regular', fontWeight: '400' as const, lineHeight: 21 },
    secondary: { fontSize: 14, fontFamily: 'Poppins-Regular', fontWeight: '400' as const, lineHeight: 20 },
    label: {
      fontSize: 13,
      fontFamily: 'Poppins-SemiBold',
      fontWeight: '600' as const,
      lineHeight: 18,
      letterSpacing: 0,
    },
    caption: { fontSize: 12, fontFamily: 'Poppins-Regular', fontWeight: '400' as const, lineHeight: 16 },
    buttonLabel: { fontSize: 16, fontFamily: 'Poppins-SemiBold', fontWeight: '600' as const, lineHeight: 21 },
    metric: { fontSize: 26, fontFamily: 'Poppins-Bold', fontWeight: '700' as const, lineHeight: 30 },
    metricLarge: { fontSize: 32, fontFamily: 'Poppins-Bold', fontWeight: '700' as const, lineHeight: 36 },
  },
  spacing: {
    space050: 4,
    space100: 8,
    space150: 12,
    space200: 16,
    space300: 24,
    space400: 32,
    space500: 40,
  },
  radius: {
    xsmall: 2,
    small: 4,
    medium: 6,
    large: 8,
    xlarge: 12,
    // Two surface radii plus pill. Cards and sheets are 20; inputs
    // and compact controls 14; buttons and chips are pills.
    surface: 18,
    control: 12,
    full: 999,
  },
  elevation: {
    // Lighter than before. The references separate content with
    // whitespace, not with depth; a shadow on every card makes a
    // screen look heavy and busy. card is barely there on purpose.
    card: {
      color: '#12121A',
      opacity: 0.04,
      radius: 16,
      offsetY: 6,
      elevation: 1,
    },
    control: {
      color: '#12121A',
      opacity: 0.05,
      radius: 12,
      offsetY: 4,
      elevation: 1,
    },
    brand: {
      color: '#B85C43',
      opacity: 0.18,
      radius: 18,
      offsetY: 8,
      elevation: 5,
    },
    overlay: {
      color: '#12121A',
      opacity: 0.14,
      radius: 30,
      offsetY: 14,
      elevation: 14,
    },
  },
  motion: {
    duration: {
      instant: 0,
      xxshort: 50,
      xshort: 100,
      short: 150,
      medium: 200,
      long: 250,
      xlong: 400,
      xxlong: 600,
    },
    pressScale: 0.97,
    stagger: 40,
  },
  // Reference-driven auth values. The login and signup cards
  // replicate a reference design the user shared, so these numbers
  // come from that reference, not from the tokens above. The fields
  // are 80% of the card width, centred. The button straddles the
  // card's bottom edge: 56 tall, overlapping by 28, so the link
  // below needs a 52 top margin.
  auth: {
    cardRadius: 20,
    cardPadding: 24,
    fieldHeight: 56,
    fieldIconSize: 36,
    fieldIconGlyph: 20,
    fieldWidth: '80%' as const,
    buttonHeight: 56,
    buttonWidth: '60%' as const,
    buttonOverlap: 28,
    belowCardMarginTop: 52,
    logoMarkSize: 76,
    headingFontSize: 17,
    headingLetterSpacing: 1.5,
  },
  // Compact charcoal bottom navigation with a stationary active pill.
  tabs: {
    barHeight: 68,
    barMarginHorizontal: 0,
    barMarginBottom: 0,
    // Base tones for the dark glass dock; its frosted/translucent surfaces
    // are layered in TabBar.tsx so the scenery can show through underneath.
    barBackground: 'rgba(25, 25, 27, 0.72)',
    barBorder: 'rgba(255, 255, 255, 0.24)',
    barRadius: 999,
    iconSize: 21,
    iconActiveSize: 21,
    labelFontSize: 11,
    iconInactive: '#B0A69B',
    labelInactive: '#C3BAB0',
    iconActive: '#D17A5F',
    labelActive: '#D17A5F',
    selectedBackground: 'rgba(184, 92, 67, 0.28)',
    discSize: 48,
    discRestOffset: 12,
    discSink: 24,
    discSpring: { damping: 28, stiffness: 200 },
    dipHalfWidth: 34,
    dipRestDepth: 12,
    dipTravelDepth: 6,
    // Content under the bar needs this much bottom padding so the
    // last row is never hidden behind the floating bar.
    contentBottomPadding: 120,
    // The scrim behind the bar: content fades out under the floating
    // bar instead of colliding with it at full contrast.
    scrimHeight: 140,
  },
  // Home layout values: generous mobile gutters and a photo-led
  // upcoming-trip card.
  home: {
    screenMargin: 20,
    nextTripCardHeight: 200,
    tripPhotoSize: 64,
  },
  // Trip setup wizard values. One question per screen, a light step
  // header, and a Next button pinned at the bottom.
  wizard: {
    progressTrackHeight: 4,
    contentBottomPadding: 96,
    dropdownFieldHeight: 56,
    dropdownOptionHeight: 56,
    dropdownListMaxHeight: 400,
    sheetMaxHeightRatio: 0.72,
    calendarDayHeight: 48,
    interestChipMinHeight: 48,
    destinationPhotoHeight: 112,
    budgetSliderTrackHeight: 6,
    budgetSliderThumbSize: 26,
    budgetSliderHitHeight: 48,
    travelerCounterButtonSize: 52,
    nextButtonHeight: 56,
    nextDisabledBackground: '#EEEAE3',
    nextDisabledText: '#6F6A62',
  },
} as const;

export type Theme = typeof theme;
