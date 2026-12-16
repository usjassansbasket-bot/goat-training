// Thème MonSport : base neutre + accent vert (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

export const accentVertTheme = defineTheme({
  name: 'accent-vert',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#15803D', '#4ADE80'],
    '--color-accent-muted': ['#DCFCE7', '#14532D'],
    '--color-text-accent': ['#15803D', '#86EFAC'],
    '--color-icon-accent': ['#15803D', '#86EFAC'],
    '--color-on-accent': ['#FFFFFF', '#0A0A0A'],
  },
});
