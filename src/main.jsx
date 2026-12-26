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
  // Sur iPhone, l'appli installée se « réveille » sans recharger : au retour, on regarde si une nouvelle version est en ligne.
  const current = document.querySelector('script[type=module][src*="assets/index-"]')?.getAttribute('src');
  const checkUpdate = async () => {
    try {
      const html = await (await fetch('./index.html', { cache: 'no-store' })).text();
      const latest = html.match(/assets\/index-[\w-]+\.js/)?.[0];
      if (latest && current && !current.includes(latest)) {
        navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
        window.location.reload();
      }
    } catch { /* hors connexion */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
  window.addEventListener('load', () => setTimeout(checkUpdate, 3000));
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
