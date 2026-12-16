// Thème MonSport : base ardoise + accent orange (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {monsportTokens} from '../shared/monsportBase';

export const accentOrangeTheme = defineTheme({
  name: 'accent-orange',
  extends: neutralTheme,
  tokens: {
    ...monsportTokens,
    '--color-accent': ['#D9560F', '#F07A3A'],
    '--color-accent-muted': ['#FFE7D9', '#4A2412'],
    '--color-text-accent': ['#C24A0B', '#FFA877'],
    '--color-icon-accent': ['#C24A0B', '#FFA877'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
  },
});
