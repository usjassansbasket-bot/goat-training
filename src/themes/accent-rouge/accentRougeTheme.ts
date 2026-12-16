// Thème MonSport : base neutre + accent rouge (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

export const accentRougeTheme = defineTheme({
  name: 'accent-rouge',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#B91C1C', '#F87171'],
    '--color-accent-muted': ['#FEE2E2', '#7F1D1D'],
    '--color-text-accent': ['#B91C1C', '#FCA5A5'],
    '--color-icon-accent': ['#B91C1C', '#FCA5A5'],
    '--color-on-accent': ['#FFFFFF', '#0A0A0A'],
  },
});
