// Coach : niveau estimé, garde-fou blessure, douleurs dans le temps, pause et reprise, fin de cycle, ravitos.
import { useState, useMemo } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Icon } from '@astryxdesign/core/Icon';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { DateInput } from '@astryxdesign/core/DateInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Gauge, ShieldCheck, ShieldAlert, Activity, PauseCircle, PlayCircle, Flag, Sparkles, CupSoda, TrendingUp, TrendingDown, Footprints, ChevronRight, ChevronDown, Minus, Plus } from 'lucide-react';
import { Tile } from './Tile.jsx';
import { Chips } from './Chips.jsx';
import { RiskBody, RISK_COLOR, BodyShape, BODY_POINTS, Spot, VIEW_W, VIEW_H } from './Body.jsx';
import { estimateLevel, refreshPaces, CONFIDENCE } from '../lib/level.js';
import { PAIN_PLAN, TREND_LABEL, painTrends, FEELS } from '../lib/guard.js';
import { SOURCE_LABEL } from '../lib/target.js';
import { PAUSE_REASONS, repriseSteps, cycleReview, nextCycle, programEnd, isCycleOver } from '../lib/pause.js';
import { fuelPlan, fuelShopping, needsFuel, RECIPES, BRAND_EXAMPLES } from '../lib/fuel.js';

export { raceMinutes } from '../lib/fuel.js';
import { FoodArt, GelPack, Flask, Dates, Banana, Chew, Bottle, Ingredient } from './FuelArt.jsx';
import { RACE_LABELS, formatTime, formatPace, buildProfile } from '../lib/profile.js';
import { buildAutoProgram, TARGETS, PHASES } from '../lib/program.js';
import { formatDay, formatShort, diffDays } from '../lib/dates.js';

const kmh = (v) => `${String(v).replace('.', ',')} km/h`;
const LV = { ok: '#2fbf71', orange: '#f2a93b', rouge: '#ff5d6e' };
const Pill = ({ color, children }) => (
  <span className="ms-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: `${color}22`, color }}>{children}</span>
);

// ---------- Niveau estimé ----------

export function LevelTile({ sessions, profile, saveProfile, program, saveProgram, today }) {
  const est = useMemo(() => estimateLevel(sessions, today, profile), [sessions, today, profile]);
  const [done, setDone] = useState(false);
  if (!est) {
    return (
      <Tile icon={Gauge} title="Mon niveau" note="Note 2 ou 3 sorties pour le voir">
        <Text color="secondary">Note 2 ou 3 sorties avec la distance (footing, sortie longue ou course) : ta VMA et tes chronos possibles se calculent tout seuls, et se mettent à jour à chaque sortie.</Text>
      </Tile>
    );
  }
  const apply = async () => {
    const paces = est.paces;
    if (saveProfile) await saveProfile({ ...(profile || buildProfile({})), paces });
    if (program && saveProgram && profile?.paces) await saveProgram(refreshPaces(program, profile.paces, paces, today));
    setDone(true);
  };
  return (
    <Tile tone="accent" icon={Gauge} title="Mon niveau" aside="d'après tes sorties" value={kmh(est.vma_kmh)} note={est.shouldUpdate && saveProfile && !done ? 'Allures à mettre à jour' : 'VMA estimée d\'après tes sorties'}>
      <VStack gap={4}>
        <HStack gap={4} vAlign="end" wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" color="secondary">VMA estimée</Text>
            <Text size="4xl" weight="bold" hasTabularNumbers>{kmh(est.vma_kmh)}</Text>
          </VStack>
          {est.trendKmh != null && Math.abs(est.trendKmh) >= 0.2 && (
            <Pill color={est.trendKmh > 0 ? LV.ok : LV.orange}>
              <Icon icon={est.trendKmh > 0 ? TrendingUp : TrendingDown} size="sm" color="inherit" />
              {`${est.trendKmh > 0 ? '+' : ''}${String(est.trendKmh).replace('.', ',')} km/h en 2 mois`}
            </Pill>
          )}
        </HStack>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {Object.keys(RACE_LABELS).map((k) => (
            <VStack key={k} gap={0.5} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
              <Text type="supporting" color="secondary">{RACE_LABELS[k]}</Text>
              <Text size="xl" weight="semibold" hasTabularNumbers>{formatTime(est.predictions[k])}</Text>
            </VStack>
          ))}
        </div>
        <Text type="supporting" color="secondary">{`${CONFIDENCE[est.confidence]} ${est.count} sortie${est.count > 1 ? 's' : ''} prise${est.count > 1 ? 's' : ''} en compte.`}</Text>
        {est.shouldUpdate && saveProfile && !done && (
          <VStack gap={2} padding={3} style={{ borderRadius: 16, background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)' }}>
            <Text weight="semibold">{est.profileKmh ? `Tes allures sont calculées sur ${kmh(est.profileKmh)}.` : 'Tu n\'as pas encore d\'allures de référence.'}</Text>
            <Text size="sm" color="secondary">{`Passer à ${kmh(est.vma_kmh)} : footing ${formatPace(est.paces.facile[0]).replace('/km', '')}–${formatPace(est.paces.facile[1])}, seuil ${formatPace(est.paces.seuil)}.${program ? ' Les séances à venir sont mises à jour.' : ''}`}</Text>
            <HStack><Button label="Mettre à jour mes allures" variant="primary" onClick={apply} /></HStack>
          </VStack>
        )}
        {done && <Text weight="semibold" color="accent">Allures mises à jour.</Text>}
      </VStack>
    </Tile>
  );
}

// ---------- Garde-fou blessure ----------

export function GuardList({ guard }) {
  return (
    <VStack gap={3}>
      {guard.checks.map((c) => (
        <HStack key={c.id} gap={3} vAlign="start">
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 12, marginTop: 5, flexShrink: 0, background: LV[c.level] }} />
          <VStack gap={0.5} style={{ flex: 1 }}>
            <Text weight="semibold">{c.title}</Text>
            <Text size="sm" color="secondary">{c.text}</Text>
          </VStack>
        </HStack>
      ))}
    </VStack>
  );
}

