// Thème MonSport : base ardoise + accent violet (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {monsportTokens} from '../shared/monsportBase';

export const accentVioletTheme = defineTheme({
  name: 'accent-violet',
  extends: neutralTheme,
  tokens: {
    ...monsportTokens,
    '--color-accent': ['#6D3DF5', '#8F6BFF'],
    '--color-accent-muted': ['#EDE7FF', '#2B1D5C'],
    '--color-text-accent': ['#5B2FE0', '#BFA9FF'],
    '--color-icon-accent': ['#5B2FE0', '#BFA9FF'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
  },
});
