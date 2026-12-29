// Envoi d'une séance sur la montre, via le calendrier intervals.icu.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Icon } from '@astryxdesign/core/Icon';
import { Watch } from 'lucide-react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { formatDay } from '../lib/dates.js';
import { intervalsConnected, intervalsReady, pushWorkout, pushWorkouts } from '../lib/icu.js';
import { showToast } from './Toast.jsx';

// Envoie et prévient ; renvoie { ok, text }, ou null si l'envoi a échoué.
export async function sendToWatch(payload) {
  try {
    const r = await pushWorkout(payload);
    showToast({ text: r.text });
    return r;
  } catch (e) {
    showToast({ text: `Pas envoyée sur la montre. ${e.message}` });
    return null;
  }
}

export function SendToWatch({ name, date, description, uid, threshold }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const [problem, setProblem] = useState(null);
  const current = JSON.stringify([name, date, description]);
  const done = sent === current; // date ou contenu changé : on peut renvoyer
  if (!intervalsReady) return null;
  if (!intervalsConnected()) {
    return <Text size="sm" color="secondary">Pour l'envoyer sur ta montre : connecte intervals.icu dans Moi, « Mes applis de sport ».</Text>;
  }
  const send = async () => {
    setBusy(true);
    const r = await sendToWatch({ name, date, description, uid, threshold });
    setProblem(r && !r.ok ? r.text : null);
    if (r?.ok) setSent(current);
    setBusy(false);
  };
  return (
    <VStack gap={1.5}>
      <HStack><Button label={done ? 'Envoyée sur ma montre' : 'Envoyer sur ma montre'} icon={<Icon icon={Watch} />} isDisabled={busy || done} onClick={send} /></HStack>
      {problem ? <Banner status="warning" title="À régler" description={problem} collapsible={false} />
        : <Text size="xsm" color="secondary">Passe par ton calendrier intervals.icu, qui transmet à la montre les séances des 7 prochains jours.</Text>}
    </VStack>
  );
}

/** Toutes les séances de course d'une semaine d'un coup. payloads : [{ uid, name, date, description }]. */
export function WatchWeekDialog({ payloads, title, onClose }) {
  const [off, setOff] = useState(() => new Set());
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);
  const picked = payloads.filter((p) => !off.has(p.uid));
  const toggle = (uid, on) => { setResult(null); setOff((cur) => { const next = new Set(cur); if (on) next.delete(uid); else next.add(uid); return next; }); };
  const send = async () => {
    setResult(null);
    setBusy('…');
    setResult(await pushWorkouts(picked, (i, n) => setBusy(`${i}/${n}`)));
    setBusy(null);
  };
  const connected = intervalsReady && intervalsConnected();
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Sur ma montre" subtitle={title} />
      <VStack gap={4} padding={4}>
        {!connected && <Banner status="info" title="Montre pas encore reliée" description="Connecte intervals.icu dans Moi, « Mes applis de sport »." collapsible={false} />}
        {payloads.length === 0 ? <Text color="secondary">Pas de séance de course à venir cette semaine-là. Le renfo et les autres sports ne partent pas sur la montre.</Text> : (
          <VStack gap={3}>
            {payloads.map((p) => (
              <CheckboxInput key={p.uid} label={p.name} description={formatDay(p.date)} value={!off.has(p.uid)} isDisabled={Boolean(busy)} onChange={(on) => toggle(p.uid, on)} />
            ))}
          </VStack>
        )}
        {result && <Banner status={result.ok ? 'success' : 'warning'} title={result.ok ? 'C\'est envoyé' : result.sent ? 'Presque' : 'Pas envoyé'} description={result.text} collapsible={false} />}
        {payloads.length > 0 && (
          <Button variant="primary" icon={<Icon icon={Watch} />} isDisabled={!connected || !picked.length || Boolean(busy)} onClick={send}
            label={busy ? `Envoi ${busy}` : `Envoyer ${picked.length} séance${picked.length > 1 ? 's' : ''}`} />
        )}
        <Text size="xsm" color="secondary">Tu peux envoyer à l'avance : intervals.icu garde les séances et les transmet à la montre dans les 7 jours qui précèdent. Si tu modifies une séance, renvoie-la : elle est mise à jour.</Text>
      </VStack>
    </Dialog>
  );
}