const RISK_LABEL = (score) => (score >= 75 ? 'Risque élevé' : score >= 50 ? 'À surveiller' : score >= 25 ? 'Équilibré' : 'Tranquille');
const painSpots = (log, today) => painTrends(log, today).filter((p) => p.days14 > 0)
  .map((p) => ({ zone: p.zone, color: p.forte14 ? '#ff4d5e' : '#ff9f43', pulse: p.trend === 'en_hausse' }));

// Corps-jauge + score + contrôles en pastilles.
export function GuardView({ guard, log, today, height = 260 }) {
  const spots = useMemo(() => painSpots(log, today), [log, today]);
  const c = RISK_COLOR(guard.score);
  return (
    <HStack gap={4} vAlign="center">
      <div style={{ position: 'relative', flexShrink: 0, padding: '4px 10px 4px 0' }}>
        <RiskBody score={guard.score} spots={spots} height={height} />
        {/* Graduation */}
        <div aria-hidden="true" style={{ position: 'absolute', right: -2, top: 4, bottom: 4, width: 4, borderRadius: 4, background: 'linear-gradient(to top, #2fbf71, #9ad04a 45%, #f2a93b 62%, #ff5d6e 85%)' }} />
      </div>
      <VStack gap={3} style={{ flex: 1, minWidth: 0 }}>
        <VStack gap={0}>
          <span style={{ fontSize: 44, fontWeight: 800, lineHeight: 1, color: c, fontVariantNumeric: 'tabular-nums' }}>{guard.score}<span style={{ fontSize: 18, opacity: 0.7 }}>/100</span></span>
          <Text weight="semibold">{RISK_LABEL(guard.score)}</Text>
          <Text size="sm" color="secondary">Repère de risque</Text>
        </VStack>
        <VStack gap={1.5}>
          {guard.checks.map((k) => (
            <HStack key={k.id} gap={2} vAlign="center">
              <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 9, flexShrink: 0, background: LV[k.level], boxShadow: k.level !== 'ok' ? `0 0 0 3px ${LV[k.level]}33` : 'none' }} />
              <Text size="sm" color={k.level === 'ok' ? 'secondary' : 'primary'} weight={k.level === 'ok' ? 'normal' : 'semibold'} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.title.replace(' : douleur qui revient', '')}</Text>
            </HStack>
          ))}
        </VStack>
      </VStack>
    </HStack>
  );
}

const mainBase = (guard) => Math.round(guard.target.baseKm || (guard.target.run || 0) / guard.target.pace) || 10;

// Réglages : le ressenti (valable une semaine) et la semaine normale, utilisée quand il n'y a pas de plan.
export function GuardSettings({ guard, settings, today, onSettings }) {
  const g = settings || {};
  const base = g.base_km || null;
  const set = (patch) => onSettings({ ...g, ...patch });
  return (
    <VStack gap={3}>
      <Chips label="Comment tu te sens ?" value={guard.feel} onChange={(v) => set({ feel: v ? { v, date: today } : null })}
        options={Object.entries(FEELS).map(([value, label]) => ({ value, label }))} />
      {guard.isFeelIgnored && <Text size="sm" color="secondary">Tu as noté des douleurs : elles passent avant le ressenti, on reste prudent.</Text>}
      <VStack gap={1}>
        <Text weight="semibold">Ma semaine normale</Text>
        <Text size="sm" color="secondary">{base ? 'Réglée par toi. Sans plan, c\'est à elle que l\'appli compare.' : 'Calculée toute seule. Règle-la si l\'appli te connaît mal : ce que tu cours d\'habitude, sans te fatiguer.'}</Text>
      </VStack>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Button label="Moins" isIconOnly icon={<Icon icon={Minus} />} variant="secondary" onClick={() => set({ base_km: Math.max(5, (base || mainBase(guard)) - 5) })} />
        <Text weight="bold" hasTabularNumbers>{`${base || mainBase(guard)} km`}</Text>
        <Button label="Plus" isIconOnly icon={<Icon icon={Plus} />} variant="secondary" onClick={() => set({ base_km: Math.min(150, (base || mainBase(guard)) + 5) })} />
        {base && <Button label="Automatique" size="sm" variant="ghost" onClick={() => set({ base_km: null })} />}
      </HStack>
    </VStack>
  );
}

function GuardDialog({ guard, log, today, settings, onSettings, onClose }) {
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Garde-fou blessure" subtitle={`Comparé à ${SOURCE_LABEL[guard.target.source] || 'ta semaine normale'}`} />
      <VStack gap={5} padding={4}>
        <GuardView guard={guard} log={log} today={today} height={280} />
        {onSettings && <GuardSettings guard={guard} settings={settings} today={today} onSettings={onSettings} />}
        <GuardList guard={guard} />
        <Text size="sm" color="secondary">C'est un repère pour t'aider à doser, pas une probabilité : aucune formule ne sait prédire une blessure. Suivre ton plan garde le corps au vert ; le dépasser le fait monter. Une douleur compte plus que tous les chiffres.</Text>
      </VStack>
    </Dialog>
  );
}

