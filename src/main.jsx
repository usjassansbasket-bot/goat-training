import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/anton';
import { App } from './App.jsx';
import { installSheetGesture } from './ui/sheetGesture.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

// Retour au toucher : Safari n'active :active que si la page écoute le toucher.
document.addEventListener('touchstart', () => {}, { passive: true });
installSheetGesture();

// Écran d'ouverture : le logo reste au moins 1,2 s, puis s'efface en fondu.
const splash = document.getElementById('splash');
if (splash) {
  const shown = performance.now();
  setTimeout(() => {
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 700);
  }, Math.max(0, 1200 - shown));
}
