// Petits sons et vibrations (bip de départ, métronome). Silencieux si le navigateur refuse.
let audio = null;
export function ctx() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  } catch {
    return null;
  }
}
export function beep(freq = 880, ms = 160, at = null, vol = 0.18) {
  const a = ctx();
  if (!a) return;
  const t = at ?? a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + ms / 1000);
}
export const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* rien */ } };
export const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
