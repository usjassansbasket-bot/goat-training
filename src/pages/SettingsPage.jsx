import { useState, useEffect } from 'react';
import { Center } from '@astryxdesign/core/Center';
import { Icon } from '@astryxdesign/core/Icon';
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
import { ChevronDown, Palette, Upload, Download, FlaskConical, ImageIcon, UserRound, SlidersHorizontal, GraduationCap, UtensilsCrossed, MessageCircle, Users, Footprints, Watch, CloudSun, LayoutGrid, Moon } from 'lucide-react';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { cyclePhase } from '../lib/guard.js';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ShareCoachTile } from '../ui/ShareCoach.jsx';
import { coachReady } from '../lib/coach.js';
import { ConnectionsTile } from '../ui/Connections.jsx';
import { ImportActivity } from '../ui/ImportActivity.jsx';
import { EMPTY_GEAR, shoeWear } from '../lib/gear.js';
import { geocode, fetchWeather } from '../lib/weather.js';
import { LEVELS, FEATURES, QUESTIONS, recommendedFeatures, formatPace, DAYS } from '../lib/profile.js';
import { fixedWeekly } from '../lib/hybrid.js';
import { Slider } from '@astryxdesign/core/Slider';
import { normalizeWall, shrinkImage } from '../lib/wallpaper.js';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { showToast } from '../ui/Toast.jsx';
import { AccountTile } from '../ui/Account.jsx';
import { parseGarmin, previewImport } from '../lib/garmin.js';
import { demoData } from '../lib/demo.js';
import { today } from '../lib/dates.js';
import { sportLabel, subtypeLabel } from '../lib/sessions.js';
import { formatDay, formatDuration } from '../lib/dates.js';

// Pastilles d'aperçu : même teinte que l'accent du thème (version sombre).
export const ACCENTS = [
  { value: 'accent-bleu', label: 'Bleu', swatch: '#3B76FF' },
  { value: 'accent-orange', label: 'Orange', swatch: '#F07A3A' },
  { value: 'accent-vert', label: 'Vert', swatch: '#34C46A' },
  { value: 'accent-rouge', label: 'Rouge', swatch: '#FF5A63' },
  { value: 'accent-violet', label: 'Violet', swatch: '#8F6BFF' },
];

const swatchStyle = (color, isSel) => ({
  width: 'calc(var(--spacing-1) * 11)',
  height: 'calc(var(--spacing-1) * 11)',
  borderRadius: 'var(--radius-full)',
  background: color,
  border: 'none',
  cursor: 'pointer',
  outline: isSel ? '3px solid var(--color-text-primary)' : 'none',
  outlineOffset: '3px',
  color: '#FFFFFF',
  WebkitTapHighlightColor: 'transparent',
});

function AccentPicker({ value, onChange }) {
  return (
    <VStack gap={2}>
      <Text weight="semibold">Couleur d'accent</Text>
      <HStack gap={3} wrap="wrap" role="radiogroup" aria-label="Couleur d'accent">
        {ACCENTS.map((a) => {
          const isSel = a.value === value;
          return (
            <Center key={a.value} as="button" type="button" role="radio" aria-checked={isSel} aria-label={a.label}
              title={a.label} onClick={() => onChange(a.value)} style={swatchStyle(a.swatch, isSel)}>
              {isSel && <Icon icon="check" size="sm" color="inherit" />}
            </Center>
          );
        })}
      </HStack>
      <Text type="supporting" color="secondary">{ACCENTS.find((a) => a.value === value)?.label}</Text>
    </VStack>
  );
}

function StorageStatus() {
  const [kind, setKind] = useState(null);
  useEffect(() => { store.storageKind().then(setKind); }, []);
  if (kind !== 'memoire') return null;
  return (
    <Banner status="warning" collapsible={false} title="Données non conservées ici"
      description="Ce navigateur refuse le stockage de l'appli (c'est le cas de certains aperçus intégrés). Tout fonctionne, mais vos séances seront perdues en fermant la page. L'appli installée n'a pas cette limite." />
  );
}

