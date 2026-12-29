// Onglet Renfo : le renfo et la mobilité font partie de l'entraînement.
// Semaine de renfo placée selon tes séances clés, séance construite selon ton matériel et tes douleurs,
// routines de mobilité guidées (avant / après séance, matin, soir).
import { logPains } from '../lib/guard.js';
import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Dumbbell, CalendarDays, Package, Plus, RefreshCw, StretchHorizontal, Check, Sun, Moon, Flame, Wind, ListChecks } from 'lucide-react';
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
import { GROUPS, repsLabel, isTimed } from '../lib/exercises.js';
import { EQUIP, FOCUS, buildRenfo, planRenfoWeek, ROUTINES, routineSeconds, focusRotation } from '../lib/renfo.js';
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
          <div><Text size="sm" color="secondary">{`${x.sets.length} × ${repsLabel(x.exercise_id, x.sets[0].reps)}${isTimed(x.exercise_id) ? '' : ' répétitions'} · ${GROUPS[x.group]}`}</Text></div>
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

  const settings = { equip: [], perWeek: 2, ...(prefs.renfo || {}) };
  const setSettings = (patch) => setPrefs?.({ renfo: { ...settings, ...patch } });
  const pains = prefs.pains?.date === t ? prefs.pains.zones : {};
  const setPains = (z) => setPrefs?.(logPains(prefs, t, z));
  const prog = features.programme ? program : null;
  const level = profile?.level || 'intermediaire';

  const days = useMemo(() => weekDays({ program: prog, profile, sessions, monday: startOfWeek(t), today: t, planning }), [prog, profile, sessions, t, planning]);
  const plan = planRenfoWeek({ days, sports, perWeek: settings.perWeek, today: t });
  const current = plan.find((p) => p.date === sel) || plan.find((p) => p.date >= t && !p.done) || null;
  const focus = focusPick || current?.focus || focusRotation(sports)[0];
  const minutes = minutesPick || current?.minutes || 25;
  const seance = buildRenfo({ focus, equip: settings.equip, pains, level, minutes, swaps });

  const choose = (p) => { setSel(p.date); setFocusPick(null); setMinutesPick(null); setSwaps({}); };
  const swap = (slot) => setSwaps((s) => ({ ...s, [slot]: (s[slot] || 0) + 1 }));
  const addToWeek = (p) => {
    saveProgram(addWorkout(prog, { date: p.date, subtype: 'renfo', duration_min: p.minutes, template: p.focus, details: FOCUS[p.focus].label }));
    showToast({ text: `Renfo ajouté le ${formatDay(p.date)}` });
  };
  const startLive = () => setLive({ name: seance.name, exercises: seance.exercises });
  const logNoTimer = () => setLogging({ ...emptySession('muscu', t), note: seance.name, duration_min: minutes,
    exercises: seance.exercises.map((x) => ({ exercise_id: x.exercise_id, name: x.name, sets: x.sets })) });

  const todayMain = days.find((d) => d.date === t)?.items.find((x) => x.kind !== 'muscu' && x.state !== 'faite');
  const sorted = [...templates].sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={1}>Renfo</Heading>
        <Text color="secondary">Courir plus fort et te blesser moins : le renfo et la mobilité font partie de l'entraînement, pas du bonus.</Text>
      </VStack>
      <SegmentedControl value={part} onChange={setPart} layout="fill">
        <SegmentedControlItem value="renfo" label="Renforcement" />
        <SegmentedControlItem value="mobilite" label="Mobilité" />
      </SegmentedControl>

      {part === 'renfo' && (
        <>
          <Tile icon={CalendarDays} title="Ma semaine de renfo" aside={`${plan.filter((p) => p.done).length} / ${Math.max(plan.length, settings.perWeek)} faites`}>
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
              {current?.source === 'suggestion' && prog && (
                <HStack><Button label={`Ajouter le ${formatDay(current.date)} à ma semaine`} icon={<Icon icon={Plus} />} onClick={() => addToWeek(current)} /></HStack>
              )}
              <Chips label="Séances de renfo par semaine" value={settings.perWeek} onChange={(v) => v && setSettings({ perWeek: v })}
                options={[1, 2, 3].map((n) => ({ value: n, label: `${n}` }))} />
              <Text size="sm" color="secondary">Jamais la veille d'un fractionné, d'une sortie longue ou d'un match, ni deux jours de suite.</Text>
            </VStack>
          </Tile>

          <Tile icon={Dumbbell} title={current ? `Séance du ${formatDay(current.date)}` : 'Ma séance'} aside={`${seance.exercises.length} exercices`}>
            <VStack gap={3}>
              <Chips value={focus} onChange={(v) => { if (v) { setFocusPick(v); setSwaps({}); } }}
                options={Object.entries(FOCUS).map(([value, f]) => ({ value, label: f.short, color: kindColor('muscu') }))} />
              <Text size="sm" color="secondary">{seance.why}</Text>
              <Chips value={minutes} onChange={(v) => v && setMinutesPick(v)} options={[15, 25, 35].map((m) => ({ value: m, label: `${m} min` }))} />
              <Collapsible trigger={Object.keys(pains).length ? `Douleurs aujourd'hui (${Object.keys(pains).length})` : 'Une douleur ? Touche la zone'} defaultIsOpen={Object.keys(pains).length > 0}>
                <VStack paddingBlock={2}><BodyMap value={pains} onChange={setPains} /></VStack>
              </Collapsible>
              {seance.notes.map((n) => <Text key={n} size="sm" color="accent">{n}</Text>)}
              <div>{seance.exercises.map((x) => <ExerciseRow key={`${x.slot}-${x.exercise_id}`} x={x} onSwap={() => swap(x.slot)} onOpen={() => setSheet({ id: x.exercise_id, name: x.name })} />)}</div>
              <HStack gap={2} wrap="wrap">
                <Button label="Démarrer en direct" variant="primary" isDisabled={!seance.exercises.length} onClick={startLive} />
                <Button label="Noter sans chrono" isDisabled={!seance.exercises.length} onClick={logNoTimer} />
              </HStack>
            </VStack>
          </Tile>

          <TileGroup>
          <Tile icon={Package} title="Mon matériel" note={settings.equip.map((k) => EQUIP[k]).filter(Boolean).join(', ') || 'Poids du corps'}>
            <Chips isMulti value={settings.equip} onChange={(v) => setSettings({ equip: v })}
              options={Object.entries(EQUIP).filter(([k]) => k !== 'pdc').map(([value, label]) => ({ value, label }))} />
            <Text size="sm" color="secondary">{settings.equip.length ? 'Les séances utilisent ce matériel, et le poids du corps quand c\'est mieux.' : 'Rien de coché : tout se fait au poids du corps, à la maison.'}</Text>
          </Tile>
          </TileGroup>

          <Collapsible trigger={`Mes séances perso (${sorted.length})`}>
            <VStack gap={2} paddingBlock={2}>
              {sorted.map((x) => (
                <HStack key={x.id} gap={2} vAlign="center">
                  <div style={{ flex: 1 }}><div><Text weight="semibold">{x.name}</Text></div><div><Text size="sm" color="secondary">{`${x.exercises.length} exercices`}</Text></div></div>
                  <Button label="Lancer" size="sm" onClick={() => setLive({ name: x.name, exercises: x.exercises, templateId: x.id })} />
                  <Button label="Modifier" size="sm" variant="ghost" onClick={() => setEditingTpl(x)} />
                </HStack>
              ))}
              <HStack><Button label="Créer une séance perso" icon={<Icon icon={ListChecks} />} onClick={() => setEditingTpl({ name: '', exercises: [] })} /></HStack>
            </VStack>
          </Collapsible>
        </>
      )}

      {part === 'mobilite' && (
        <>
          {todayMain && (
            <Tile icon={StretchHorizontal} title={`Autour de ta séance : ${todayMain.title}`}>
              <Text color="secondary">Quelques minutes avant pour préparer les articulations, quelques minutes après pour récupérer.</Text>
              <HStack gap={2} wrap="wrap">
                <Button label={`Avant · ${Math.round(routineSeconds(ROUTINES.echauffement) / 60)} min`} variant="primary" icon={<Icon icon={Flame} />} onClick={() => setRoutine(ROUTINES.echauffement)} />
                <Button label={`Après · ${Math.round(routineSeconds(ROUTINES.retour) / 60)} min`} icon={<Icon icon={Wind} />} onClick={() => setRoutine(ROUTINES.retour)} />
              </HStack>
            </Tile>
          )}
          <VStack gap={2}>
            {Object.entries(ROUTINES).map(([k, r]) => (
              <button key={k} type="button" onClick={() => setRoutine(r)}
                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px', borderRadius: 18, border: '1px solid var(--color-border)', background: 'var(--color-background-muted)', font: 'inherit', color: 'inherit', textAlign: 'start', cursor: 'pointer' }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'color-mix(in srgb, #2bb3a6 25%, transparent)', color: '#4fd1c5' }}>
                  <Icon icon={ROUTINE_ICON[k] || StretchHorizontal} color="inherit" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{r.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{`${r.when} · ${Math.round(routineSeconds(r) / 60)} min · ${r.steps.length} mouvements`}</div>
                  <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                    {r.steps.slice(0, 4).map((st) => <div key={st.fig} style={{ width: 46 }}><ExerciseFigure id={st.fig} animate={false} radius={8} bg label={st.name} /></div>)}
                  </div>
                </div>
              </button>
            ))}
          </VStack>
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
