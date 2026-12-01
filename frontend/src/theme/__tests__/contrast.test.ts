import { describe, expect, it } from '@jest/globals';
import { theme } from '../../theme';
import { contrastRatio } from '../contrast';

// WCAG 2.2 AA is the floor in DESIGN.md: 4.5:1 for normal text and
// 3:1 for large text, icons and borders. These are the text pairs
// the Airy revamp actually uses. Testing the tokens, not the
// screens, means a later colour tweak fails here instead of shipping
// a screen that is pretty and unreadable.
const AA_NORMAL = 4.5;
const AA_LARGE = 3;

describe('theme contrast', () => {
  it('body and heading text on canvas, surface and fields clear AA', () => {
    expect(contrastRatio(theme.colors.text, theme.colors.canvas)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.text, theme.colors.surface)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.textSubtle, theme.colors.canvas)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.textSubtle, theme.colors.surface)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.textSubtle, theme.colors.field)).toBeGreaterThanOrEqual(AA_NORMAL);
    
  });

  it('placeholder text is readable, because a hint is still text', () => {
    expect(contrastRatio(theme.colors.textMuted, theme.colors.field)).toBeGreaterThanOrEqual(AA_LARGE);
  });

  it('white on brand and on the pressed brand clears AA', () => {
    expect(contrastRatio(theme.colors.textInverse, theme.colors.brand)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.textInverse, theme.colors.brandPressed)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.link, theme.colors.surface)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.brand, theme.colors.brandSoft)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('semantic roles clear AA on their own tints', () => {
    expect(contrastRatio(theme.colors.danger.textBolder, theme.colors.danger.background)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.warning.textBolder, theme.colors.warning.background)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.success.textBolder, theme.colors.success.background)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(theme.colors.information.textBolder, theme.colors.information.background)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  // A disabled control is exempt from the AA floor, but a label that
  // cannot be read is a bad disabled control. 3:1 keeps it legible.
  it('the disabled Next label stays legible', () => {
    expect(contrastRatio(theme.wizard.nextDisabledText, theme.wizard.nextDisabledBackground)).toBeGreaterThanOrEqual(AA_LARGE);
  });
});
