// Importer une sortie depuis un fichier de montre (GPX, TCX, FIT) : séance + tracé, et parcours si on veut.
import { useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Selector } from '@astryxdesign/core/Selector';
import { Slider } from '@astryxdesign/core/Slider';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Banner } from '@astryxdesign/core/Banner';
import * as store from '../lib/store.js';
import { parseActivityFile } from '../lib/track.js';
import { detailFields, hrSettings } from '../lib/activity.js';
import { SPORTS, findSameDay } from '../lib/sessions.js';
import { suggestShoe, EMPTY_GEAR } from '../lib/gear.js';
import { formatDay, formatDuration } from '../lib/dates.js';
import { formatPace } from '../lib/profile.js';
import { comparePast, duelText } from '../lib/adapt.js';
import { RouteTrace, ElevationProfile } from './RouteTrace.jsx';
import { showToast } from './Toast.jsx';
import { FinishTape } from './Anim.jsx';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

export function ImportActivity({ gear: g, saveGear, sessions, onClose, prefs = {}, profile = null }) {
  const gear = { ...EMPTY_GEAR, ...(g || {}) };
  const [a, setA] = useState(null);
  const [err, setErr] = useState(null);
  const [subtype, setSubtype] = useState('footing');
  const [effort, setEffort] = useState(5);
  const [shoeId, setShoeId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [newRoute, setNewRoute] = useState(false);
  const [routeName, setRouteName] = useState('');
  const [done, setDone] = useState(null);

  const onFile = async (f) => {
    if (!f) return;
    setErr(null);
    try {
      const x = await parseActivityFile(f);
      // Analyse détaillée tout de suite : allure au km, zones cardio, meilleurs efforts…
      const det = detailFields(x.raw_stream, hrSettings(prefs, sessions), { sex: profile?.answers?.sexe, isRun: x.sport === 'course' });
      setA({ ...x, raw_stream: undefined, ...det });
      if (det.effort_hr) setEffort(det.effort_hr);
      const st = x.distance_km >= 15 ? 'sortie_longue' : 'footing';
      setSubtype(st);
      setShoeId(suggestShoe(gear.shoes, sessions, st)?.id || '');
    } catch (e) { setErr(e.message); setA(null); }
  };

  const draft = a && { sport: a.sport === 'course' ? 'course' : 'autre', subtype: a.sport === 'course' ? subtype : 'seance', date: a.date, duration_min: a.duration_min, distance_km: a.distance_km, elevation_m: a.elevation_m };
  const dups = draft ? findSameDay(sessions, draft) : [];

  const save = async () => {
    let route_id = routeId || undefined;
    if (newRoute && routeName.trim()) {
      const r = { id: store.newId(), name: routeName.trim(), distance_km: a.distance_km, elevation_m: a.elevation_m, points: a.points, surface: 'route' };
      await saveGear({ ...gear, routes: [...gear.routes, r] });
      route_id = r.id;
    }
    const s = await store.save('sessions', {
      ...draft, effort, note: '', source: 'montre', points: a.points, avg_hr: a.avg_hr || null, max_hr: a.max_hr || null, analysis: a.analysis, stream: a.stream, effort_hr: a.effort_hr, shoe_id: shoeId || undefined, route_id,
    });
    const duel = comparePast(s, [...sessions, s]);
    setDone({ s, duel });
    showToast({ text: 'Sortie importée', undo: () => store.remove('sessions', s.id) });
  };

  if (done) {
    return <FinishTape seconds={Math.round(done.s.duration_min * 60)} title="Sortie importée !" subtitle={done.duel ? duelText(done.duel) : `${km(done.s.distance_km)} km à ${formatPace((done.s.duration_min * 60) / done.s.distance_km)}`} onDone={onClose} />;
  }

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(34rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Importer de ma montre" subtitle="Fichier GPX, TCX ou FIT exporté de Garmin, Coros, Suunto…" />
      <VStack gap={4} padding={4}>
        <FileInput label="Fichier de la sortie" accept=".gpx,.tcx,.fit" value={null} onChange={onFile} placeholder="Choisir le fichier" />
        <Text type="supporting" color="secondary">Sur Garmin Connect : ouvre l'activité, menu ⚙︎ puis « Exporter l'original » (FIT) ou « Exporter au format GPX ».</Text>
        {err && <Banner status="error" title={err} collapsible={false} />}
        {a && (
          <>
            <Card padding={3}>
              <VStack gap={2}>
                <RouteTrace points={a.points} height={170} isAnimated />
                <ElevationProfile points={a.points} />
                <Text weight="semibold">{`${a.date ? formatDay(a.date) : 'Date inconnue'} · ${km(a.distance_km)} km · ${formatDuration(a.duration_min)}`}</Text>
                <Text size="sm" color="secondary">{[a.distance_km && a.duration_min ? formatPace((a.duration_min * 60) / a.distance_km) : null, a.elevation_m ? `${a.elevation_m} m D+` : null, a.avg_hr ? `${a.avg_hr} bpm de moyenne` : null].filter(Boolean).join(' · ')}</Text>
              </VStack>
            </Card>
            {a.sport === 'course' && (
              <Selector label="Type de séance" value={subtype} onChange={setSubtype} options={Object.entries(SPORTS.course.subtypes).map(([value, label]) => ({ value, label }))} />
            )}
            <Slider label="Effort ressenti" value={effort} min={1} max={10} step={1} valueDisplay="text" onChange={setEffort} />
            {gear.shoes.some((s) => !s.retired) && (
              <Selector label="Chaussures" value={shoeId} onChange={setShoeId}
                options={[{ value: '', label: 'Non précisé' }, ...gear.shoes.filter((s) => !s.retired).map((s) => ({ value: s.id, label: s.name }))]} />
            )}
            {gear.routes.length > 0 && !newRoute && (
              <Selector label="Parcours" value={routeId} onChange={setRouteId}
                options={[{ value: '', label: 'Aucun' }, ...gear.routes.map((r) => ({ value: r.id, label: `${r.name} (${km(r.distance_km)} km)` }))]} />
            )}
            <Switch label="Garder ce tracé comme parcours" value={newRoute} onChange={setNewRoute} />
            {newRoute && <TextInput label="Nom du parcours" value={routeName} onChange={setRouteName} placeholder="Ex. Boucle du canal" />}
            {dups.length > 0 && <Banner status="warning" title="Il y a déjà une séance ce jour-là" description="Vérifie que ce n'est pas la même avant d'importer." collapsible={false} />}
          </>
        )}
        <HStack gap={2} hAlign="end">
          <Button label="Annuler" variant="ghost" onClick={onClose} />
          <Button label="Importer" variant="primary" isDisabled={!a || !a.date || !(a.duration_min > 0) || (newRoute && !routeName.trim())} onClick={save} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