function WallpaperSettings({ prefs, setPrefs, image, setImage }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const wall = normalizeWall(prefs.wall);
  const setWall = (patch) => setPrefs({ wall: { ...wall, ...patch } });
  const onFile = async (f) => {
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      await setImage(await shrinkImage(f));
    } catch (e) {
      setError(e.message || "Cette image n'a pas pu être lue.");
    }
    setBusy(false);
  };
  return (
    <Tile icon={ImageIcon} title="Fond d'écran">
      <Text color="secondary">Une photo de toi ou d'un athlète qui t'inspire, derrière ton tableau de bord. Elle reste sur cet appareil.</Text>
      {image && (
        <div aria-hidden="true" style={{
          height: 'calc(var(--spacing-1) * 36)', borderRadius: 'var(--radius-element)',
          backgroundImage: `url("${image}")`, backgroundSize: 'cover', backgroundPosition: `center ${wall.focus}%`,
        }} />
      )}
      <FileInput label={image ? 'Changer de photo' : 'Choisir une photo'} accept="image/*" value={null} onChange={onFile}
        placeholder="Galerie ou appareil photo" isDisabled={busy} />
      {error && <Banner status="error" title={error} collapsible={false} />}
      {image && (
        <VStack gap={4}>
          <VStack gap={1}>
            <Text weight="semibold">Affichage</Text>
            <SegmentedControl value={wall.style} onChange={(v) => setWall({ style: v })} layout="fill">
              <SegmentedControlItem value="haut" label="En haut" />
              <SegmentedControlItem value="plein" label="Plein écran" />
            </SegmentedControl>
          </VStack>
          <Slider label="Voile" description="Plus fort = texte plus lisible, photo plus discrète" value={wall.veil} min={20} max={90} step={5}
            valueDisplay="text" onChange={(v) => setWall({ veil: v })} />
          <Slider label="Cadrage" description="Monte ou descend la photo" value={wall.focus} min={0} max={100} step={5}
            valueDisplay="text" onChange={(v) => setWall({ focus: v })} />
          <HStack><Button label="Retirer la photo" variant="destructive" onClick={() => setImage(null)} /></HStack>
        </VStack>
      )}
    </Tile>
  );
}

const answerLabel = (id, v, a) => (v === 'autre' && a?.autres?.[id]) || QUESTIONS.find((q) => q.id === id)?.options?.find((o) => o.value === v)?.label || '—';

function ProfileTile({ profile, onOpenProfile }) {
  if (!profile) {
    return (
      <Tile icon={UserRound} title="Mon profil">
        <Text color="secondary">Quelques questions sur ta pratique, ton niveau et ton objectif, pour adapter les séances et l'appli.</Text>
        <HStack><Button label="Configurer mon profil" variant="primary" onClick={onOpenProfile} /></HStack>
      </Tile>
    );
  }
  const a = profile.answers;
  const rows = [
    ['Objectif', answerLabel('objectif', a.objectif, a)],
    a.sexe && a.sexe !== 'non_dit' && ['Sexe', answerLabel('sexe', a.sexe, a).replace(/^Une? /, '')],
    ['Séances / semaine', a.frequence],
    fixedWeekly(a).length > 0 && ['Créneaux fixes', fixedWeekly(a).map((f) => `${f.label.replace('Basket · ', '')} ${DAYS[f.day].toLowerCase()}`).join(', ')],
    ['Expérience', answerLabel('experience', a.experience)],
    profile.paces && ['VMA estimée', `${String(profile.paces.vma_kmh).replace('.', ',')} km/h`],
    profile.paces && ['Footing', `${formatPace(profile.paces.facile[0]).replace('/km', '')}–${formatPace(profile.paces.facile[1])}`],
  ].filter(Boolean);
  return (
    <TileGroup><Tile icon={UserRound} title={a.prenom || 'Mon profil'} note={[LEVELS[profile.level]?.label, a.objectif && answerLabel('objectif', a.objectif, a)].filter((x) => x && x !== '—').join(' · ')}>
      <VStack gap={2}>
        {rows.map(([k, v]) => (
          <HStack key={k} hAlign="between" gap={3}><Text color="secondary">{k}</Text><Text weight="semibold" hasTabularNumbers style={{ textAlign: 'right' }}>{String(v)}</Text></HStack>
        ))}
      </VStack>
      <HStack><Button label="Refaire le questionnaire" onClick={onOpenProfile} /></HStack>
    </Tile></TileGroup>
  );
}

