# SafeSafar design system

This is the current system for the Expo app. It follows the supplied Figma mobile screens and the SafeSafar logo sheet. Use the existing token module in `src/theme.ts` instead of introducing screen-specific colors or spacing.

## Brand and surfaces

**Terracotta & Sand.** The light canvas is `#F7F4EF`, surfaces are white, grouped surfaces are `#F1ECE5`, text is `#292724`, and the primary brand is terracotta `#B85C43`. Dark appearance uses a warm charcoal canvas `#1D1C1A`, surface `#292724`, warm-gray grouping `#34312E`, off-white text `#F7F1E9`, and terracotta `#D17A5F`. The system appearance is the default; Settings → Appearance → Light mode can force the white/light palette and remembers the choice.

Severity is separate from brand: red communicates Alert (Class 2), amber communicates Caution (Class 1), green is reserved for positive/safe states, and blue-gray is neutral information. Pair every severity color with a text label and icon; never rely on color alone. Absence of assessment is neutral and must never be presented as safe.

## Type and layout

Use the bundled Poppins Regular, Medium, SemiBold and Bold faces. Screen titles are 28–32 px, section headings 19–22 px, body text 15–17 px, and metadata may be 12 px. Use sentence case, allow labels to wrap, and avoid clipped or ellipsized prose where it carries safety meaning.

Use a one-column layout on phones, 16–20 px page gutters, 8 px spacing increments, generous group spacing and a minimum 44 px touch target. Internal content cards use the auth panel's restrained frosted treatment: mode-aware BlurView, translucent surface, soft terracotta wash and fine rim. Keep the global canvas and palette unchanged, and preserve semantic alert/caution colors. Respect safe areas and keep content clear of the bottom navigation.

## Interaction and accessibility

Action buttons use the Expo-native liquid-ink treatment in `src/components/LiquidButton.tsx`: a clipped expanding fill and ripple, with hover/focus treatment on web and press feedback on touch. Keep each caller’s existing color tokens, semantic variant, dimensions and action; pass explicit palette overrides when a button is not a primary brand action. The animation follows the system reduced-motion preference and becomes immediate when motion is reduced. Interactive cards, selection chips and navigation tabs keep their distinct selection/navigation behavior. The four-item bottom dock is a slim floating capsule: Expo-native dark blur, translucent glass wash, fine highlight edge, warm selected-tab pill, and a one-turn 360-degree horizontal flip on hover/press (skipped for reduced motion). A small hover tooltip appears on web while touch-friendly labels remain visible. My trips uses the solid Font Awesome route glyph; the Home Plan a trip action uses the same route icon. Web-only Framer Motion/GSAP morphing is not imported; the native dock keeps the interaction accessible and Expo-compatible.

The Home screen follows the supplied `code.html` hierarchy: welcome and planning action first, then a responsive next-trip / historical-updates layout. Populate trip and notice content from app data; never hard-code sample safety outcomes, prices, or names. Login and signup panels use the supplied dark Vitra-style glass language: photo visible through a blurred translucent panel, subtle glass rim, translucent inputs and light text. Keep each submit button inside its panel; center the login recovery link. On successful signup, remove the confirmation card and focus the SafeSafar mark at center; scale/fade it into Home, skipping motion when the OS requests reduced motion. Avoid decorative motion that can delay access to important safety information. Use accessibility labels/states and minimum contrast AA for normal text.

## Product truth

The Alerts tab is a historical demo replay. Keep **Historical demo analysis — NOT LIVE** visible; a reload refreshes the local sample, not an NDMA/PMD feed. Label predictions by model class (Caution / Class 1 and Alert / Class 2). `class2_probability` is an uncalibrated model score, not a calibrated real-world danger probability, so do not present it as a percentage chance of danger. If no usable evidence exists, say **Assessment unavailable** and explicitly avoid implying clear conditions.
