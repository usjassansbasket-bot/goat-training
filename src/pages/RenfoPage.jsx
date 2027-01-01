// Onglet Renfo : le renfo et la mobilité font partie de l'entraînement.
// Semaine de renfo placée selon tes séances clés, séance construite selon ton matériel et tes douleurs,
// routines de mobilité guidées (avant / après séance, matin, soir).
import { logSpots, painsOf } from '../lib/guard.js';
import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Dumbbell, CalendarDays, Package, Plus, RefreshCw, StretchHorizontal, Check, Sun, Moon, Flame, Wind, ListChecks, SlidersHorizontal, HeartPulse, ShieldPlus } from 'lucide-react';
import { StoryButton } from '../ui/Stories.jsx';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { Chips } from '../ui/Chips.jsx';
import { BodyMap } from '../ui/BodyMap.jsx';
import { LiveSession } from '../ui/LiveSession.jsx';
import { MobilityPlayer } from '../ui/MobilityPlayer.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { TemplateForm } from './MuscuPage.jsx';
import { ExerciseFigure } from '../ui/ExerciseFigure.jsx';
import { ExerciseSheet } from '../ui/ExerciseSheet.jsx';
import { FIGURES } from '../lib/figures.js';
import { showToast } from '../ui/Toast.jsx';
import { kindColor } from '../ui/Hybrid.jsx';
import { GROUPS, repsLabel, sideLabel, isTimed } from '../lib/exercises.js';
import { EQUIP, FOCUS, buildRenfo, planRenfoWeek, ROUTINES, routineSeconds, focusRotation } from '../lib/renfo.js';
import { INJURIES, STAGES, injuriesFor } from '../lib/injuries.js';
import { injuriesOfSpots, spotNames } from '../lib/muscles.js';
import { KineCard } from '../ui/Kine.jsx';
import { InjuriesPart, favoriteTiles } from '../ui/Injuries.jsx';
import { weekDays } from '../lib/hybrid.js';
import { addWorkout } from '../lib/program.js';
import { emptySession } from '../lib/sessions.js';
import { today as todayFn, startOfWeek, formatDay } from '../lib/dates.js';

const ROUTINE_ICON = { echauffement: Flame, retour: Wind, reveil: Sun, soir: Moon };

function ExerciseRow({ x, onSwap, onOpen }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
      <button type="button" onClick={onOpen} aria-label={`Voir le mouvement : ${x.name}`}
        style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, padding: 0, border: 0, background: 'none', font: 'inherit', color: 'inherit', textAlign: 'start', cursor: 'pointer' }}>
        <div style={{ width: 72, flexShrink: 0 }}>
          {FIGURES[x.exercise_id] ? <ExerciseFigure id={x.exercise_id} animate={false} radius={14} label={x.name} />
            : <div style={{ height: 60, borderRadius: 14, background: 'var(--color-background-muted)' }} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div><Text weight="semibold">{x.name}</Text></div>
          <div><Text size="sm" color="secondary">{`${x.sets.length} × ${repsLabel(x.exercise_id, x.sets[0].reps)}${isTimed(x.exercise_id) ? '' : ' répétitions'}${sideLabel(x.exercise_id) ? ` ${sideLabel(x.exercise_id)}` : ''} · ${GROUPS[x.group]}`}</Text></div>
          {x.tip && <div><Text size="sm" color="accent">{x.tip}</Text></div>}
        </div>
      </button>
      {x.alternatives > 1 && <Button label={`Changer ${x.name}`} isIconOnly variant="ghost" size="sm" icon={<Icon icon={RefreshCw} />} tooltip="Un autre exercice" onClick={onSwap} />}
    </div>
  );
}