export function GuardTile({ guard, log, today, settings, onSettings }) {
  const [open, setOpen] = useState(false);
  if (!guard.checks.length) {
    return (
      <Tile icon={ShieldCheck} title="Garde-fou blessure" note="Pas encore assez de séances">
        <HStack gap={4} vAlign="center">
          <RiskBody score={0} height={150} />
          <Text color="secondary" style={{ flex: 1 }}>Note tes séances quelques semaines : le corps se remplira avec ta charge, du vert au rouge, pour te prévenir avant la blessure.</Text>
        </HStack>
      </Tile>
    );
  }
  return (
    <>
      <Tile icon={guard.level === 'ok' ? ShieldCheck : ShieldAlert} title="Garde-fou blessure" color={LV[guard.level]} value={`${guard.score}/100`} note={{ ok: 'Au vert', orange: 'À surveiller', rouge: 'Lève le pied' }[guard.level]} aside={<Pill color={LV[guard.level]}>{{ ok: 'Au vert', orange: 'À surveiller', rouge: 'Lève le pied' }[guard.level]}</Pill>}>
        <VStack gap={3}>
          <GuardView guard={guard} log={log} today={today} />
          <div><Button label="Comprendre et régler" size="sm" variant="secondary" onClick={() => setOpen(true)} /></div>
        </VStack>
      </Tile>
      {open && <GuardDialog guard={guard} log={log} today={today} settings={settings} onSettings={onSettings} onClose={() => setOpen(false)} />}
    </>
  );
}

