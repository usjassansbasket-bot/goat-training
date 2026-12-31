// Dossard virtuel : ton numéro, les tampons des séances clés, puis ton plan de course kilomètre par kilomètre.
import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Check, X, Flag } from 'lucide-react';
import { bibNumber, bibStamps, racePlan, elevationPerKm } from '../lib/adapt.js';
import { parseActivityFile } from '../lib/track.js';
import { EMPTY_GEAR } from '../lib/gear.js';
import { newId } from '../lib/store.js';
import { ElevationProfile } from './RouteTrace.jsx';
import { beep, buzz } from './sound.js';
import { predictTime, formatTime, parseTime } from '../lib/profile.js';
import { formatShort, formatDay, diffDays } from '../lib/dates.js';
import { storyCourse } from '../lib/stories.js';
import { ShareCard } from './ShareCard.jsx';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(r)}` : `${m}:${p(r)}`;
};

// Jour J : chrono de course, une touche par kilomètre passé, avance ou retard sur le plan.
function RaceDay({ goal, plan, onClose }) {
  const [start, setStart] = useState(null);
  const [now, setNow] = useState(0);
  const [passed, setPassed] = useState([]);
  const wake = useRef(null);
  useEffect(() => {
    if (!start) return undefined;
    const id = setInterval(() => setNow((Date.now() - start) / 1000), 250);
    navigator.wakeLock?.request?.('screen').then((l) => { wake.current = l; }).catch(() => {});
    return () => { clearInterval(id); wake.current?.release?.().catch?.(() => {}); };
  }, [start]);
  const i = passed.length;
  const row = plan[i];
  const lastDiff = i ? passed[i - 1] - plan[i - 1].at : null;
  const done = i >= plan.length;
  const mark = () => { setPassed([...passed, now]); buzz(40); beep(1046, 90); };
  const diffText = (d) => `${d > 0 ? '+' : '-'}${clock(Math.round(Math.abs(d)))}`;
  return (
    <div className="ms-fade" data-noswipe="" role="dialog" aria-modal="true" aria-label="Jour J"
      style={{ position: 'fixed', inset: 0, zIndex: 120, color: '#fff', background: '#0b0d12', display: 'flex', flexDirection: 'column', padding: 'calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))', gap: 14 }}>
      <HStack hAlign="between" vAlign="center">
        <Text weight="semibold" color="inherit">{goal.name}</Text>
        <button type="button" aria-label="Quitter" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 44, border: 0, background: 'rgba(255,255,255,.14)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><X size={22} /></button>
      </HStack>
      <div style={{ textAlign: 'center', fontSize: 'min(22vw, 104px)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{clock(Math.floor(now))}</div>
      {lastDiff != null && (
        <div style={{ textAlign: 'center', fontSize: 28, fontWeight: 800, color: lastDiff > 5 ? '#ff6b7a' : lastDiff < -5 ? '#4ade80' : '#fff' }}>
          {`${diffText(lastDiff)} ${lastDiff > 5 ? 'de retard' : lastDiff < -5 ? 'd\'avance' : ': pile dans le plan'}`}
        </div>
      )}
      {!done && row && (
        <div style={{ borderRadius: 20, background: 'rgba(255,255,255,.08)', padding: 16, display: 'grid', gap: 6 }}>
          <div style={{ fontSize: 15, opacity: 0.75 }}>{`Prochain : km ${km(row.km)}`}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums' }}>
            <span style={{ fontSize: 40, fontWeight: 800 }}>{clock(row.at)}</span>
            <span style={{ fontSize: 22, fontWeight: 700, opacity: 0.85 }}>{row.label}</span>
          </div>
          {row.note && <div style={{ fontSize: 17, fontWeight: 600 }}>{row.note}</div>}
        </div>
      )}
      {done && <div style={{ textAlign: 'center', fontSize: 24, fontWeight: 800 }}>{`Arrivée : ${clock(Math.round(passed[passed.length - 1]))}`}</div>}
      <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
        {!start && <button type="button" onClick={() => { setStart(Date.now()); beep(880, 300); buzz(200); }} style={bigBtn('#fff', '#0b0d12')}>Départ</button>}
        {start && !done && <button type="button" onClick={mark} style={bigBtn('#ff5d8f', '#fff')}>{`Km ${km(row.km)} passé`}</button>}
        {start && i > 0 && !done && <button type="button" onClick={() => setPassed(passed.slice(0, -1))} style={{ ...bigBtn('rgba(255,255,255,.12)', '#fff'), minHeight: 48, fontSize: 16 }}>Annuler le dernier km</button>}
      </div>
    </div>
  );
}
const bigBtn = (bg, fg) => ({ minHeight: 96, borderRadius: 24, border: 0, background: bg, color: fg, fontSize: 26, fontWeight: 800, cursor: 'pointer', width: '100%' });

export function Bib({ goal, profile, program, sessions, today, wallImage, gear: g, saveGear, onClose }) {
  const gear = { ...EMPTY_GEAR, ...(g || {}) };
  const traced = gear.routes.filter((r) => r.points?.length > 1 && r.points.some((p) => Number.isFinite(p[2])));
  const [routeId, setRouteId] = useState(traced.find((r) => r.race_goal_id === goal.id)?.id || '');
  const [importErr, setImportErr] = useState(null);
  const [raceDay, setRaceDay] = useState(false);
  const route = traced.find((r) => r.id === routeId) || null;
  const elevation = route && goal.distance_km ? elevationPerKm(route.points, goal.distance_km) : null;
  const importCourse = async (f) => {
    if (!f || !saveGear) return;
    setImportErr(null);
    try {
      const a = await parseActivityFile(f);
      const r = { id: newId(), name: goal.name, distance_km: a.distance_km, elevation_m: a.elevation_m, points: a.points, surface: 'route', race_goal_id: goal.id };
      await saveGear({ ...gear, routes: [...gear.routes, r] });
      setRouteId(r.id);
    } catch (e) { setImportErr(e.message); }
  };
  const name = profile?.answers?.prenom || '';
  const stamps = bibStamps(program, sessions, today, goal.date);
  const vdot = profile?.paces?.vdot;
  const pred = vdot && goal.distance_km ? Math.round(predictTime(vdot, goal.distance_km * 1000)) : null;
  const [target, setTarget] = useState(pred ? clock(pred) : '');
  const [story, setStory] = useState(false);
  const secs = parseTime(target);
  const plan = goal.distance_km && secs ? racePlan(goal.distance_km, secs, elevation) : [];
  const n = diffDays(today, goal.date);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(32rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Mon dossard" subtitle={`${goal.name} · ${formatDay(goal.date)}`} />
      <VStack gap={4} padding={4}>
        <div style={{ borderRadius: 22, padding: 18, background: 'linear-gradient(160deg,#ff5d8f,#ff8a3d)' }}>
          <div className="ms-pop" style={{ background: '#fff', color: '#111', borderRadius: 16, padding: '16px 14px', textAlign: 'center', position: 'relative', boxShadow: '0 10px 30px rgba(0,0,0,.25)' }}>
            {[10, null].map((l, i) => <span key={i} aria-hidden="true" style={{ position: 'absolute', top: 10, [i ? 'right' : 'left']: 10, width: 12, height: 12, borderRadius: 12, background: '#ff8a3d55' }} />)}
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.08em', color: '#ff5d8f' }}>{goal.name.toUpperCase()}</div>
            <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1, letterSpacing: '-.03em', margin: '6px 0' }}>{bibNumber(goal)}</div>
            <div style={{ fontSize: 14, color: '#555' }}>{[name, goal.distance_km && `${km(goal.distance_km)} km`, n > 0 ? `J-${n}` : 'Jour J'].filter(Boolean).join(' · ')}</div>
          </div>
        </div>

        {stamps.length > 0 && (
          <VStack gap={2}>
            <Text weight="semibold">{`Tampons : ${stamps.filter((s) => s.done).length} séances clés sur ${stamps.length}`}</Text>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))', gap: 8 }}>
              {stamps.map((s) => (
                <div key={s.id} title={`${s.title} · ${formatShort(s.date)}`} style={{ display: 'grid', justifyItems: 'center', gap: 2 }}>
                  <span style={{ width: 44, height: 44, borderRadius: 44, display: 'grid', placeItems: 'center', transform: s.done ? 'rotate(-12deg)' : 'none',
                    border: s.done ? '3px solid #ff5d8f' : '2px dashed var(--color-border)', color: s.done ? '#ff5d8f' : 'var(--color-text-secondary)', opacity: s.missed ? 0.5 : 1 }}>
                    {s.done ? <Check size={22} strokeWidth={3} /> : s.missed ? <X size={18} /> : null}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{formatShort(s.date)}</span>
                </div>
              ))}
            </div>
          </VStack>
        )}

        {goal.distance_km ? (
          <VStack gap={2}>
            <Text weight="semibold">Plan de course</Text>
            <TextInput label="Temps visé" value={target} onChange={setTarget} placeholder="Ex. 44:30 ou 1:39:00"
              description={pred ? `D'après ton niveau : ${formatTime(pred)}${goal.elevation_m > 300 || goal.terrain === 'trail' ? ' (sans compter le dénivelé)' : ''}` : 'Indique le temps que tu vises.'} />
            <Selector label="Profil du parcours" value={routeId} onChange={setRouteId}
              options={[{ value: '', label: 'Plat (sans tracé)' }, ...traced.map((r) => ({ value: r.id, label: `${r.name} (${km(r.distance_km)} km)` }))]} />
            {saveGear && !route && (
              <FileInput label="Importer le tracé de la course" description="Fichier GPX, TCX ou FIT donné par l'organisateur : l'allure suivra les côtes et les descentes."
                accept=".gpx,.tcx,.fit" value={null} onChange={importCourse} />
            )}
            {importErr && <Text color="secondary">{importErr}</Text>}
            {route && <ElevationProfile points={route.points} />}
            {plan.length > 0 && (
              <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                {plan.map((r, i) => (
                  <div key={r.km} style={{ display: 'grid', gridTemplateColumns: '3.4rem 1fr 1fr', gap: 8, padding: '8px 12px', alignItems: 'center',
                    background: i % 2 ? 'transparent' : 'var(--color-background-muted)', fontVariantNumeric: 'tabular-nums', fontSize: 14 }}>
                    <b>{`${km(r.km)} km`}</b>
                    <span>{r.label.replace('/km', '')}</span>
                    <span style={{ color: 'var(--color-text-secondary)', textAlign: 'right' }}>{clock(r.at)}</span>
                    {r.note && <span style={{ gridColumn: '1 / -1', fontSize: 13, color: 'var(--color-text-secondary)' }}>{r.note}</span>}
                  </div>
                ))}
              </div>
            )}
            <Text type="supporting" color="secondary">{elevation
              ? 'L\'allure suit le terrain : plus lente dans les côtes, plus rapide dans les descentes, pour le même effort.'
              : 'Départ un peu plus prudent, accélération sur le dernier cinquième : c\'est souvent comme ça qu\'on bat son chrono.'}</Text>
            {plan.length > 0 && <Button label="Mode jour J" variant="primary" icon={<Flag size={18} />} onClick={() => setRaceDay(true)} />}
          </VStack>
        ) : <Text color="secondary">Ajoute la distance de la course dans Objectifs pour obtenir ton plan kilomètre par kilomètre.</Text>}

        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Créer ma story" variant="primary" onClick={() => setStory(true)} />
        </HStack>
      </VStack>
      {raceDay && <RaceDay goal={goal} plan={plan} onClose={() => setRaceDay(false)} />}
      {story && <ShareCard contents={{ course: storyCourse(goal, profile, today, name, stamps) }} initial="course" image={wallImage} onClose={() => setStory(false)} />}
    </Dialog>
  );
}
