// « Mes applis de sport » : Strava (et donc Garmin, Coros, Suunto… synchronisés avec Strava),
// import d'un fichier de montre, et réglages du cœur qui servent à analyser les sorties.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Banner } from '@astryxdesign/core/Banner';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Icon } from '@astryxdesign/core/Icon';
import { Link2, Watch, RefreshCw } from 'lucide-react';
import * as store from '../lib/store.js';
import { stravaReady, stravaConnected, stravaState, stravaAuthorizeUrl, disconnectStrava, syncStrava } from '../lib/strava.js';
import { hrSettings } from '../lib/activity.js';
import { Tile } from './Tile.jsx';
import { showToast } from './Toast.jsx';

export function syncMessage(c) {
  const parts = [];
  if (c.added) parts.push(`${c.added} nouvelle${c.added > 1 ? 's' : ''} sortie${c.added > 1 ? 's' : ''}`);
  if (c.merged) parts.push(`${c.merged} séance${c.merged > 1 ? 's' : ''} complétée${c.merged > 1 ? 's' : ''}`);
  if (c.updated) parts.push(`${c.updated} mise${c.updated > 1 ? 's' : ''} à jour`);
  const txt = parts.length ? parts.join(', ') : 'Rien de nouveau sur Strava';
  return c.remaining ? `${txt}. Encore ${c.remaining} à récupérer : relance dans 15 minutes.` : txt;
}

// Lancée à l'ouverture de l'appli (au plus une fois par heure) et par le bouton.
export async function runStravaSync({ sessions, prefs, profile, onProgress }) {
  return syncStrava({
    sessions,
    hr: hrSettings(prefs, sessions),
    sex: profile?.answers?.sexe,
    save: (s) => store.save('sessions', s),
    onProgress,
  });
}

const ago = (ms) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
};

export function ConnectionsTile({ sessions, prefs, setPrefs, profile, onImport }) {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const connected = stravaConnected();
  const st = stravaState();
  const hr = hrSettings(prefs, sessions);
  const fromStrava = sessions.filter((s) => s.source === 'strava').length;

  const sync = async () => {
    setErr(null);
    setBusy('…');
    try {
      const c = await runStravaSync({ sessions, prefs, profile, onProgress: (i, n) => setBusy(`${i}/${n}`) });
      showToast({ text: syncMessage(c) });
    } catch (e) { setErr(e.message); }
    setBusy(null);
    force((x) => x + 1);
  };
  const disconnect = async () => {
    await disconnectStrava();
    force((x) => x + 1);
    showToast({ text: 'Strava déconnecté. Tes séances déjà importées restent là.' });
  };

  return (
    <Tile icon={Link2} title="Mes applis de sport" aside={connected ? 'Strava connecté' : null}>
      <Text color="secondary">Après chaque sortie, l'appli récupère tout : trace, allure au km, cœur, dénivelé. La charge, ton niveau et tes chronos possibles s'ajustent tout seuls.</Text>

      {connected ? (
        <VStack gap={2}>
          <Text size="sm">{`${st?.athlete?.firstname ? `Connecté en tant que ${st.athlete.firstname}. ` : ''}${fromStrava} sortie${fromStrava > 1 ? 's' : ''} importée${fromStrava > 1 ? 's' : ''}${st?.synced_at ? ` · synchro ${ago(st.synced_at)}` : ''}.`}</Text>
          <HStack gap={2} wrap="wrap">
            <Button label={busy ? `Récupération ${busy}` : 'Synchroniser'} variant="primary" icon={<Icon icon={RefreshCw} />} isLoading={Boolean(busy)} onClick={sync} />
            <Button label="Déconnecter" variant="ghost" onClick={disconnect} />
          </HStack>
        </VStack>
      ) : stravaReady ? (
        <VStack gap={2}>
          <HStack>
            <a href={stravaAuthorizeUrl()} onClick={() => setBusy('…')}
              style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 18px', borderRadius: 12, background: '#FC5200', color: '#fff', fontWeight: 700, textDecoration: 'none' }}>
              Connecter Strava
            </a>
          </HStack>
          <Text size="xs" color="secondary">Lecture seule : l'appli ne publie rien sur Strava. Ta montre Garmin, Coros ou Suunto envoie déjà ses sorties à Strava ? Elles arrivent ici aussi.</Text>
        </VStack>
      ) : (
        <Text size="sm" color="secondary">La connexion Strava s'activera ici dès que la passerelle sera installée. En attendant, importe le fichier de ta sortie.</Text>
      )}
      {err && <Banner status="error" title={err} collapsible={false} />}

      <HStack gap={2} wrap="wrap">
        <Button label="Importer un fichier de montre" icon={<Icon icon={Watch} />} onClick={onImport} />
      </HStack>

      <VStack gap={1}>
        <Text weight="semibold">Mon cœur</Text>
        <Text size="xs" color="secondary">{`Sert aux zones cardio et à estimer l'effort quand tu ne l'as pas noté.${hr.auto && !prefs.hr?.max ? ` FC max la plus haute vue sur tes sorties : ${hr.auto}.` : ''}`}</Text>
        <HStack gap={3} wrap="wrap">
          <NumberInput label="FC max" units="bpm" value={prefs.hr?.max ?? ''} placeholder={String(hr.max)} min={140} max={230}
            onChange={(v) => setPrefs({ hr: { ...(prefs.hr || {}), max: Number(v) || null } })} />
          <NumberInput label="FC au repos" units="bpm" value={prefs.hr?.rest ?? ''} placeholder={String(hr.rest)} min={30} max={100}
            onChange={(v) => setPrefs({ hr: { ...(prefs.hr || {}), rest: Number(v) || null } })} />
        </HStack>
      </VStack>
    </Tile>
  );
}
