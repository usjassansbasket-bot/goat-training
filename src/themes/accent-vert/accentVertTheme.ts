// Thème MonSport : base ardoise + accent vert (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {monsportTokens} from '../shared/monsportBase';

export const accentVertTheme = defineTheme({
  name: 'accent-vert',
  extends: neutralTheme,
  tokens: {
    ...monsportTokens,
    '--color-accent': ['#15803D', '#34C46A'],
    '--color-accent-muted': ['#DCFCE7', '#143A24'],
    '--color-text-accent': ['#15803D', '#7EE2A5'],
    '--color-icon-accent': ['#15803D', '#7EE2A5'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
  },
});
