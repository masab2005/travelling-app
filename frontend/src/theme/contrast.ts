// WCAG 2.2 relative luminance and contrast ratio, the two numbers the
// accessibility floor in DESIGN.md is measured in. Kept as a pure
// function so the token set can be checked by a test: a later token
// tweak that drops a text pair below 4.5:1 fails `npm test`, instead
// of shipping and being caught by luck.
//
// Hex values are six-digit #RRGGBB. The translucent border token is
// not a text colour, so it never reaches these functions.

export type Rgb = { r: number; g: number; b: number };

// Parses #RGB or #RRGGBB into 0-255 channels. Throws on anything
// else, so a typo in a token is a loud failure, not a silent 0.
export function parseHex(hex: string): Rgb {
  const value = hex.replace('#', '');
  const expanded =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Not a six-digit hex colour: ${hex}`);
  }
  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  };
}

// WCAG relative luminance: channels are linearised first, then
// weighted for human perception.
export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const channel = (value: number): number => {
    const scaled = value / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : Math.pow((scaled + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  );
}

// Contrast ratio from 1 (identical) to 21 (black on white). Order
// does not matter: the lighter colour is always the numerator.
export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