// Pastille d'état : un point de couleur, deux mots, et le détail au toucher.
export function StatusPill({ color, label, hint, icon, onClick }) {
  return (
    <button type="button" onClick={onClick} className="ms-pop" aria-label={`${label}. ${hint}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-2)', minHeight: 44, padding: '0 var(--spacing-3)', borderRadius: 'var(--radius-full)', border: 0, background: `color-mix(in srgb, ${color} 18%, transparent)`, color: 'var(--color-text-primary)', font: 'inherit', cursor: 'pointer' }}>
      <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 'var(--radius-full)', background: color }} />
      <Text size="sm" weight="semibold">{label}</Text>
      <Icon icon={icon} size="sm" color="secondary" />
    </button>
  );
}

export function GuardBanner({ guard, log, today, settings, onSettings }) {
  const [open, setOpen] = useState(false);
  if (!guard.alerts.length) return null;
  const a = guard.alerts.find((x) => x.level === 'rouge') || guard.alerts[0];
  const red = guard.level === 'rouge';
  return (
    <>
      <StatusPill color={red ? '#ff5d6e' : '#f2a93b'} icon={ChevronRight} label={`Garde-fou ${guard.score}/100`} hint={`${a.title} : voir le détail`} onClick={() => setOpen(true)} />
      {open && <GuardDialog guard={guard} log={log} today={today} settings={settings} onSettings={onSettings} onClose={() => setOpen(false)} />}
    </>
  );
}

// ---------- Douleurs dans le temps ----------

function Strip({ series }) {
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(28, minmax(0, 1fr))', gap: 2 }}>
      {series.map((v, i) => (
        <span key={i} style={{ height: 14, borderRadius: 3, background: v === 2 ? '#ff4d5e' : v === 1 ? '#ff9f43' : 'color-mix(in srgb, var(--color-text-primary) 14%, transparent)' }} />
      ))}
    </div>
  );
}

export function PainPlanDialog({ zone, label, onClose }) {
  const plan = PAIN_PLAN[zone];
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={`Plan de reprise · ${label}`} subtitle="Des repères simples, pas un diagnostic" />
      <VStack gap={4} padding={4}>
        {plan.steps.map((s, i) => (
          <HStack key={s.title} gap={3} vAlign="start">
            <span style={{ width: 28, height: 28, borderRadius: 28, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0, background: 'var(--color-accent)', color: '#fff' }}>{i + 1}</span>
            <VStack gap={0.5} style={{ flex: 1 }}>
              <Text weight="semibold">{s.title}</Text>
              <Text size="sm" color="secondary">{s.text}</Text>
            </VStack>
          </HStack>
        ))}
        <VStack gap={1} padding={3} style={{ borderRadius: 14, borderLeft: '4px solid #ff5d6e', background: 'color-mix(in srgb, #ff5d6e 12%, transparent)' }}>
          <Text weight="semibold">Consulte si</Text>
          <Text size="sm">{plan.consult}</Text>
        </VStack>
      </VStack>
    </Dialog>
  );
}

export function PainTrends({ log, today, compact = false, advice = null }) {
  const trends = useMemo(() => painTrends(log, today), [log, today]);
  const [plan, setPlan] = useState(null);
  if (!trends.length) {
    return compact ? null : (
      <Tile icon={Activity} title="Mes douleurs" note="Rien de signalé">
        <Text color="secondary">Rien de signalé ces dernières semaines. Quand une zone tire, signale-la avec le bouton + : tu verras ici si elle revient, s'améliore ou disparaît.</Text>
      </Tile>
    );
  }
  const color = { en_hausse: LV.rouge, stable: LV.orange, en_baisse: LV.ok, disparue: LV.ok };
  if (!compact) return <PainBodyTile trends={trends} today={today} color={color} advice={advice} />;
  const body = (
    <VStack gap={4}>
      {trends.map((p) => (
        <VStack key={p.zone} gap={2}>
          <HStack hAlign="between" vAlign="center">
            <Text weight="semibold">{p.label}</Text>
            <Pill color={color[p.trend]}>{TREND_LABEL[p.trend]}</Pill>
          </HStack>
          {p.muscles.length > 0 && <Text size="sm">{p.muscles.join(', ')}</Text>}
          <Strip series={p.series} />
          <Text size="sm" color="secondary">{`${p.days28} jour${p.days28 > 1 ? 's' : ''} sur 28 · dernière fois ${p.last === today ? 'aujourd\'hui' : formatShort(p.last)}`}</Text>
          {p.trend !== 'disparue' && <div><Button label="Voir le plan de reprise" size="sm" variant="secondary" onClick={() => setPlan(p)} /></div>}
        </VStack>
      ))}
      <Text type="supporting" color="secondary">Orange : gêne · rouge : douleur forte · une case par jour.</Text>
    </VStack>
  );
  return (
    <>
      {compact ? body : <Tile icon={Activity} title="Mes douleurs" aside="28 derniers jours">{body}</Tile>}
      {plan && <PainPlanDialog zone={plan.zone} label={plan.label} onClose={() => setPlan(null)} />}
    </>
  );
}

// Le bonhomme des douleurs : chaque zone colorée selon sa tendance, plus grosse si elle revient souvent.
function PainBodyTile({ trends, today, color, advice }) {
  const [sel, setSel] = useState(trends.find((p) => p.trend === 'en_hausse')?.zone || trends[0].zone);
  const [plan, setPlan] = useState(null);
  const p = trends.find((x) => x.zone === sel) || trends[0];
  return (
    <>
      <Tile icon={Activity} title="Mes douleurs" aside="en direct · 28 jours" note={trends.map((x) => x.label).join(', ')}>
        <VStack gap={4}>
          {advice}
          <HStack gap={3} vAlign="center">
            <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} height={250} style={{ flexShrink: 0, overflow: 'visible', color: 'var(--color-text-primary)' }} role="group" aria-label="Carte de mes douleurs">
              <g opacity=".14"><BodyShape /></g>
              {Object.entries(BODY_POINTS).flatMap(([zone, pts]) => {
                const t = trends.find((x) => x.zone === zone);
                return pts.map(([x, y], i) => (t ? (
                  <g key={zone + i} role="button" tabIndex={0} aria-label={`${t.label} : ${TREND_LABEL[t.trend]}`} style={{ cursor: 'pointer' }}
                    onClick={() => setSel(zone)} onKeyDown={(e) => { if (e.key === 'Enter') setSel(zone); }}>
                    <circle cx={x} cy={y} r="22" fill="transparent" />
                    <Spot x={x} y={y} r={Math.min(15, 7 + t.days28 * 0.8)} color={color[t.trend]} pulse={t.trend === 'en_hausse' || t.last === today} />
                    {sel === zone && <circle cx={x} cy={y} r={Math.min(15, 7 + t.days28 * 0.8) + 6} fill="none" stroke="currentColor" strokeWidth="2" />}
                  </g>
                ) : <circle key={zone + i} cx={x} cy={y} r="4" fill="currentColor" opacity=".18" />));
              })}
            </svg>
            <VStack gap={2} style={{ flex: 1, minWidth: 0 }}>
              {trends.map((t) => (
                <button key={t.zone} type="button" onClick={() => setSel(t.zone)}
                  style={{ all: 'unset', cursor: 'pointer', padding: '8px 10px', borderRadius: 12, background: sel === t.zone ? 'var(--color-background-muted)' : 'transparent' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 9, background: color[t.trend], flexShrink: 0 }} />
                    <span style={{ fontWeight: 700, flex: 1 }}>{t.label}</span>
                  </span>
                  <span style={{ display: 'block', fontSize: 12, opacity: 0.7, marginLeft: 17 }}>{TREND_LABEL[t.trend]}</span>
                </button>
              ))}
            </VStack>
          </HStack>
          <VStack gap={2} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
            <HStack hAlign="between" vAlign="center">
              <Text weight="semibold">{p.label}</Text>
              <Pill color={color[p.trend]}>{TREND_LABEL[p.trend]}</Pill>
            </HStack>
            {p.muscles.length > 0 && <Text size="sm">{p.muscles.join(', ')}</Text>}
            <Strip series={p.series} />
            <Text size="sm" color="secondary">{`${p.days28} jour${p.days28 > 1 ? 's' : ''} sur 28 · dernière fois ${p.last === today ? 'aujourd\'hui' : formatShort(p.last)}`}</Text>
            {p.trend !== 'disparue' && <div><Button label="Voir le plan de reprise" size="sm" variant="secondary" onClick={() => setPlan(p)} /></div>}
          </VStack>
        </VStack>
      </Tile>
      {plan && <PainPlanDialog zone={plan.zone} label={plan.label} onClose={() => setPlan(null)} />}
    </>
  );
}

// ---------- Pause et reprise ----------

export function PauseDialog({ program, today, onPause, onResume, onClose }) {
  const paused = Boolean(program?.pause);
  const [reason, setReason] = useState(program?.pause?.reason || 'blessure');
  const [date, setDate] = useState(today);
  const from = program?.pause?.from;
  const days = paused ? Math.max(0, diffDays(from, date)) : 0;
  const steps = paused ? repriseSteps(days, program.pause.reason) : [];
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={paused ? 'Reprendre mon programme' : 'Mettre mon programme en pause'}
        subtitle={paused ? `En pause depuis le ${formatDay(from)} · ${PAUSE_REASONS[program.pause.reason]?.label}` : 'Les séances sont mises de côté, rien n\'est perdu'} />
      <VStack gap={4} padding={4}>
        {!paused && (
          <>
            <Chips label="Pourquoi ?" value={reason} onChange={(v) => v && setReason(v)}
              options={Object.entries(PAUSE_REASONS).map(([value, r]) => ({ value, label: r.label }))} />
            <Text color="secondary">{PAUSE_REASONS[reason].text}</Text>
            <DateInput label="À partir du" value={date} onChange={(v) => v && setDate(v)} weekStartsOn="mon" />
            <Text type="supporting" color="secondary">À ton retour, l'appli calcule une reprise progressive selon la durée de la pause : volume réduit, intensité réintroduite petit à petit.</Text>
            <HStack hAlign="end" gap={2}>
              <Button label="Annuler" variant="ghost" onClick={onClose} />
              <Button label="Mettre en pause" variant="primary" icon={<Icon icon={PauseCircle} />} onClick={() => { onPause(date, reason); onClose(); }} />
            </HStack>
          </>
        )}
        {paused && (
          <>
            <DateInput label="Je reprends le" value={date} onChange={(v) => v && setDate(v)} weekStartsOn="mon" />
            <VStack gap={2} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
              <Text weight="semibold">{days < 1 ? 'Reprise le jour même' : `${days} jour${days > 1 ? 's' : ''} de pause`}</Text>
              {steps.length ? (
                <>
                  <Text size="sm" color="secondary">{`Reprise sur ${steps.length} semaine${steps.length > 1 ? 's' : ''} :`}</Text>
                  <HStack gap={2} wrap="wrap">
                    {steps.map((f, i) => <Pill key={i} color={i === 0 ? LV.orange : LV.ok}>{`S${i + 1} · ${Math.round(f * 100)} %${i === 0 ? ' · sans intensité' : ''}`}</Pill>)}
                  </HStack>
                </>
              ) : <Text size="sm" color="secondary">Pause courte : tu reprends ton programme tel quel.</Text>}
            </VStack>
            <HStack hAlign="end" gap={2}>
              <Button label="Plus tard" variant="ghost" onClick={onClose} />
              <Button label="Reprendre" variant="primary" icon={<Icon icon={PlayCircle} />} onClick={() => { onResume(date); onClose(); }} />
            </HStack>
          </>
        )}
      </VStack>
    </Dialog>
  );
}

export function PauseBanner({ program, onOpen }) {
  if (!program?.pause && !program?.reprise) return null;
  const paused = Boolean(program.pause);
  return (
    <button type="button" onClick={onOpen} className="ms-pop"
      style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 18, color: '#fff', background: paused ? 'linear-gradient(135deg, #5d6680, #2b3043)' : 'linear-gradient(135deg, #2fbf71, #157a48)' }}>
      <Icon icon={paused ? PauseCircle : PlayCircle} color="inherit" />
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontWeight: 800 }}>{paused ? `Programme en pause · ${PAUSE_REASONS[program.pause.reason]?.label || ''}` : 'Reprise progressive en cours'}</span>
        <span style={{ display: 'block', fontSize: 13, opacity: 0.9 }}>{paused ? `Depuis le ${formatDay(program.pause.from).replace(/\.$/, '')}. Prends soin de toi.` : `Jusqu'au ${formatDay(program.reprise.until)} : volume réduit, intensité qui revient doucement.`}</span>
      </span>
      {paused && <span style={{ fontWeight: 800 }}>Reprendre</span>}
    </button>
  );
}

// ---------- Fin de cycle ----------

export function CycleEndCard({ program, sessions, goals, profile, today, onChain, onDismiss, partial = false }) {
  const rev = useMemo(() => cycleReview(program, sessions, today), [program, sessions, today]);
  const next = useMemo(() => nextCycle(program, goals, today), [program, goals, today]);
  if (!rev) return null;
  const stats = [
    ['Séances faites', `${rev.done}/${rev.planned}`],
    ['Kilomètres', `${rev.km} km`],
    ['Heures', `${String(rev.hours).replace('.', ',')} h`],
    rev.longest && ['Plus longue', `${String(rev.longest.km).replace('.', ',')} km`],
    rev.bestWeek && ['Meilleure semaine', `${String(rev.bestWeek.km).replace('.', ',')} km`],
    rev.race && ['Course', rev.race.duration_min ? formatTime(rev.race.duration_min * 60) : 'faite'],
  ].filter(Boolean);
  // Les allures du profil servent (« Mon niveau » les met à jour d'après tes sorties).
  const chain = () => onChain(buildAutoProgram(profile, next.target, next.start));
  return (
    <Card padding={5} style={{ background: 'radial-gradient(130% 100% at 100% 0%, #ffd27a 0%, #f2a93b 40%, #8a4b0c 100%)', color: '#fff' }}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center"><Icon icon={Flag} color="inherit" /><Text weight="semibold" size="lg" color="inherit">{`${partial ? 'Bilan en cours' : 'Cycle terminé'} · ${rev.name}`}</Text></HStack>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {stats.map(([k, v]) => (
            <div key={k} style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(255,255,255,.18)' }}>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{k}</div>
              <div style={{ fontSize: 18, fontWeight: 800, whiteSpace: 'nowrap' }}>{v}</div>
            </div>
          ))}
        </div>
        {rev.adherence != null && <Text color="inherit">{rev.adherence >= 0.8 ? 'Assiduité remarquable : tu as tenu ton plan.' : rev.adherence >= 0.6 ? 'Belle régularité malgré la vraie vie.' : 'Un cycle compliqué : le prochain s\'adaptera à ton rythme réel.'}</Text>}
        {!partial && <VStack gap={1} padding={3} style={{ borderRadius: 14, background: 'rgba(0,0,0,.18)' }}>
          <Text weight="semibold" color="inherit">{`${partial ? 'Après ce cycle' : 'La suite'} : ${next.goal ? `${next.goal.name} · ${formatDay(next.goal.date)}` : `cycle ${TARGETS[next.target.type].label.toLowerCase()}`}`}</Text>
          <Text size="sm" color="inherit" style={{ opacity: 0.9 }}>{next.afterRace ? `Une semaine de récup d'abord, nouveau programme à partir du ${formatDay(next.start)}.` : `Programme ${TARGETS[next.target.type].label.toLowerCase()} à partir du ${formatDay(next.start)}, à ton niveau actuel.`}</Text>
        </VStack>}
        <HStack gap={2} wrap="wrap">
          {profile && !partial && <button type="button" onClick={chain} style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: 0, background: '#fff', color: '#8a4b0c', font: 'inherit', fontWeight: 800, cursor: 'pointer' }}>Enchaîner</button>}
          <button type="button" onClick={onDismiss} style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: 0, background: 'rgba(255,255,255,.2)', color: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>{partial ? 'Fermer' : 'Plus tard'}</button>
        </HStack>
      </VStack>
    </Card>
  );
}

