// Thème MonSport : base ardoise + accent rouge (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {monsportTokens} from '../shared/monsportBase';

export const accentRougeTheme = defineTheme({
  name: 'accent-rouge',
  extends: neutralTheme,
  tokens: {
    ...monsportTokens,
    '--color-accent': ['#D92D3A', '#FF5A63'],
    '--color-accent-muted': ['#FFE1E3', '#4A1519'],
    '--color-text-accent': ['#C0202D', '#FF9AA0'],
    '--color-icon-accent': ['#C0202D', '#FF9AA0'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
  },
});
