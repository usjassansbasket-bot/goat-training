// « Mes applis de sport » : Strava (et donc Garmin, Coros, Suunto… synchronisés avec Strava),
// import d'un fichier de montre, et réglages du cœur qui servent à analyser les sorties.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Banner } from '@astryxdesign/core/Banner';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Icon } from '@astryxdesign/core/Icon';
import { Link2, Watch, RefreshCw } from 'lucide-react';
import * as store from '../lib/store.js';
import { stravaReady, stravaConnected, stravaState, stravaAuthorizeUrl, disconnectStrava, syncStrava } from '../lib/strava.js';
import { hrSettings } from '../lib/activity.js';
import { intervalsReady, intervalsConnected, intervalsState, connectIntervals, disconnectIntervals, syncIntervals } from '../lib/icu.js';
import { Tile } from './Tile.jsx';
import { showToast } from './Toast.jsx';

export function syncMessage(c) {
  const parts = [];
  if (c.added) parts.push(`${c.added} nouvelle${c.added > 1 ? 's' : ''} sortie${c.added > 1 ? 's' : ''}`);
  if (c.merged) parts.push(`${c.merged} séance${c.merged > 1 ? 's' : ''} complétée${c.merged > 1 ? 's' : ''}`);
  if (c.updated) parts.push(`${c.updated} mise${c.updated > 1 ? 's' : ''} à jour`);
  let txt = parts.length ? parts.join(', ') : 'Rien de nouveau';
  if (!parts.length && c.found === 0) txt = 'Aucune sortie sur intervals.icu ces 60 derniers jours : vérifie que Garmin y est bien relié';
  else if (!parts.length && c.fromStrava && c.fromStrava === c.found) txt = `${c.found} sortie${c.found > 1 ? 's' : ''} sur intervals.icu, mais venues de Strava (sans données). Relie Garmin directement dans intervals.icu`;
  return c.remaining ? `${txt}. Encore ${c.remaining} à récupérer : relance dans 15 minutes.` : txt;
}

// Lancée à l'ouverture de l'appli (au plus une fois par heure) et par le bouton : intervals.icu puis Strava.
export async function runStravaSync({ sessions, prefs, profile, onProgress }) {
  const base = { hr: hrSettings(prefs, sessions), sex: profile?.answers?.sexe, save: (s) => store.save('sessions', s), onProgress };
  const total = { added: 0, merged: 0, updated: 0, remaining: 0, found: 0, fromStrava: 0 };
  let current = sessions;
  const add = (c) => { for (const k of Object.keys(total)) if (total[k] != null) total[k] += c[k] || 0; };
  if (!intervalsConnected()) total.found = null;
  if (intervalsConnected()) {
    add(await syncIntervals({ ...base, sessions: current }));
    current = await store.list('sessions');
  }
  if (stravaConnected()) add(await syncStrava({ ...base, sessions: current }));
  return total;
}
export const anyConnected = () => intervalsConnected() || stravaConnected();
export function lastSyncedAt() {
  return Math.max(intervalsState()?.synced_at || 0, stravaState()?.synced_at || 0) || null;
}

const ago = (ms) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
};

function IntervalsBlock({ sessions, prefs, profile, onChange }) {
  const [key, setKey] = useState('');
  const [athlete, setAthlete] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const st = intervalsState();
  const count = sessions.filter((s) => s.source === 'intervals').length;

  const sync = async () => {
    setErr(null); setBusy('…');
    try {
      const c = await runStravaSync({ sessions, prefs, profile, onProgress: (i, n) => setBusy(`${i}/${n}`) });
      showToast({ text: syncMessage(c) });
    } catch (e) { setErr(e.message); }
    setBusy(null); onChange();
  };
  const connect = async () => {
    setErr(null); setBusy('…');
    try {
      await connectIntervals(key, athlete);
      setKey(''); setOpen(false);
      showToast({ text: 'intervals.icu connecté : récupération de tes sorties…' });
      onChange();
      await sync();
      return;
    } catch (e) { setErr(e.message); }
    setBusy(null);
  };

  if (intervalsConnected()) {
    return (
      <VStack gap={2}>
        <Text size="sm">{`intervals.icu connecté${st?.name ? ` (${st.name})` : ''} · ${count} sortie${count > 1 ? 's' : ''} importée${count > 1 ? 's' : ''}${st?.synced_at ? ` · synchro ${ago(st.synced_at)}` : ''}.`}</Text>
        <HStack gap={2} wrap="wrap">
          <Button label={busy ? `Récupération ${busy}` : 'Synchroniser'} variant="primary" icon={<Icon icon={RefreshCw} />} isLoading={Boolean(busy)} onClick={sync} />
          <Button label="Déconnecter" variant="ghost" onClick={() => { disconnectIntervals(); onChange(); showToast({ text: 'intervals.icu déconnecté. Tes séances déjà importées restent là.' }); }} />
        </HStack>
        {err && <Banner status="error" title={err} collapsible={false} />}
      </VStack>
    );
  }
  if (!open) {
    return (
      <VStack gap={1}>
        <HStack><Button label="Connecter ma montre (via intervals.icu)" variant="primary" onClick={() => setOpen(true)} /></HStack>
        <Text size="xs" color="secondary">Gratuit. intervals.icu reçoit les sorties de ta montre (Garmin, Coros, Suunto, Polar, Apple Watch) et l'appli les récupère.</Text>
      </VStack>
    );
  }
  return (
    <VStack gap={2} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
      <Text weight="semibold">Relier intervals.icu</Text>
      <Text size="sm" color="secondary">1. Crée un compte gratuit sur intervals.icu et relie ta montre (Settings → Connections).</Text>
      <Text size="sm" color="secondary">Apple Watch : installe l'appli HealthFit sur l'iPhone, active l'envoi automatique vers intervals.icu, et tes séances de Santé y partent toutes seules.</Text>
      <Text size="sm" color="secondary">2. Settings → Developer Settings : copie l'« API Key » et ton « Athlete ID » (ex. i123456).</Text>
      <Text size="sm" color="secondary">3. Pour recevoir tes séances sur la montre : dans Settings, à ta marque de montre, coche « Upload planned workouts ».</Text>
      <TextInput label="API Key" type="password" value={key} onChange={setKey} placeholder="Colle ta clé" />
      <TextInput label="Athlete ID" value={athlete} onChange={setAthlete} placeholder="i123456" />
      <Text size="xs" color="secondary">La clé reste sur ton téléphone et sert à lire tes sorties et à envoyer les séances que tu choisis.</Text>
      <HStack gap={2} wrap="wrap">
        <Button label="Connecter" variant="primary" isLoading={Boolean(busy)} isDisabled={key.trim().length < 8} onClick={connect} />
        <Button label="Annuler" variant="ghost" onClick={() => { setOpen(false); setErr(null); }} />
      </HStack>
      {err && <Banner status="error" title={err} collapsible={false} />}
    </VStack>
  );
}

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
    <Tile icon={Link2} title="Mes applis de sport" aside={intervalsConnected() ? 'Montre connectée' : connected ? 'Strava connecté' : 'Relie ta montre ou Strava'}>
      <Text color="secondary">Après chaque sortie, l'appli récupère tout : trace, allure au km, cœur, dénivelé. La charge, ton niveau et tes chronos possibles s'ajustent tout seuls.</Text>

      {intervalsReady && <IntervalsBlock sessions={sessions} prefs={prefs} profile={profile} onChange={() => force((x) => x + 1)} />}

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
      ) : null}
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