// Le cycle en un coup d'œil : la route des semaines, colorée par phase, avec toi dessus.
const PHASE_COLOR = { base: '#3a8dff', developpement: '#9b5cff', affutage: '#f2a93b', course: '#ff5d6e', recup: '#2fbf71' };
export function CycleTrack({ program, today, onPause, onReview }) {
  const end = programEnd(program);
  if (!end) return null;
  const weeks = Math.max(1, Math.ceil((diffDays(program.start, end) + 1) / 7));
  const progress = Math.min(1, Math.max(0, diffDays(program.start, today) / Math.max(1, diffDays(program.start, end))));
  const wk = Math.max(1, Math.min(weeks, Math.floor(diffDays(program.start, today) / 7) + 1));
  const phase = program.phases?.[wk - 1];
  const left = diffDays(today, end);
  const paused = Boolean(program.pause);
  const [open, setOpen] = useState(false);
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-2)', width: '100%' }}>
          <VStack gap={0}>
            <Text weight="semibold" size="lg">{progress >= 1 ? 'Cycle terminé' : `Semaine ${wk} / ${weeks}`}</Text>
            <Text size="sm" color="secondary">{paused ? 'En pause' : left > 0 ? `${program.name} · fin dans ${left} j` : program.name}</Text>
          </VStack>
          {phase && <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: `color-mix(in srgb, ${PHASE_COLOR[phase]} 20%, transparent)`, color: PHASE_COLOR[phase], marginInlineStart: 'auto' }}>{PHASES[phase]}</span>}
          <Icon icon={ChevronDown} size="sm" color="secondary" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>
        <div style={{ position: 'relative', padding: '8px 0 4px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`, gap: 3 }}>
            {Array.from({ length: weeks }, (_, i) => {
              const ph = program.phases?.[i];
              return <span key={i} title={PHASES[ph] || ''} style={{ height: 10, borderRadius: 6, background: PHASE_COLOR[ph] || 'var(--color-accent)', opacity: i < wk - 1 ? 1 : i === wk - 1 ? 0.85 : 0.3 }} />;
            })}
          </div>
          <span aria-hidden="true" style={{ position: 'absolute', top: 3, left: `calc(${progress * 100}% - 8px)`, width: 16, height: 16, borderRadius: 16, background: '#fff', boxShadow: `0 0 0 4px ${paused ? '#5d6680' : 'var(--color-accent)'}, 0 2px 8px rgba(0,0,0,.4)`, transition: 'left .6s' }} />
        </div>
        {open && (
        <HStack gap={2} className="ms-rise">
          {[
            [paused ? PlayCircle : PauseCircle, paused ? 'Reprendre' : 'Pause', onPause, paused ? '#2fbf71' : '#8a93a8'],
            [Flag, 'Mon bilan', onReview, '#f2a93b'],
          ].map(([ic, t, fn, c]) => (
            <button key={t} type="button" onClick={fn} data-ms-press=""
              style={{ all: 'unset', cursor: 'pointer', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 40, borderRadius: 999, fontWeight: 700, fontSize: 14, background: `color-mix(in srgb, ${c} 16%, transparent)`, color: c }}>
              <Icon icon={ic} size="sm" color="inherit" />{t}
            </button>
          ))}
        </HStack>
        )}
      </VStack>
    </Card>
  );
}

