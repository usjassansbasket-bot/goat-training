import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Selector } from '@astryxdesign/core/Selector';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Banner } from '@astryxdesign/core/Banner';
import { Switch } from '@astryxdesign/core/Switch';
import { Divider } from '@astryxdesign/core/Divider';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import * as store from '../lib/store.js';
import { Palette, Upload, Download, FlaskConical } from 'lucide-react';
import { Tile } from '../ui/Tile.jsx';
import { parseGarmin, previewImport } from '../lib/garmin.js';
import { demoData } from '../lib/demo.js';
import { today } from '../lib/dates.js';
import { sportLabel, subtypeLabel } from '../lib/sessions.js';
import { formatDay, formatDuration } from '../lib/dates.js';

export const ACCENTS = [
  { value: 'accent-bleu', label: 'Bleu' },
  { value: 'accent-orange', label: 'Orange' },
  { value: 'accent-vert', label: 'Vert' },
  { value: 'accent-rouge', label: 'Rouge' },
  { value: 'accent-violet', label: 'Violet' },
];

const STATUS = { nouvelle: 'Nouvelle', deja_importee: 'Déjà importée', doublon_possible: 'Doublon possible' };

function GarminImport({ sessions }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const onFile = async (f) => {
    setFile(f);
    setDone(null);
    if (!f) return setRows(null);
    const parsed = parseGarmin(await f.text());
    setInfo(parsed);
    setRows(previewImport(parsed.sessions, sessions));
  };

  const toImport = rows?.filter((r) => r.include) || [];
  const doImport = async () => {
    setBusy(true);
    await store.saveMany('sessions', toImport.map((r) => r.session));
    setBusy(false);
    setDone(toImport.length);
    setRows(null);
    setFile(null);
  };

  return (
    <Tile icon={Upload} title="Importer depuis Garmin">
      <Text color="secondary">Sur Garmin Connect (site web) : Activités → Toutes les activités → Exporter CSV. Course, trail, basket et renforcement sont importés ; vélo et natation sont ignorés.</Text>
      <FileInput label="Fichier CSV Garmin" accept=".csv,text/csv" value={file} onChange={onFile} placeholder="Choisir le fichier" />
      {done != null && <Banner status="success" title={`${done} séance${done > 1 ? 's' : ''} importée${done > 1 ? 's' : ''}.`} collapsible={false} />}
      {info?.errors.length > 0 && <Banner status="error" title="Problèmes dans le fichier" description={info.errors.slice(0, 5).join(' ')} collapsible={false} />}
      {rows && (
        <VStack gap={3}>
          <Text>{`${rows.length} activités reconnues · ${info.ignored.length} ignorées (vélo, natation, autres) · ${rows.filter((r) => r.status === 'deja_importee').length} déjà importées.`}</Text>
          {rows.some((r) => r.status === 'doublon_possible') && (
            <Banner status="warning" collapsible={false} title="Doublons possibles"
              description="Certaines activités tombent le même jour qu'une séance notée à la main, pour le même sport. Elles ne sont pas cochées : activez-les si ce sont bien des séances différentes." />
          )}
          <List hasDividers edge="flush" density="compact">
            {rows.slice(0, 200).map((r, i) => (
              <ListItem key={i}
                label={`${sportLabel(r.session)} · ${subtypeLabel(r.session)} · ${formatDay(r.session.date)}`}
                description={`${formatDuration(r.session.duration_min)}${r.session.distance_km ? ` · ${String(r.session.distance_km).replace('.', ',')} km` : ''}${r.session.elevation_m ? ` · ${r.session.elevation_m} m D+` : ''} · effort ${r.session.effort} · ${STATUS[r.status]}`}
                endContent={r.status === 'deja_importee' ? null : (
                  <Switch label="Importer" isLabelHidden value={r.include} onChange={(v) => setRows(rows.map((x, j) => (j === i ? { ...x, include: v } : x)))} />
                )} />
            ))}
          </List>
          {rows.length > 200 && <Text type="supporting" color="secondary">{`Aperçu limité aux 200 premières ; les ${rows.length - 200} autres suivent le même choix par défaut.`}</Text>}
          <Button label={`Importer ${toImport.length} séance${toImport.length > 1 ? 's' : ''}`} variant="primary" isLoading={busy} isDisabled={!toImport.length} onClick={doImport} />
        </VStack>
      )}
    </Tile>
  );
}

async function exportData() {
  const data = {};
  for (const c of store.COLLECTIONS) data[c] = await store.list(c);
  const blob = new Blob([JSON.stringify({ app: 'monsport', version: 1, exported_at: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `monsport-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Demo({ sessions }) {
  const [busy, setBusy] = useState(false);
  const count = sessions.filter((s) => s.source === 'demo').length;
  const load = async () => {
    setBusy(true);
    const templates = (await store.list('templates')).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    const d = demoData(today(), templates);
    await store.saveMany('goals', d.goals);
    await store.saveMany('sessions', d.sessions);
    setBusy(false);
  };
  const clear = async () => {
    setBusy(true);
    for (const c of ['sessions', 'goals']) for (const x of await store.list(c)) if (x.source === 'demo') await store.remove(c, x.id);
    setBusy(false);
  };
  return (
    <Tile icon={FlaskConical} title="Données de démo" aside={count ? `${count} séances` : undefined}>
      <Text color="secondary">Remplit l'appli avec 4 mois de séances fictives (course, basket, muscu) et deux objectifs, pour essayer les graphiques. Elles s'effacent d'un geste sans toucher vos vraies séances.</Text>
      <HStack>{count
        ? <Button label="Effacer les données de démo" variant="destructive" isLoading={busy} onClick={clear} />
        : <Button label="Charger les données de démo" variant="primary" isLoading={busy} onClick={load} />}</HStack>
    </Tile>
  );
}

export function SettingsPage({ prefs, setPrefs, sessions }) {
  return (
    <VStack gap={5}>
      <Heading level={1}>Réglages</Heading>
      <Tile icon={Palette} title="Apparence">
        <Selector label="Couleur d'accent" value={prefs.accent} options={ACCENTS} onChange={(v) => setPrefs({ accent: v })} />
        <VStack gap={1}>
          <Text weight="semibold">Thème</Text>
          <SegmentedControl value={prefs.mode} onChange={(v) => setPrefs({ mode: v })} layout="fill">
            <SegmentedControlItem value="light" label="Clair" />
            <SegmentedControlItem value="dark" label="Sombre" />
            <SegmentedControlItem value="system" label="Auto" />
          </SegmentedControl>
        </VStack>
      </Tile>
      <Demo sessions={sessions} />
      <GarminImport sessions={sessions} />
      <Tile icon={Download} title="Sauvegarde">
        <Text color="secondary">Vos données restent sur cet appareil. Exportez-les de temps en temps.</Text>
        <HStack><Button label="Exporter mes données (JSON)" onClick={exportData} /></HStack>
      </Tile>
    </VStack>
  );
}
