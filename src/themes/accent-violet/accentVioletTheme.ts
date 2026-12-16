// Thème MonSport : base neutre + accent violet (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

export const accentVioletTheme = defineTheme({
  name: 'accent-violet',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#6D28D9', '#A78BFA'],
    '--color-accent-muted': ['#EDE9FE', '#4C1D95'],
    '--color-text-accent': ['#6D28D9', '#C4B5FD'],
    '--color-icon-accent': ['#6D28D9', '#C4B5FD'],
    '--color-on-accent': ['#FFFFFF', '#0A0A0A'],
  },
});