function FeaturesTile({ profile, features, onToggle, setPrefs }) {
  const rec = profile ? recommendedFeatures(profile.answers, profile.level) : null;
  const isCustom = rec && FEATURES.some((f) => Boolean(features[f.id]) !== Boolean(rec[f.id]));
  return (
    <Tile icon={SlidersHorizontal} title="Fonctionnalités" aside={rec ? (isCustom ? 'Personnalisées' : 'Recommandées') : undefined}>
      <Text color="secondary">Active seulement ce qui t'intéresse : les pages et les cartes suivent.</Text>
      <VStack gap={3}>
        {FEATURES.map((f) => (
          <Switch key={f.id} label={f.label} description={f.text} value={Boolean(features[f.id])} onChange={(v) => onToggle(f.id, v)} />
        ))}
      </VStack>
      {isCustom && <HStack><Button label="Revenir aux réglages recommandés" variant="ghost" onClick={() => setPrefs({ features: rec })} /></HStack>}
    </Tile>
  );
}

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

const DEMO_SHOES = [
  { id: 'demo-route', name: 'Route du quotidien', uses: ['quotidien', 'long'], limit_km: 700, start_km: 180, price: 140, demo: true },
  { id: 'demo-trail', name: 'Trail', uses: ['trail'], limit_km: 750, start_km: 420, demo: true },
];

function Demo({ sessions, gear, saveGear }) {
  const [busy, setBusy] = useState(false);
  const count = sessions.filter((s) => s.source === 'demo').length;
  const load = async () => {
    setBusy(true);
    const templates = (await store.list('templates')).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    const d = demoData(today(), templates);
    const g = { ...EMPTY_GEAR, ...(gear || {}) };
    await saveGear({ ...g, shoes: [...g.shoes.filter((x) => !x.demo), ...DEMO_SHOES] });
    await store.saveMany('goals', d.goals);
    await store.saveMany('sessions', d.sessions.map((x) => (x.sport === 'course' ? { ...x, shoe_id: x.elevation_m > 500 || x.subtype === 'cotes' ? 'demo-trail' : 'demo-route' } : x)));
    setBusy(false);
  };
  const clear = async () => {
    setBusy(true);
    for (const c of ['sessions', 'goals']) for (const x of await store.list(c)) if (x.source === 'demo') await store.remove(c, x.id);
    const g = { ...EMPTY_GEAR, ...(gear || {}) };
    await saveGear({ ...g, shoes: g.shoes.filter((x) => !x.demo) });
    setBusy(false);
  };
  return (
    <Tile icon={FlaskConical} title="Données de démo" aside={count ? `${count} séances` : undefined}>
      <Text color="secondary">Remplit l'appli avec 4 mois de séances fictives (course, basket, renfo) et deux objectifs, pour essayer les graphiques. Elles s'effacent d'un geste sans toucher vos vraies séances.</Text>
      <HStack>{count
        ? <Button label="Effacer les données de démo" variant="destructive" isLoading={busy} onClick={clear} />
        : <Button label="Charger les données de démo" variant="primary" isLoading={busy} onClick={load} />}</HStack>
    </Tile>
  );
}

