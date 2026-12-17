// Base visuelle MonSport : mélange d'une DA épurée (cartes sombres, grands chiffres, peu d'éléments)
// et d'une DA précise (ardoise bleutée, accent bleu vif, graphiques détaillés).
// Chaque valeur est [mode clair, mode sombre].
import type {TokenValue} from '@astryxdesign/core/theme';

export const monsportTokens: Record<string, TokenValue> = {
  // Fonds
  '--color-background-body': ['#F2F3F7', '#1F212A'],
  '--color-background-surface': ['#FFFFFF', '#282B36'],
  '--color-background-card': ['#FFFFFF', '#2A2D38'],
  '--color-background-popover': ['#FFFFFF', '#30333F'],
  '--color-background-muted': ['#ECEEF3', '#363946'],

  // Texte
  '--color-text-primary': ['#12141A', '#F4F5F8'],
  '--color-text-secondary': ['#636978', '#A3A8B6'],
  '--color-text-disabled': ['#9CA2AF', '#555B69'],
  '--color-icon-primary': ['#12141A', '#F4F5F8'],
  '--color-icon-secondary': ['#5E6472', '#8C92A1'],

  // Bords
  '--color-border': ['#12141A12', '#FFFFFF17'],
  '--color-border-emphasized': ['#DADDE5', '#2E3340'],
  '--color-border-control': ['#B9BFCC', '#454B59'],

  // Séries des graphiques : course, basket, muscu
  '--color-data-categorical-blue': ['#2563FF', '#3B76FF'],
  '--color-data-categorical-orange': ['#E8641E', '#F08A4B'],
  '--color-data-categorical-purple': ['#7C5CFF', '#B9A8FF'],
  '--color-data-neutral': ['#9CA2AF', '#4A5060'],

  // Formes : cartes très arrondies, contrôles en pilule douce
  '--radius-inner': '0.5rem',
  '--radius-element': '0.875rem',
  '--radius-container': '1.625rem',
  '--radius-page': '2rem',
};
