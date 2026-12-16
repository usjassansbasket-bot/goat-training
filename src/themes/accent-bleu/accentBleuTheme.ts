// Thème MonSport : base ardoise + accent bleu (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {monsportTokens} from '../shared/monsportBase';

export const accentBleuTheme = defineTheme({
  name: 'accent-bleu',
  extends: neutralTheme,
  tokens: {
    ...monsportTokens,
    '--color-accent': ['#2563FF', '#3B76FF'],
    '--color-accent-muted': ['#DCE6FF', '#1B2A55'],
    '--color-text-accent': ['#1F55E0', '#7FA3FF'],
    '--color-icon-accent': ['#1F55E0', '#7FA3FF'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
  },
});