function WeatherPlace({ prefs, setPrefs }) {
  const [q, setQ] = useState(prefs.weather_place?.name || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const find = async () => {
    setBusy(true); setMsg(null);
    try {
      const place = await geocode(q.trim());
      const w = await fetchWeather(place);
      await setPrefs({ weather_place: place, weather: { ...w, date: today() } });
      setMsg({ ok: true, text: `${place.name} : ${Math.round(w.temp)} °C en ce moment.` });
    } catch {
      setMsg({ ok: false, text: 'Météo en ligne indisponible ici (l\'aperçu bloque les accès à internet). Elle marchera dans l\'appli installée ; en attendant, indique la température sur l\'accueil.' });
    }
    setBusy(false);
  };
  return (
    <Tile icon={CloudSun} title="Météo" aside={prefs.weather_place?.name || 'Choisis ta ville'}>
      <Text color="secondary">Ta ville, pour adapter les séances (chaleur, gel, pluie, vent).</Text>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <div style={{ flex: '1 1 12rem' }}><TextInput label="Ville" value={q} onChange={setQ} placeholder="Ex. Lyon" /></div>
        <Button label="Valider" isLoading={busy} isDisabled={!q.trim()} onClick={find} />
      </HStack>
      {msg && <Banner status={msg.ok ? 'success' : 'info'} title={msg.text} collapsible={false} />}
    </Tile>
  );
}

// Suivi du cycle menstruel (option) : la séance du jour donne un conseil selon la phase.
function CycleTile({ prefs, setPrefs }) {
  const c = { enabled: false, start: null, length: 28, period: 5, ...(prefs.cycle || {}) };
  const set = (patch) => setPrefs({ cycle: { ...c, ...patch } });
  const ph = cyclePhase(c, today());
  return (
    <Tile icon={Moon} title="Cycle menstruel" aside="option">
      <Switch label="Adapter mes séances à mon cycle" description="Conseils selon la phase (règles, phase folliculaire, lutéale). Tout reste sur ton téléphone." value={c.enabled} onChange={(v) => set({ enabled: v, start: c.start || today() })} />
      {c.enabled && (
        <VStack gap={3}>
          <DateInput label="Premier jour de tes dernières règles" value={c.start || ''} onChange={(v) => v && set({ start: v })} weekStartsOn="mon" />
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Durée du cycle" units="jours" value={c.length} min={21} max={40} onChange={(v) => set({ length: Number(v) || 28 })} />
            <NumberInput label="Durée des règles" units="jours" value={c.period} min={2} max={8} onChange={(v) => set({ period: Number(v) || 5 })} />
          </HStack>
          {ph && <Text color="secondary">{`Aujourd'hui : ${ph.label.toLowerCase()} (jour ${ph.day}). Prochaines règles vers le ${formatDay(ph.next)}.`}</Text>}
        </VStack>
      )}
    </Tile>
  );
}

function GearTile({ gear, sessions, onOpen }) {
  const g = { ...EMPTY_GEAR, ...(gear || {}) };
  const worn = g.shoes.filter((x) => !x.retired && shoeWear(x, sessions).status !== 'ok');
  return (
    <Tile icon={Footprints} title="Mon matos" aside={`${g.shoes.filter((x) => !x.retired).length} paire${g.shoes.length > 1 ? 's' : ''} · ${g.routes.length} parcours`}
      note={worn.length ? `${worn.map((x) => x.name).join(', ')} : bientôt à changer` : undefined} onOpen={onOpen} />
  );
}

export function SettingsPage({ prefs, setPrefs, sessions, wallImage, setWallImage, profile, features = {}, onToggleFeature, onOpenProfile, onOpenLearn, gear, saveGear, onOpenGear, onOpenKitchen, onOpenCoach, uiMode = 'complet', setUiMode }) {
  const [importing, setImporting] = useState(false);
  const [more, setMore] = useState(false);
  return (
    <VStack gap={4}>
      <Heading level={1}>Moi</Heading>
      <ProfileTile profile={profile} onOpenProfile={onOpenProfile} />
      {importing && <ImportActivity gear={gear} saveGear={saveGear} sessions={sessions} prefs={prefs} profile={profile} onClose={() => setImporting(false)} />}
      <StorageStatus />
      <TileGroup>
      <ConnectionsTile sessions={sessions} prefs={prefs} setPrefs={setPrefs} profile={profile} onImport={() => setImporting(true)} />
      {features.matos !== false && <GearTile gear={gear} sessions={sessions} onOpen={onOpenGear} />}
      {coachReady && <ShareCoachTile sessions={sessions} profile={profile} prefs={prefs} />}
      {coachReady && <Tile icon={Users} title="Mes athlètes" note="Suivre quelqu'un et faire son programme" onOpen={onOpenCoach} />}
      {onOpenKitchen && <Tile icon={UtensilsCrossed} title="Cuisine" note="Menu du jour, recettes, ravitos" onOpen={onOpenKitchen} />}
      {onOpenLearn && <Tile icon={GraduationCap} title="Apprendre" note="Questions, mode d'emploi, lexique" onOpen={onOpenLearn} />}
      <Tile icon={MessageCircle} title="Demander une modif à Claude" note="Une idée, un bug, une envie">
        <Text color="secondary">Une idée, un bug, une envie pour l'appli ? Ouvre Claude, choisis le dépôt goat-training et décris ce que tu veux : la modif arrive ici après la mise en ligne.</Text>
        <HStack gap={2} wrap="wrap">
          <Button label="Ouvrir Claude" variant="primary" onClick={() => window.open('https://claude.ai/code', '_blank', 'noopener')} />
          <Button label="Copier le début du message" variant="ghost" onClick={async () => {
            try { await navigator.clipboard.writeText("Sur mon appli GOAT Training (dépôt goat-training), j'aimerais : "); showToast({ text: 'Copié : colle-le dans Claude' }); } catch { /* presse-papiers indisponible */ }
          }} />
        </HStack>
      </Tile>
      </TileGroup>
      <button type="button" onClick={() => setMore(!more)} aria-expanded={more}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, padding: '0 var(--spacing-1)', border: 0, background: 'transparent', color: 'var(--color-text-primary)', font: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
        Réglages
        <ChevronDown size={20} style={{ transform: more ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {more && (<TileGroup>
      <AccountTile />
      {setUiMode && (
        <Tile icon={LayoutGrid} title="Mon appli" aside={uiMode === 'simple' ? 'Simple' : 'Complet'}>
          <SegmentedControl value={uiMode} onChange={setUiMode} layout="fill">
            <SegmentedControlItem value="simple" label="Simple" />
            <SegmentedControlItem value="complet" label="Complet" />
          </SegmentedControl>
          <Text color="secondary">{uiMode === 'simple'
            ? 'La séance du jour, tu la fais, tu la notes. Allures, statistiques, forme, matos et import montre sont rangés.'
            : 'Tout est visible : allures, statistiques, forme, matos, import montre. Chaque option se règle ci-dessous.'}</Text>
        </Tile>
      )}
      <WeatherPlace prefs={prefs} setPrefs={setPrefs} />
      {(profile?.answers?.sexe !== 'homme' || prefs.cycle?.enabled) && <CycleTile prefs={prefs} setPrefs={setPrefs} />}
      <FeaturesTile profile={profile} features={features} onToggle={onToggleFeature} setPrefs={setPrefs} />
      <Tile icon={Palette} title="Apparence" aside={`${ACCENTS.find((a) => a.value === prefs.accent)?.label || 'Bleu'} · ${{ light: 'clair', dark: 'sombre' }[prefs.mode] || 'auto'}`}>
        <AccentPicker value={prefs.accent} onChange={(v) => setPrefs({ accent: v })} />
        <VStack gap={1}>
          <Text weight="semibold">Thème</Text>
          <SegmentedControl value={prefs.mode} onChange={(v) => setPrefs({ mode: v })} layout="fill">
            <SegmentedControlItem value="light" label="Clair" />
            <SegmentedControlItem value="dark" label="Sombre" />
            <SegmentedControlItem value="system" label="Auto" />
          </SegmentedControl>
        </VStack>
      </Tile>
      <WallpaperSettings prefs={prefs} setPrefs={setPrefs} image={wallImage} setImage={setWallImage} />
      <Demo sessions={sessions} gear={gear} saveGear={saveGear} />
      {features.garmin !== false && <GarminImport sessions={sessions} />}
      <Tile icon={Download} title="Sauvegarde">
        <Text color="secondary">Vos données restent sur cet appareil. Exportez-les de temps en temps.</Text>
        <HStack><Button label="Exporter mes données (JSON)" onClick={exportData} /></HStack>
      </Tile>
      </TileGroup>)}
    </VStack>
  );
}