export function CycleReviewDialog({ program, sessions, goals, profile, today, onChain, onClose }) {
  const over = isCycleOver(program, today);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Mon bilan" subtitle={over ? 'Ton cycle est fini : on enchaîne ?' : 'Le cycle en cours, chiffres à jour'} />
      <VStack padding={4}>
        <CycleEndCard program={program} sessions={sessions} goals={goals} profile={profile} today={today} partial={!over}
          onChain={(p) => { onChain(p); onClose(); }} onDismiss={onClose} />
      </VStack>
    </Dialog>
  );
}

// ---------- Ravitos ----------

const euro = (v) => `${v.toFixed(2).replace('.', ',')} €`;
const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);

function GammeCard({ active, onClick, title, price, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 8px 12px', borderRadius: 20,
        background: active ? 'color-mix(in srgb, var(--color-accent) 16%, var(--color-background-muted))' : 'var(--color-background-muted)',
        boxShadow: active ? 'inset 0 0 0 2px var(--color-accent)' : 'none', transition: 'background .2s, box-shadow .2s' }}>
      <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 66 }}>{children}</span>
      <span style={{ fontWeight: 800 }}>{title}</span>
      <span style={{ fontSize: 12, opacity: 0.75 }}>{price}</span>
    </button>
  );
}

