// Côté athlète : partager son suivi avec un coach, et l'envoi automatique qui va avec.
import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Share2 } from 'lucide-react';
import { Tile } from './Tile.jsx';
import { showToast } from './Toast.jsx';
import { useSetting, useCollection } from './hooks.js';
import { codeText, markApplied, openShare, pushShare, shareData, shareState, stopShare } from '../lib/coach.js';
import { today } from '../lib/dates.js';

const EVENT = 'goat-share';
const changed = () => window.dispatchEvent(new Event(EVENT));

// Envoie le suivi quand quelque chose change ou quand l'appli revient à l'écran, et installe le programme posé par le coach.
export function useCoachShare({ isReady, sessions, goals, profile, program, planning, prefs, saveProgram }) {
  const latest = useRef(null);
  latest.current = { sessions, goals, profile, program, planning, prefs, saveProgram };
  const running = useRef(false);
  const again = useRef(false);
  const run = useRef(null);
  run.current = async () => {
    if (!shareState()) return;
    if (running.current) { again.current = true; return; }
    running.current = true;
    try {
      const l = latest.current;
      const r = await pushShare(l.profile?.answers?.prenom || '', shareData({ ...l, applied: shareState()?.applied, today: today() }));
      if (r?.ended) showToast({ text: 'Le partage avec ton coach est terminé.' });
      if (r && 'program' in r) {
        await latest.current.saveProgram(r.program);
        markApplied(r.program_at);
        again.current = true;
        showToast({ text: r.program ? 'Ton coach a mis à jour ton programme' : 'Ton coach a retiré ton programme' });
      }
      changed();
    } catch { /* hors ligne : on réessaiera au prochain changement */ }
    running.current = false;
    if (again.current) { again.current = false; setTimeout(() => run.current(), 1500); }
  };
  useEffect(() => {
    if (!isReady) return undefined;
    const id = setTimeout(() => run.current(), 3000);
    return () => clearTimeout(id);
  }, [isReady, sessions, goals, profile, program, planning, prefs.pain_log, prefs.hr, prefs.guard]);
  useEffect(() => {
    const onShow = () => document.visibilityState === 'visible' && latest.current.sessions && run.current();
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);
}

export function ShareCoachTile({ sessions, profile, prefs }) {
  const [program] = useSetting('program');
  const [planning] = useSetting('planning');
  const goals = useCollection('goals');
  const [st, setSt] = useState(shareState);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const on = () => setSt(shareState());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const run = async (fn) => {
    setBusy(true); setErr(null);
    try { await fn(); } catch (e) { setErr(e.message); }
    setBusy(false); setSt(shareState());
  };
  const open = () => run(() => openShare(profile?.answers?.prenom || '', shareData({ sessions, goals: goals || [], profile, program, planning, prefs, today: today() })));
  const isExpired = st?.code && Date.now() - st.code_at > 24 * 3600e3;
  const share = async () => {
    const text = `Mon code GOAT Training pour suivre mes séances : ${codeText(st.code)} (valable 24 h)`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); showToast({ text: 'Code copié' }); }
    } catch { /* partage annulé */ }
  };
  return (
    <Tile icon={Share2} title="Partager avec mon coach" note={!st ? 'Il suit tes séances et fait ton programme' : st.linked ? 'Ton coach te suit' : 'En attente de ton coach'}>
      {!st && (
        <>
          <Text color="secondary">Ton coach verra tes séances (distance, allure, cœur, ressenti et notes), ton profil, tes objectifs, tes douleurs et ta progression. Il pourra créer et modifier ton programme.</Text>
          <Text size="sm" color="secondary">Jamais partagés : tes traces GPS, ton cycle, tes créneaux perso et tes sorties venues de Strava. Les données passent par un espace en ligne ; tu peux couper et tout effacer quand tu veux.</Text>
          <HStack><Button label="Créer mon code" variant="primary" isLoading={busy} onClick={open} /></HStack>
        </>
      )}
      {st && !st.linked && (
        <>
          <Text color="secondary">{isExpired ? 'Ce code a expiré. Crées-en un nouveau.' : 'Envoie ce code à ton coach. Il marche une seule fois, pendant 24 h.'}</Text>
          {!isExpired && <Text size="3xl" weight="bold" hasTabularNumbers>{codeText(st.code)}</Text>}
          <HStack gap={2} wrap="wrap">
            {!isExpired && <Button label="Envoyer le code" variant="primary" onClick={share} />}
            <Button label="Nouveau code" isLoading={busy} onClick={open} />
          </HStack>
        </>
      )}
      {st?.linked && <Text color="secondary">Tes séances partent toutes seules quand tu ouvres l'appli, et son programme arrive dans ta semaine.</Text>}
      {st && <HStack><Button label="Arrêter le partage" variant="ghost" isLoading={busy} onClick={() => setConfirm(true)} /></HStack>}
      {err && <Banner status="error" title={err} collapsible={false} />}
      <AlertDialog isOpen={confirm} onOpenChange={setConfirm} title="Arrêter le partage ?" description="Tes données en ligne sont effacées et ton coach ne te suit plus. Tout reste sur ton téléphone."
        actionLabel="Arrêter" cancelLabel="Annuler" onAction={() => { setConfirm(false); return run(stopShare); }} />
    </Tile>
  );
}
