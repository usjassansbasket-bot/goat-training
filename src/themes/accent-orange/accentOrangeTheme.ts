// Thème MonSport : base neutre + accent orange (clair, sombre).
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

export const accentOrangeTheme = defineTheme({
  name: 'accent-orange',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#C2410C', '#FB923C'],
    '--color-accent-muted': ['#FFEDD5', '#7C2D12'],
    '--color-text-accent': ['#C2410C', '#FDBA74'],
    '--color-icon-accent': ['#C2410C', '#FDBA74'],
    '--color-on-accent': ['#FFFFFF', '#0A0A0A'],
  },
});