export function RenfoPage({ sessions, goals, templates, prefs = {}, setPrefs, profile, program, saveProgram, features = {}, sports = [], planning }) {
  const t = todayFn();
  const [part, setPart] = useState('renfo');
  const [live, setLive] = useState(null);
  const [routine, setRoutine] = useState(null);
  const [logging, setLogging] = useState(null);
  const [editingTpl, setEditingTpl] = useState(null);
  const [sel, setSel] = useState(null); // date choisie dans la semaine de renfo
  const [focusPick, setFocusPick] = useState(null);
  const [minutesPick, setMinutesPick] = useState(null);
  const [swaps, setSwaps] = useState({});
  const [sheet, setSheet] = useState(null);
  const [injury, setInjury] = useState(null);

  const settings = { equip: [], perWeek: 2, ...(prefs.renfo || {}) };
  const setSettings = (patch) => setPrefs?.({ renfo: { ...settings, ...patch } });
  const { pains, spots } = painsOf(prefs, t);
  const setSpots = (m) => setPrefs?.(logSpots(prefs, t, m));
  const alike = Object.keys(spots).length ? injuriesOfSpots(spots).map((id) => ({ id, ...INJURIES[id] })) : injuriesFor(pains);
  const prog = features.programme ? program : null;
  const level = profile?.level || 'intermediaire';

  const days = useMemo(() => weekDays({ program: prog, profile, sessions, monday: startOfWeek(t), today: t, planning }), [prog, profile, sessions, t, planning]);
  const plan = planRenfoWeek({ days, sports, perWeek: settings.perWeek, today: t });
  const current = plan.find((p) => p.date === sel) || plan.find((p) => p.date >= t && !p.done) || null;
  const focus = focusPick || current?.focus || focusRotation(sports)[0];
  const minutes = minutesPick || current?.minutes || 25;
  const injuries = settings.injuries || {};
  const seance = buildRenfo({ focus, equip: settings.equip, pains, level, minutes, swaps, injuries, spots, injuryStages: settings.injuryStages });
  const openInjury = (id) => { setInjury(id); setPart('blessures'); window.scrollTo({ top: 0 }); };

  const choose = (p) => { setSel(p.date); setFocusPick(null); setMinutesPick(null); setSwaps({}); };
  const swap = (slot) => setSwaps((s) => ({ ...s, [slot]: (s[slot] || 0) + 1 }));
  const addToWeek = (p) => {
    saveProgram(addWorkout(prog, { date: p.date, subtype: 'renfo', duration_min: p.minutes, template: p.focus, details: FOCUS[p.focus].label }));
    showToast({ text: `Renfo ajouté le ${formatDay(p.date)}` });
  };
  const startLive = () => setLive({ name: seance.name, exercises: seance.exercises });
  const logSession = (s) => setLogging({ ...emptySession('muscu', t), note: s.name, duration_min: s.minutes,
    exercises: s.exercises.map((x) => ({ exercise_id: x.exercise_id, name: x.name, sets: x.sets })) });
  const logNoTimer = () => logSession({ ...seance, minutes });

  const todayMain = days.find((d) => d.date === t)?.items.find((x) => x.kind !== 'muscu' && x.state !== 'faite');
  const sorted = [...templates].sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));

  return (
    <VStack gap={4}>
      <Heading level={1}>Renfo</Heading>
      <SegmentedControl value={part} onChange={(v) => { setPart(v); setInjury(null); }} layout="fill">
        <SegmentedControlItem value="renfo" label="Séance" />
        <SegmentedControlItem value="blessures" label="Blessures" />
        <SegmentedControlItem value="mobilite" label="Mobilité" />
      </SegmentedControl>

      {part === 'renfo' && (
        <>
          <VStack gap={3} padding={5} className="ms-pop" style={{ borderRadius: 28, color: '#fff', background: 'radial-gradient(130% 100% at 100% 0%, #c9a4ff 0%, #8f52f0 45%, #46208f 100%)' }}>
            <VStack gap={1}>
              <Text weight="semibold" color="inherit" style={{ opacity: 0.85 }}>{current ? `${formatDay(current.date)}${current.source === 'suggestion' ? ' · conseillé' : ''}` : 'Quand tu veux'}</Text>
              <Text size="3xl" weight="bold" color="inherit">{FOCUS[focus].label}</Text>
              <Text color="inherit" style={{ opacity: 0.92 }}>{`${minutes} min · ${seance.exercises.length} exercices`}</Text>
              {seance.notes.map((n) => <Text key={n} size="sm" color="inherit" style={{ opacity: 0.85 }}>{n}</Text>)}
            </VStack>
            {seance.exercises.length > 0 && (
              <HStack gap={2} wrap="wrap">
                <StoryButton label="Démarrer" onClick={startLive} />
                <StoryButton isGhost label="C'est fait" onClick={logNoTimer} />
                {current?.source === 'suggestion' && prog && <StoryButton isPlain label="+ Ajouter à ma semaine" onClick={() => addToWeek({ ...current, focus, minutes })} />}
              </HStack>
            )}
          </VStack>

          <TileGroup>
            {favoriteTiles(settings, openInjury)}
            <Tile icon={ShieldPlus} title="Mes blessures" note={Object.keys(injuries).length ? Object.entries(injuries).filter(([id]) => INJURIES[id]).map(([id, st]) => `${INJURIES[id].name} (${STAGES[st]?.label})`).join(', ') : 'Périostite, essuie-glace, genou… : un renfo pour chacune'} onOpen={() => { setPart('blessures'); setInjury(null); }} />
            <Tile icon={Dumbbell} title="Les exercices" note={seance.exercises.map((x) => x.name).join(', ')}>
              <VStack gap={0}>{seance.exercises.map((x) => <ExerciseRow key={`${x.slot}-${x.exercise_id}`} x={x} onSwap={() => swap(x.slot)} onOpen={() => setSheet({ id: x.exercise_id, name: x.name })} />)}</VStack>
            </Tile>
            <Tile icon={SlidersHorizontal} title="Thème et durée" note={`${FOCUS[focus].short} · ${minutes} min`}>
              {[['Coureur', false], ['Haut du corps', true]].map(([label, isUpper]) => (
                <Chips key={label} label={label} value={focus} onChange={(v) => { if (v) { setFocusPick(v); setSwaps({}); } }}
                  options={Object.entries(FOCUS).filter(([, f]) => Boolean(f.isUpper) === isUpper).map(([value, f]) => ({ value, label: f.short, color: kindColor('muscu') }))} />
              ))}
              <Text size="sm" color="secondary">{seance.why}</Text>
              {FOCUS[focus].source && <Link href={FOCUS[focus].source[1]} isExternalLink>{FOCUS[focus].source[0]}</Link>}
              <Chips value={minutes} onChange={(v) => v && setMinutesPick(v)} options={[15, 25, 35].map((m) => ({ value: m, label: `${m} min` }))} />
            </Tile>
            <Tile icon={HeartPulse} title="Une douleur ?" note={Object.keys(pains).length ? `${spotNames(Object.keys(spots)).join(', ') || 'Notée aujourd\'hui'} · séance adaptée` : 'Trouve le muscle, la séance s\'adapte'}>
              <BodyMap value={spots} onChange={setSpots} hasOther={Object.keys(pains).length > 0} />
              <KineCard log={prefs.pain_log} today={t} kine={prefs.kine} onKine={(k) => setPrefs?.({ kine: k })} />
              {alike.length > 0 && (
                <VStack gap={2}>
                  <Text weight="semibold">Ça ressemble à quoi ?</Text>
                  <HStack gap={2} wrap="wrap">{alike.map((x) => <Button key={x.id} label={x.name} size="sm" variant="secondary" onClick={() => openInjury(x.id)} />)}</HStack>
                </VStack>
              )}
            </Tile>
          </TileGroup>

          <TileGroup>
          <Tile icon={CalendarDays} title="Ma semaine de renfo" aside={`${plan.filter((p) => p.done).length} / ${Math.max(plan.length, settings.perWeek)} faites${current ? ` · prochaine ${formatDay(current.date)}` : ''}`}>
            <VStack gap={2}>
              {plan.map((p) => {
                const isSel = current?.date === p.date;
                return (
                  <button key={p.date} type="button" onClick={() => choose(p)} aria-pressed={isSel}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, font: 'inherit', textAlign: 'start', cursor: 'pointer', color: 'inherit',
                      background: isSel ? `color-mix(in srgb, ${kindColor('muscu')} 18%, transparent)` : 'var(--color-background-muted)',
                      border: isSel ? `2px solid ${kindColor('muscu')}` : p.source === 'suggestion' ? '1.5px dashed var(--color-border)' : '1.5px solid transparent' }}>
                    <div style={{ width: 46, textAlign: 'center', lineHeight: 1.15 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: p.date === t ? 'var(--color-accent)' : 'var(--color-text-secondary)' }}>{formatDay(p.date).split(' ')[0]}</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{Number(p.date.slice(8))}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{`${FOCUS[p.focus].label} · ${p.minutes} min`}</div>
                      <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                        {p.done ? 'Faite' : p.source === 'programme' ? 'Prévue dans ton programme' : p.source === 'fixe' ? 'Prévue' : `Conseillé : ${p.why.join(', ') || 'bon moment'}`}
                      </div>
                    </div>
                    {p.done && <Icon icon={Check} color="accent" />}
                  </button>
                );
              })}
              {plan.length < settings.perWeek && <Text color="secondary">{plan.length ? 'Pas d\'autre bon jour cette semaine sans gêner tes séances clés : une routine de mobilité fera l\'affaire.' : 'Pas de bon jour libre cette semaine : une routine de mobilité fera l\'affaire.'}</Text>}
              <Chips label="Séances de renfo par semaine" value={settings.perWeek} onChange={(v) => v && setSettings({ perWeek: v })}
                options={[1, 2, 3].map((n) => ({ value: n, label: `${n}` }))} />
              <Text size="sm" color="secondary">Jamais la veille d'un fractionné, d'une sortie longue ou d'un match, ni deux jours de suite.</Text>
            </VStack>
          </Tile>
          <Tile icon={Package} title="Mon matériel" note={settings.equip.map((k) => EQUIP[k]).filter(Boolean).join(', ') || 'Poids du corps'}>
            <Chips isMulti value={settings.equip} onChange={(v) => setSettings({ equip: v })}
              options={Object.entries(EQUIP).filter(([k]) => k !== 'pdc').map(([value, label]) => ({ value, label }))} />
            <Text size="sm" color="secondary">{settings.equip.length ? 'Les séances utilisent ce matériel, et le poids du corps quand c\'est mieux.' : 'Rien de coché : tout se fait au poids du corps, à la maison.'}</Text>
          </Tile>
          <Tile icon={ListChecks} title="Mes séances perso" note={`${sorted.length} séance${sorted.length > 1 ? 's' : ''} enregistrée${sorted.length > 1 ? 's' : ''}`}>
            <VStack gap={2}>
              {sorted.map((x) => (
                <HStack key={x.id} gap={2} vAlign="center">
                  <div style={{ flex: 1 }}><div><Text weight="semibold">{x.name}</Text></div><div><Text size="sm" color="secondary">{`${x.exercises.length} exercices`}</Text></div></div>
                  <Button label="Lancer" size="sm" onClick={() => setLive({ name: x.name, exercises: x.exercises, templateId: x.id })} />
                  <Button label="Modifier" size="sm" variant="ghost" onClick={() => setEditingTpl(x)} />
                </HStack>
              ))}
              <HStack><Button label="Créer une séance perso" icon={<Icon icon={ListChecks} />} onClick={() => setEditingTpl({ name: '', exercises: [] })} /></HStack>
            </VStack>
          </Tile>
          </TileGroup>
        </>
      )}

      {part === 'blessures' && (
        <InjuriesPart onFocus={(f) => { setFocusPick(f); setSwaps({}); setPart('renfo'); window.scrollTo({ top: 0 }); }} settings={settings} setSettings={setSettings} pains={pains} level={level} open={injury} setOpen={setInjury}
          onStart={(s) => setLive({ name: s.name, exercises: s.exercises })} onLog={logSession}
          renderExercise={(x, onSwap) => <ExerciseRow key={`${x.slot}-${x.exercise_id}`} x={x} onSwap={onSwap} onOpen={() => setSheet({ id: x.exercise_id, name: x.name, tip: x.tip })} />} />
      )}

      {part === 'mobilite' && (
        <>
          {todayMain && (
            <VStack gap={2}>
              <Text weight="semibold">{`Autour de ta séance : ${todayMain.title}`}</Text>
              <HStack gap={2} wrap="wrap">
                <Button label={`Avant · ${Math.round(routineSeconds(ROUTINES.echauffement) / 60)} min`} variant="primary" icon={<Icon icon={Flame} />} onClick={() => setRoutine(ROUTINES.echauffement)} />
                <Button label={`Après · ${Math.round(routineSeconds(ROUTINES.retour) / 60)} min`} icon={<Icon icon={Wind} />} onClick={() => setRoutine(ROUTINES.retour)} />
              </HStack>
            </VStack>
          )}
          <TileGroup>
            {Object.entries(ROUTINES).map(([k, r]) => (
              <Tile key={k} icon={ROUTINE_ICON[k] || StretchHorizontal} color="#2bb3a6" title={r.name} note={r.when} value={`${Math.round(routineSeconds(r) / 60)} min`}>
                <HStack gap={2} wrap="wrap">
                  {r.steps.map((st, n) => <VStack key={`${st.fig}-${n}`} style={{ width: 'calc(var(--spacing-1) * 16)' }}><ExerciseFigure id={st.fig} animate={false} radius={8} bg label={st.name} /></VStack>)}
                </HStack>
                <HStack><Button label="Lancer" variant="primary" onClick={() => setRoutine(r)} /></HStack>
              </Tile>
            ))}
          </TileGroup>
          <Text size="sm" color="secondary">Étirements lents et sans douleur. Avant l'effort, du mouvement plutôt que des étirements tenus.</Text>
        </>
      )}

      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {sheet && <ExerciseSheet {...sheet} onClose={() => setSheet(null)} />}
      {routine && <MobilityPlayer routine={routine} onClose={() => setRoutine(null)} />}
      <SessionForm isOpen={Boolean(logging)} initial={logging} sessions={sessions} onClose={() => setLogging(null)} />
      {editingTpl && <TemplateForm initial={editingTpl} onClose={() => setEditingTpl(null)} />}
    </VStack>
  );
}
