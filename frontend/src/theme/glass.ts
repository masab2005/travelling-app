import { theme } from '../theme';

// Card-only glass tokens. Keep the global light/dark palette untouched;
// internal surfaces get the login panel's frosted treatment with a subtle
// SafeSafar terracotta wash and a mode-aware base for readable content.
export const GLASS_SURFACE =
  theme.mode === 'dark'
    ? 'rgba(25, 23, 22, 0.70)'
    : 'rgba(255, 255, 255, 0.58)';

export const GLASS_RIM =
  theme.mode === 'dark'
    ? 'rgba(209, 122, 95, 0.30)'
    : 'rgba(184, 92, 67, 0.22)';

export const GLASS_WASH =
  theme.mode === 'dark'
    ? 'rgba(209, 122, 95, 0.12)'
    : 'rgba(184, 92, 67, 0.085)';

export const GLASS_HIGHLIGHT =
  theme.mode === 'dark'
    ? 'rgba(255, 255, 255, 0.12)'
    : 'rgba(255, 255, 255, 0.55)';

export const GLASS_BLUR_INTENSITY = theme.mode === 'dark' ? 30 : 40;
export const GLASS_BLUR_TINT = theme.mode === 'dark' ? 'dark' : 'light';
