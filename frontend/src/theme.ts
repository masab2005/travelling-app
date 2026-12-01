// Design tokens for SafeSafar. Components read from here and nowhere
// else: no hard-coded hex or sizes in components, so a rebrand is one
// file, not a search through every screen.
//
// The system is light and airy: a warm near-white canvas, white cards
// that lift on soft shadows rather than borders, filled fields instead
// of outlined ones, pill buttons, and generous space. There are no
// black or near-black surfaces anywhere in the app. Text is dark, but
// every painted surface is white, warm grey or brand blue, so the
// screen stays bright and the colour stays meaningful.
//
// The base is DESIGN.md (Atlassian adapted). The departures this app
// makes on purpose are listed in DESIGN.md under "Airy revamp".

export const theme = {
  colors: {
    // Pure white page, the same as the reference travel apps. The
    // previous warm canvas read as aged paper; white reads as clean.
    canvas: '#FFFFFF',
    surface: '#FFFFFF',
    // Cool neutral greys: search bars, quiet chips, input wells.
    // Cool, not warm: a warm grey next to blue looks dingy.
    muted: '#F4F4F6',
    mutedStrong: '#EBEBEF',
    field: '#F4F4F6',
    surfaceSunken: '#F4F4F6',
    // Near-black text, cool. Never pure black.
    text: '#111114',
    textSubtle: '#63636E',
    textMuted: '#7A7A86',
    textDisabled: '#B9B9C2',
    textInverse: '#FFFFFF',
    // Brand. Solid on actions and active states, exactly as the
    // reference uses its accent; tints are only for quiet marking.
    brand: '#1868DB',
    brandPressed: '#1257BC',
    brandSoft: '#EAF2FE',
    link: '#1868DB',
    backgroundBrandBold: '#1868DB',
    backgroundSelected: '#EAF2FE',
    borderSelected: '#1868DB',
    border: '#EDEDF0',
    hairline: '#EDEDF0',
    borderStrong: '#D8D8DE',
    borderInput: '#E4E4E9',
    borderFocused: '#1868DB',
    textSelected: '#1868DB',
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
  },
  typography: {
    // The reference apps lead with a large, tight, bold headline and
    // let everything else be small. That contrast is most of what
    // reads as modern; a flat ramp reads as a form.
    display: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 38,
      letterSpacing: -1,
    },
    question: {
      fontSize: 28,
      fontWeight: '700' as const,
      lineHeight: 34,
      letterSpacing: -0.7,
    },
    sectionTitle: { fontSize: 19, fontWeight: '700' as const, lineHeight: 25 },
    heading: { fontSize: 17, fontWeight: '600' as const, lineHeight: 23 },
    // Body is 17pt: the minimum readable body size on a phone.
    body: { fontSize: 17, fontWeight: '400' as const, lineHeight: 25 },
    bodySmall: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
    secondary: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
    label: {
      fontSize: 13,
      fontWeight: '600' as const,
      lineHeight: 18,
      letterSpacing: 0,
    },
    caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
    buttonLabel: { fontSize: 16, fontWeight: '600' as const, lineHeight: 21 },
    metric: { fontSize: 26, fontWeight: '700' as const, lineHeight: 30 },
    metricLarge: { fontSize: 32, fontWeight: '700' as const, lineHeight: 36 },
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
      color: '#1868DB',
      opacity: 0.28,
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
    logoMarkSize: 104,
    headingFontSize: 15,
    headingLetterSpacing: 2,
  },
  // The bottom bar, restored at the user's request: the dark floating
  // pill from the Dribbble "Tab Menu" shot with the raised circular
  // disc that travels between tabs. It was replaced in the Airy pass
  // and the user asked for it back by name, so it is the one dark
  // surface in the app and it is deliberate.
  //
  // The disc sinks, travels along the top edge as a blob, and rises
  // at the new tab, on a critically damped spring: damping 28 over
  // 2 * sqrt(200) gives a ratio of 0.99, so it settles without the
  // back-and-forth vibration the user asked to remove. The disc is
  // brand blue, never the reference lime. The bar's top edge dips in
  // a cradle under the disc via TabBarBackground's SVG path.
  tabs: {
    barHeight: 72,
    barMarginHorizontal: 16,
    barMarginBottom: 16,
    barBackground: '#0F110C',
    barRadius: 36,
    iconSize: 24,
    iconActiveSize: 28,
    labelFontSize: 12,
    iconInactive: '#A8AD95',
    labelInactive: '#A8AD95',
    iconActive: '#FFFFFF',
    labelActive: '#FFFFFF',
    discSize: 56,
    discRestOffset: 14,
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
  // Home layout values. The reference grammar: a pill search field,
  // a row of circular quick actions, then horizontally scrolling
  // photo cards that peek at the next one.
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
