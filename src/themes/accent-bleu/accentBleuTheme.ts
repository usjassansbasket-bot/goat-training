// Thème MonSport : base neutre + accent bleu (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

export const accentBleuTheme = defineTheme({
  name: 'accent-bleu',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#1D4ED8', '#60A5FA'],
    '--color-accent-muted': ['#DBEAFE', '#1E3A8A'],
    '--color-text-accent': ['#1D4ED8', '#93C5FD'],
    '--color-icon-accent': ['#1D4ED8', '#93C5FD'],
    '--color-on-accent': ['#FFFFFF', '#0A0A0A'],
  },
});
