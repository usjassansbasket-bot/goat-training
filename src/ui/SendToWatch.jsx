// Envoi d'une séance sur la montre, via le calendrier intervals.icu.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Watch } from 'lucide-react';
import { intervalsConnected, intervalsReady, pushWorkout } from '../lib/icu.js';
import { showToast } from './Toast.jsx';

export function SendToWatch({ name, date, description }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  if (!intervalsReady) return null;
  if (!intervalsConnected()) {
    return <Text size="sm" color="secondary">Pour l'envoyer sur ta montre : connecte intervals.icu dans Moi, « Mes applis de sport ».</Text>;
  }
  const send = async () => {
    setBusy(true);
    try {
      await pushWorkout({ name, date, description });
      setDone(true);
      showToast({ text: 'Séance envoyée : elle arrive sur ta montre à la prochaine synchro' });
    } catch (e) {
      showToast({ text: e.message });
    } finally { setBusy(false); }
  };
  return (
    <VStack gap={1.5}>
      <HStack><Button label={done ? 'Envoyée sur ma montre' : 'Envoyer sur ma montre'} icon={<Icon icon={Watch} />} isDisabled={busy || done} onClick={send} /></HStack>
      <Text size="xsm" color="secondary">Passe par ton calendrier intervals.icu. Garmin : coche une fois « Upload planned workouts » dans intervals.icu → Settings → Garmin.</Text>
    </VStack>
  );
}