function Stat({ value, unit, label, color }) {
  return (
    <div style={{ flex: 1, padding: '10px 8px', borderRadius: 16, textAlign: 'center', background: `color-mix(in srgb, ${color} 14%, transparent)` }}>
      <div style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1.1 }}>{value}<span style={{ fontSize: 12, marginLeft: 2 }}>{unit}</span></div>
      <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2 }}>{label}</div>
    </div>
  );
}

// Frise de la course : chaque prise à sa place, des gouttes pour boire.
function FuelTimeline({ p }) {
  const m = p.minutes || 1;
  const pos = (x) => `clamp(40px, ${(x / m) * 100}%, calc(100% - 40px))`;
  const drops = p.needsWater ? Array.from({ length: Math.floor(m / 20) }, (_, i) => (i + 1) * 20).filter((x) => x < m - 5) : [];
  const gelIndex = {};
  return (
    <div style={{ overflowX: 'auto', margin: '0 -4px', padding: '0 4px' }}>
      <div style={{ position: 'relative', height: 150, minWidth: p.schedule.length > 4 ? p.schedule.length * 62 : 0 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 88, height: 6, borderRadius: 6, background: 'linear-gradient(90deg, var(--color-accent), #9b5cff)' }} />
        <span style={{ position: 'absolute', left: 0, top: 132, fontSize: 11, fontWeight: 700, opacity: 0.7 }}>Départ</span>
        <span style={{ position: 'absolute', right: 0, top: 132, fontSize: 11, fontWeight: 700, opacity: 0.7 }}>{`Arrivée · ${fmtMin(m)}`}</span>
        {drops.map((x) => (
          <svg key={`d${x}`} viewBox="0 0 40 40" width="14" height="14" style={{ position: 'absolute', left: pos(x), top: 84, transform: 'translateX(-50%)' }} aria-hidden="true">
            <path d="M20 3 Q33 19 33 26 A13 13 0 0 1 7 26 Q7 19 20 3 Z" fill="#5fb8ff" stroke="#fff" strokeWidth="3" />
          </svg>
        ))}
        {p.schedule.map((sc, i) => {
          const v = (gelIndex[sc.food.art] = (gelIndex[sc.food.art] ?? -1) + 1);
          return (
            <div key={i} className="ms-pop" style={{ position: 'absolute', left: pos(sc.min), top: 0, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', animationDelay: `${i * 70}ms` }}>
              <div style={{ height: 62, display: 'flex', alignItems: 'flex-end' }}><FoodArt art={sc.food.art} h={50} variant={v} /></div>
              <span style={{ width: 2, height: 22, background: 'var(--color-border)' }} />
              <span style={{ marginTop: 16, whiteSpace: 'nowrap', fontSize: 12, fontWeight: 800, fontVariantNumeric: 'tabular-nums', padding: '2px 6px', borderRadius: 8, background: 'var(--color-background-muted)' }}>{fmtMin(sc.min)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Recette maison illustrée (gel ou boisson).
export function FuelRecipe({ r }) {
  return (
    <VStack gap={3} padding={3} style={{ borderRadius: 18, background: 'color-mix(in srgb, #f4b63f 12%, transparent)' }}>
      <Text weight="semibold">{r.name}</Text>
      <HStack gap={1} vAlign="center" wrap="wrap">
        {r.ingredients.map(([k, lbl], i) => (
          <HStack key={k} gap={1} vAlign="center">
            {i > 0 && <span style={{ fontWeight: 900, opacity: 0.5 }}>+</span>}
            <VStack gap={0.5} hAlign="center" style={{ width: 62 }}>
              <Ingredient kind={k} />
              <span style={{ fontSize: 10.5, textAlign: 'center', lineHeight: 1.15, opacity: 0.85 }}>{lbl}</span>
            </VStack>
          </HStack>
        ))}
        <span style={{ fontWeight: 900, opacity: 0.5 }}>=</span>
        <FoodArt art={r.art} h={50} />
      </HStack>
      <Text size="sm" color="secondary">{r.how}</Text>
    </VStack>
  );
}

// onList(plan) : propose d'ajouter les ravitos à la liste de courses.
export function FuelDialog({ title, minutes, intensity = 'facile', temp = null, onClose, onList = null }) {
  const [gamme, setGamme] = useState('commerce');
  const p = fuelPlan({ minutes, intensity, temp, gamme });
  const other = fuelPlan({ minutes, intensity, temp, gamme: gamme === 'commerce' ? 'maison' : 'commerce' });
  const costs = { commerce: gamme === 'commerce' ? p.cost : other.cost, maison: gamme === 'maison' ? p.cost : other.cost };
  const drinkArt = gamme === 'maison' ? 'bottle_maison' : 'bottle';
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(32rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={`Ravitos · ${title}`} subtitle={`${fmtMin(p.minutes)} prévues${temp != null ? ` · ${Math.round(temp)} °C` : ''}`} />
      <VStack gap={5} padding={4}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <GammeCard active={gamme === 'commerce'} onClick={() => setGamme('commerce')} title="Gels du commerce" price={p.needed || other.needed ? `≈ ${euro(costs.commerce)}` : '≈ 2 € le gel'}>
            <span style={{ transform: 'rotate(-10deg)' }}><GelPack h={54} /></span>
            <span style={{ marginBottom: 6 }}><GelPack h={60} color="#3a8dff" accent="#9ad7ff" /></span>
            <span style={{ transform: 'rotate(10deg)' }}><Chew h={40} /></span>
          </GammeCard>
          <GammeCard active={gamme === 'maison'} onClick={() => setGamme('maison')} title="Fait maison" price={p.needed || other.needed ? `≈ ${euro(costs.maison)}` : '≈ 0,40 € la dose'}>
            <Flask h={60} />
            <Dates h={40} />
            <Banana h={40} />
          </GammeCard>
        </div>

        {p.needed ? (
          <HStack gap={2}>
            <Stat value={p.carbsPerHour} unit="g" label="glucides / h" color="#f2a93b" />
            <Stat value={p.needsWater ? p.fluidPerHour : '–'} unit={p.needsWater ? 'ml' : ''} label="à boire / h" color="#5fb8ff" />
            <Stat value={p.schedule.length} unit="" label={`prise${p.schedule.length > 1 ? 's' : ''} pendant`} color="#9b5cff" />
          </HStack>
        ) : (
          <HStack gap={3} vAlign="center" padding={3} style={{ borderRadius: 18, background: 'color-mix(in srgb, #2fbf71 14%, transparent)' }}>
            <Bottle h={50} level={0.6} />
            <VStack gap={0.5} style={{ flex: 1 }}>
              <Text weight="semibold">Rien à manger pendant</Text>
              <Text size="sm" color="secondary">{p.summary.replace(/^Effort court : pas besoin de manger pendant\. /, '')}</Text>
            </VStack>
          </HStack>
        )}

        {p.schedule.length > 0 && (
          <VStack gap={2}>
            <Text weight="semibold">Ta course, prise par prise</Text>
            <FuelTimeline p={p} />
          </VStack>
        )}

        {(p.list.length > 0 || p.bottles > 0) && (
          <VStack gap={2}>
            <Text weight="semibold">Dans ta poche</Text>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 8 }}>
              {p.list.filter((x) => !x.food.art.startsWith('bottle')).map((x) => (
                <div key={x.food.name} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '12px 6px 10px', borderRadius: 18, background: 'var(--color-background-muted)' }}>
                  <span style={{ position: 'absolute', top: 6, right: 8, fontWeight: 900, fontSize: 15 }}>{`×${x.count}`}</span>
                  <div style={{ height: 58, display: 'flex', alignItems: 'flex-end' }}><FoodArt art={x.food.art} h={54} /></div>
                  <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'center', lineHeight: 1.2 }}>{x.food.name}</span>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>{`${x.food.carbs} g chacun`}</span>
                </div>
              ))}
              {p.bottles > 0 && (
                <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '12px 6px 10px', borderRadius: 18, background: 'color-mix(in srgb, #5fb8ff 14%, transparent)' }}>
                  <span style={{ position: 'absolute', top: 6, right: 8, fontWeight: 900, fontSize: 15 }}>{`×${p.bottles}`}</span>
                  <div style={{ height: 58, display: 'flex', alignItems: 'flex-end' }}>{p.sodium ? <FoodArt art={drinkArt} h={58} /> : <Bottle h={58} />}</div>
                  <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'center', lineHeight: 1.2 }}>{p.sodium ? (gamme === 'maison' ? 'Boisson maison' : 'Boisson d\'effort') : 'Gourde d\'eau'}</span>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>500 ml</span>
                </div>
              )}
            </div>
            <HStack hAlign="between" vAlign="center">
              <Text size="sm" color="secondary">{p.drink}</Text>
            </HStack>
            {onList && fuelShopping(p).length > 0 && <HStack><Button label="Ajouter à ma liste de courses" onClick={() => { onList(p); onClose(); }} /></HStack>}
          </VStack>
        )}

        {gamme === 'commerce' && p.needed && (
          <VStack gap={2}>
            <Text size="sm" color="secondary">Exemples en magasin, tous font le job :</Text>
            <HStack gap={1.5} wrap="wrap">
              {BRAND_EXAMPLES.map((b) => <span key={b} style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: 'var(--color-background-muted)' }}>{b}</span>)}
            </HStack>
          </VStack>
        )}

        {gamme === 'maison' && (p.needed || p.sodium > 0) && RECIPES.filter((r) => r.id === 'gel_maison' ? p.needed : p.sodium > 0 && p.bottles > 0).map((r) => <FuelRecipe key={r.id} r={r} />)}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
          {[['Avant', p.before, '#9b5cff'], ['Après', p.after, '#2fbf71']].map(([k, list, c]) => (
            <VStack key={k} gap={1} padding={3} style={{ borderRadius: 16, borderTop: `3px solid ${c}`, background: 'var(--color-background-muted)' }}>
              <Text weight="semibold">{k}</Text>
              {list.map((b) => <Text key={b} size="sm" color="secondary">{b}</Text>)}
            </VStack>
          ))}
        </div>
        <Text type="supporting" color="secondary">Repères généraux pour sportifs en bonne santé. Diabète, troubles digestifs ou régime particulier : demande conseil à un professionnel.</Text>
      </VStack>
    </Dialog>
  );
}

// Bouton « Mes ravitos » pour une séance longue (s'ouvre sur le plan illustré).
export function FuelButton({ title, minutes, subtype, temp = null }) {
  const [open, setOpen] = useState(false);
  if (subtype === 'competition' || !needsFuel({ duration: minutes, subtype }, temp)) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 16, background: 'color-mix(in srgb, #ff7a45 14%, var(--color-background-muted))' }}>
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2 }}><GelPack h={40} /><Bottle h={40} /></span>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontWeight: 800 }}>Mes ravitos</span>
          <span style={{ display: 'block', fontSize: 12, opacity: 0.75 }}>Séance longue : quoi emporter et quand</span>
        </span>
      </button>
      {open && <FuelDialog title={title} minutes={Number(minutes) || 0} temp={temp}
        intensity={['seuil', 'fractionne', 'cotes', 'allure', 'vma'].includes(subtype) ? 'soutenu' : 'facile'} onClose={() => setOpen(false)} />}
    </>
  );
}

