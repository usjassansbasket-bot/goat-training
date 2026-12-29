// Envoi d'une séance sur la montre, via le calendrier intervals.icu.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Icon } from '@astryxdesign/core/Icon';
import { Watch } from 'lucide-react';
import { intervalsConnected, intervalsReady, pushWorkout } from '../lib/icu.js';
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

export function SendToWatch({ name, date, description, uid }) {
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
    const r = await sendToWatch({ name, date, description, uid });
    setProblem(r && !r.ok ? r.text : null);
    if (r?.ok) setSent(current);
    setBusy(false);
  };
  return (
    <VStack gap={1.5}>
      <HStack><Button label={done ? 'Envoyée sur ma montre' : 'Envoyer sur ma montre'} icon={<Icon icon={Watch} />} isDisabled={busy || done} onClick={send} /></HStack>
      {problem ? <Banner status="warning" title="Pas encore sur ta montre" description={problem} collapsible={false} />
        : <Text size="xsm" color="secondary">Passe par ton calendrier intervals.icu, qui transmet à la montre les séances des 7 prochains jours.</Text>}
    </VStack>
  );
}
