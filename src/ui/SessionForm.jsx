// Formulaire de séance (création et modification), dans une fenêtre.
import { useState, useEffect } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Slider } from '@astryxdesign/core/Slider';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Banner } from '@astryxdesign/core/Banner';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import * as store from '../lib/store.js';
import { SPORTS, emptySession, validateSession, normalizeSession, findSameDay, subtypeLabel } from '../lib/sessions.js';
import { formatDuration } from '../lib/dates.js';
import { ExercisesEditor } from './ExercisesEditor.jsx';
import { Card } from '@astryxdesign/core/Card';
import { useSetting, useWallpaperImage, usePrefs } from './hooks.js';
import { EMPTY_GEAR, suggestShoe } from '../lib/gear.js';
import { comparePast, duelText } from '../lib/adapt.js';
import { storySeance } from '../lib/stories.js';
import { ActivityAnalysis } from './ActivityAnalysis.jsx';
import { hrSettings } from '../lib/activity.js';
import { ShareCard } from './ShareCard.jsx';
import { showToast } from './Toast.jsx';

const err = (m) => (m ? { type: 'error', message: m } : undefined);
const val = (v) => (v === '' || v == null ? null : Number(v));

export function SessionForm({ initial, sessions, isOpen, onClose, sports }) {
  const [s, setS] = useState(initial);
  const [errors, setErrors] = useState({});
  const [ignoreDup, setIgnoreDup] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [story, setStory] = useState(false);
  const [gearRec] = useSetting('gear');
  const [wallImage] = useWallpaperImage();
  const [prefs] = usePrefs();
  const gear = { ...EMPTY_GEAR, ...(gearRec || {}) };

  useEffect(() => {
    setS(initial);
    setErrors({});
    setIgnoreDup(false);
  }, [initial]);

  if (!s) return null;
  const isEdit = Boolean(s.id);
  const set = (patch) => setS((cur) => ({ ...cur, ...patch }));
  const dups = findSameDay(sessions || [], s);

  const changeSport = (sport) => {
    const base = emptySession(sport, s.date);
    setS({ ...base, id: s.id, created_at: s.created_at, duration_min: s.duration_min, effort: s.effort, note: s.note, source: s.source });
  };

  const submit = async () => {
    const e = validateSession(s);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (dups.length && !ignoreDup) return;
    const before = isEdit ? sessions.find((x) => x.id === s.id) : null;
    const final = { ...s };
    if (final.sport === 'course' && final.shoe_id === undefined && !isEdit) final.shoe_id = suggestShoe(gear.shoes, sessions || [], final.subtype)?.id;
    const rec = await store.save('sessions', normalizeSession(final));
    showToast({ text: isEdit ? 'Séance modifiée' : 'Séance notée', undo: () => (before ? store.save('sessions', before) : store.remove('sessions', rec.id)) });
    onClose();
  };

  const runSports = Object.entries(SPORTS).filter(([k]) => k !== 'muscu' && (!sports || sports.includes(k) || k === s.sport));

  const doDelete = async () => {
    const before = sessions.find((x) => x.id === s.id);
    await store.remove('sessions', s.id);
    if (before) showToast({ text: 'Séance supprimée', undo: () => store.save('sessions', before) });
    setConfirmDelete(false);
    onClose();
  };

  return (
    <>
      <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} purpose="form" width="min(36rem, 100vw)" maxHeight="92dvh">
        <DialogHeader onOpenChange={(o) => !o && onClose()} subtitle={s.source === 'garmin' ? 'Importée de Garmin' : s.source === 'strava' ? 'Importée de Strava' : s.source === 'intervals' ? 'Importée de ta montre (intervals.icu)' : s.source === 'montre' ? 'Importée de ta montre' : undefined}
          title={s.sport === 'muscu' ? (isEdit ? 'Modifier la séance de renfo' : 'Séance de renfo') : isEdit ? 'Modifier la séance' : 'Nouvelle séance'} />
        <VStack gap={4} padding={4}>
          {isEdit && s.analysis && <ActivityAnalysis session={s} hr={hrSettings(prefs, sessions || [])} />}
          {/* Le renfo n'est pas un sport : il se note depuis l'onglet Renfo ou le programme. */}
          {s.sport !== 'muscu' && runSports.length > 1 && <SegmentedControl value={s.sport} onChange={changeSport} layout="fill">
            {runSports.map(([k, v]) => (
              <SegmentedControlItem key={k} value={k} label={v.label} />
            ))}
          </SegmentedControl>}
          {s.sport !== 'muscu' && (
            <Selector label="Type de séance" value={s.subtype} status={err(errors.subtype)} onChange={(v) => set({ subtype: v, subtype_set: true })}
              options={Object.entries(SPORTS[s.sport].subtypes).map(([value, label]) => ({ value, label }))} />
          )}
          <DateInput label="Date" value={s.date} onChange={(v) => set({ date: v || '' })} status={err(errors.date)} weekStartsOn="mon" isRequired />
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Durée" units="min" value={val(s.duration_min)} min={1} isRequired status={err(errors.duration_min)}
              onChange={(v) => set({ duration_min: v })} />
            {s.sport === 'course' && (
              <>
                <NumberInput label="Distance" units="km" value={val(s.distance_km)} min={0} step={0.1} isRequired status={err(errors.distance_km)}
                  onChange={(v) => set({ distance_km: v })} />
                <NumberInput label="Dénivelé" units="m D+" value={val(s.elevation_m)} min={0} isOptional
                  onChange={(v) => set({ elevation_m: v })} />
              </>
            )}
          </HStack>
          {s.sport === 'course' && (gear.shoes.some((x) => !x.retired) || gear.routes.length > 0) && (
            <HStack gap={3} wrap="wrap">
              {gear.shoes.some((x) => !x.retired || x.id === s.shoe_id) && (
                <Selector label="Chaussures" value={s.shoe_id ?? (isEdit ? '' : suggestShoe(gear.shoes, sessions || [], s.subtype)?.id || '')}
                  onChange={(v) => set({ shoe_id: v || null })}
                  options={[{ value: '', label: 'Non précisé' }, ...gear.shoes.filter((x) => !x.retired || x.id === s.shoe_id).map((x) => ({ value: x.id, label: x.name }))]} />
              )}
              {gear.routes.length > 0 && (
                <Selector label="Parcours" value={s.route_id || ''}
                  onChange={(v) => {
                    const r = gear.routes.find((x) => x.id === v);
                    set({ route_id: v || null, ...(r && !s.distance_km ? { distance_km: r.distance_km, elevation_m: r.elevation_m ?? s.elevation_m } : {}) });
                  }}
                  options={[{ value: '', label: 'Aucun' }, ...gear.routes.map((x) => ({ value: x.id, label: x.name }))]} />
              )}
            </HStack>
          )}
          {!(isEdit && s.analysis) && s.points?.length > 1 && <ActivityAnalysis session={s} hr={hrSettings(prefs, sessions || [])} />}
          {isEdit && s.sport === 'course' && (() => {
            const d = comparePast(s, sessions || []);
            return d ? (
              <Banner status={d.lead >= 0 ? 'success' : 'info'} collapsible={false} title="Duel contre ton ancien toi" description={duelText(d)} />
            ) : null;
          })()}
          <Slider label="Effort ressenti" description={s.effort_source === 'fc' ? 'Estimé depuis ton cœur : ajuste si besoin' : '1 = très facile, 10 = maximal'} value={Number(s.effort) || 5} min={1} max={10} step={1}
            valueDisplay="text" status={err(errors.effort)} onChange={(v) => set({ effort: v, effort_source: 'manuel' })}
            marks={[{ value: 1, label: '1' }, { value: 5, label: '5' }, { value: 10, label: '10' }]} />
          {s.sport === 'muscu' && (
            <VStack gap={2}>
              <Text weight="semibold">Exercices</Text>
              {errors.exercises && <Text color="accent">{errors.exercises}</Text>}
              <ExercisesEditor exercises={s.exercises || []} onChange={(exercises) => set({ exercises })} />
            </VStack>
          )}
          <TextArea label="Note" isOptional value={s.note || ''} onChange={(v) => set({ note: v })} rows={2} />
          {dups.length > 0 && (
            <Banner status="warning" collapsible={false}
              title="Séance peut-être déjà notée"
              description={`Il y a déjà ${dups.length > 1 ? `${dups.length} séances` : 'une séance'} de ${SPORTS[s.sport].label.toLowerCase()} ce jour-là : ${dups
                .map((d) => `${subtypeLabel(d) || SPORTS[d.sport].label} ${formatDuration(d.duration_min)}${d.source === 'garmin' ? ' (Garmin)' : ''}`)
                .join(', ')}.`}>
              <Switch label="Ce n'est pas un doublon, enregistrer quand même" value={ignoreDup} onChange={setIgnoreDup} />
            </Banner>
          )}
          <HStack gap={2} hAlign="between">
            {isEdit ? (
              <HStack gap={2}>
                <Button label="Supprimer" variant="destructive" onClick={() => setConfirmDelete(true)} />
                <Button label="Story" variant="ghost" onClick={() => setStory(true)} />
              </HStack>
            ) : <Text> </Text>}
            <HStack gap={2}>
              <Button label="Annuler" variant="ghost" onClick={onClose} />
              <Button label="Enregistrer" variant="primary" onClick={submit} isDisabled={dups.length > 0 && !ignoreDup} />
            </HStack>
          </HStack>
        </VStack>
      </Dialog>
      <AlertDialog isOpen={confirmDelete} onOpenChange={setConfirmDelete} title="Supprimer cette séance ?"
        description="Elle sera retirée de tes statistiques. Tu pourras annuler juste après." actionLabel="Supprimer" cancelLabel="Annuler" onAction={doDelete} />
      {story && <ShareCard contents={{ seance: storySeance(normalizeSession(s), '') }} initial="seance" image={wallImage} onClose={() => setStory(false)} />}
    </>
  );
}
