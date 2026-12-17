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
import { Gauge, ShieldCheck, ShieldAlert, Activity, PauseCircle, PlayCircle, Flag, Sparkles, CupSoda, TrendingUp, TrendingDown } from 'lucide-react';
import { Tile } from './Tile.jsx';
import { Chips } from './Chips.jsx';
import { estimateLevel, refreshPaces, CONFIDENCE } from '../lib/level.js';
import { PAIN_PLAN, TREND_LABEL, painTrends } from '../lib/guard.js';
import { PAUSE_REASONS, repriseSteps, cycleReview, nextCycle } from '../lib/pause.js';
import { fuelPlan, RECIPES } from '../lib/fuel.js';
import { RACE_LABELS, formatTime, formatPace, buildProfile } from '../lib/profile.js';
import { buildAutoProgram, TARGETS } from '../lib/program.js';
import { formatDay, formatShort, diffDays } from '../lib/dates.js';

const kmh = (v) => `${String(v).replace('.', ',')} km/h`;
const LV = { ok: '#2fbf71', orange: '#f2a93b', rouge: '#ff5d6e' };
const Pill = ({ color, children }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: `${color}22`, color }}>{children}</span>
);

// ---------- Niveau estimé ----------

export function LevelTile({ sessions, profile, saveProfile, program, saveProgram, today }) {
  const est = useMemo(() => estimateLevel(sessions, today, profile), [sessions, today, profile]);
  const [done, setDone] = useState(false);
  if (!est) {
    return (
      <Tile icon={Gauge} title="Mon niveau">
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
    <Tile icon={Gauge} title="Mon niveau" aside="d'après tes sorties">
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

export function GuardTile({ guard }) {
  if (!guard.checks.length) {
    return (
      <Tile icon={ShieldCheck} title="Garde-fou blessure">
        <Text color="secondary">Note tes séances quelques semaines : l'appli surveille ton volume, ta charge, tes enchaînements et tes douleurs pour te prévenir avant la blessure.</Text>
      </Tile>
    );
  }
  const label = { ok: 'Tout est au vert', orange: 'À surveiller', rouge: 'Risque élevé' }[guard.level];
  return (
    <Tile icon={guard.level === 'ok' ? ShieldCheck : ShieldAlert} title="Garde-fou blessure" aside={<Pill color={LV[guard.level]}>{label}</Pill>}>
      <GuardList guard={guard} />
    </Tile>
  );
}

export function GuardBanner({ guard }) {
  const [open, setOpen] = useState(false);
  if (!guard.alerts.length) return null;
  const a = guard.alerts.find((x) => x.level === 'rouge') || guard.alerts[0];
  const red = guard.level === 'rouge';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="ms-pop"
        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 18, color: red ? '#fff' : '#1b1400', background: red ? 'linear-gradient(135deg, #ff5d6e, #c2304a)' : 'linear-gradient(135deg, #ffd27a, #f2a93b)' }}>
        <Icon icon={ShieldAlert} color="inherit" />
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontWeight: 800 }}>{`Garde-fou : ${a.title.toLowerCase()}`}</span>
          <span style={{ display: 'block', fontSize: 13, opacity: 0.9 }}>{red ? 'Tes séances dures sont allégées aujourd\'hui.' : 'Touche pour voir le détail.'}</span>
        </span>
        <span style={{ fontWeight: 800 }}>Voir</span>
      </button>
      {open && (
        <Dialog isOpen onOpenChange={(o) => !o && setOpen(false)} purpose="info" width="min(30rem, 100vw)" maxHeight="92dvh">
          <DialogHeader onOpenChange={(o) => !o && setOpen(false)} title="Garde-fou blessure" subtitle="Ce que l'appli surveille pour toi" />
          <VStack gap={4} padding={4}><GuardList guard={guard} /></VStack>
        </Dialog>
      )}
    </>
  );
}

// ---------- Douleurs dans le temps ----------

function Strip({ series }) {
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(28, minmax(0, 1fr))', gap: 2 }}>
      {series.map((v, i) => (
        <span key={i} style={{ height: 14, borderRadius: 3, background: v === 2 ? '#ff4d5e' : v === 1 ? '#ff9f43' : 'var(--color-background-muted)' }} />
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

export function PainTrends({ log, today, compact = false }) {
  const trends = useMemo(() => painTrends(log, today), [log, today]);
  const [plan, setPlan] = useState(null);
  if (!trends.length) {
    return compact ? null : (
      <Tile icon={Activity} title="Mes douleurs">
        <Text color="secondary">Rien de signalé ces dernières semaines. Quand une zone tire, signale-la avec le bouton + : tu verras ici si elle revient, s'améliore ou disparaît.</Text>
      </Tile>
    );
  }
  const color = { en_hausse: LV.rouge, stable: LV.orange, en_baisse: LV.ok, disparue: LV.ok };
  const body = (
    <VStack gap={4}>
      {trends.map((p) => (
        <VStack key={p.zone} gap={2}>
          <HStack hAlign="between" vAlign="center">
            <Text weight="semibold">{p.label}</Text>
            <Pill color={color[p.trend]}>{TREND_LABEL[p.trend]}</Pill>
          </HStack>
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

export function CycleEndCard({ program, sessions, goals, profile, today, onChain, onDismiss }) {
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
        <HStack gap={2} vAlign="center"><Icon icon={Flag} color="inherit" /><Text weight="semibold" size="lg" color="inherit">{`Cycle terminé · ${rev.name}`}</Text></HStack>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {stats.map(([k, v]) => (
            <div key={k} style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(255,255,255,.18)' }}>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{k}</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{v}</div>
            </div>
          ))}
        </div>
        {rev.adherence != null && <Text color="inherit">{rev.adherence >= 0.8 ? 'Assiduité remarquable : tu as tenu ton plan.' : rev.adherence >= 0.6 ? 'Belle régularité malgré la vraie vie.' : 'Un cycle compliqué : le prochain s\'adaptera à ton rythme réel.'}</Text>}
        <VStack gap={1} padding={3} style={{ borderRadius: 14, background: 'rgba(0,0,0,.18)' }}>
          <Text weight="semibold" color="inherit">{`La suite : ${next.goal ? `${next.goal.name} · ${formatDay(next.goal.date)}` : `cycle ${TARGETS[next.target.type].label.toLowerCase()}`}`}</Text>
          <Text size="sm" color="inherit" style={{ opacity: 0.9 }}>{next.afterRace ? `Une semaine de récup d'abord, nouveau programme à partir du ${formatDay(next.start)}.` : `Programme ${TARGETS[next.target.type].label.toLowerCase()} à partir du ${formatDay(next.start)}, à ton niveau actuel.`}</Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          {profile && <button type="button" onClick={chain} style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: 0, background: '#fff', color: '#8a4b0c', font: 'inherit', fontWeight: 800, cursor: 'pointer' }}>Enchaîner</button>}
          <button type="button" onClick={onDismiss} style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: 0, background: 'rgba(255,255,255,.2)', color: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>Plus tard</button>
        </HStack>
      </VStack>
    </Card>
  );
}

// ---------- Ravitos ----------

export function FuelDialog({ title, minutes, intensity = 'facile', temp = null, onClose }) {
  const [gamme, setGamme] = useState('commerce');
  const p = fuelPlan({ minutes, intensity, temp, gamme });
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(32rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={`Ravitos · ${title}`} subtitle={`${fmt(p.minutes)} prévues${temp != null ? ` · ${Math.round(temp)} °C` : ''}`} />
      <VStack gap={4} padding={4}>
        <Text size="sm" color="secondary">{gamme === 'commerce' ? 'Gels et boissons d\'effort du commerce : pratiques, dosés, plus chers.' : 'Fait maison et produits du quotidien : aussi efficaces, pour quelques centimes.'}</Text>
        <SegmentedControl value={gamme} onChange={setGamme} layout="fill">
          <SegmentedControlItem value="commerce" label="Commerce" />
          <SegmentedControlItem value="maison" label="Maison" />
        </SegmentedControl>
        <VStack gap={1} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
          <HStack gap={2} vAlign="center"><Icon icon={Sparkles} color="accent" size="sm" /><Text weight="semibold">{p.summary}</Text></HStack>
          <Text size="sm" color="secondary">{p.drink}</Text>
          {p.sodium > 0 && <Text size="sm" color="secondary">{`Sel : environ ${p.sodium} mg de sodium par heure (gel salé, boisson d'effort ou une pincée de sel dans le bidon).`}</Text>}
        </VStack>

        {p.schedule.length > 0 && (
          <VStack gap={2}>
            <Text weight="semibold">Pendant</Text>
            {p.schedule.map((s, i) => (
              <HStack key={i} gap={3} vAlign="center">
                <span style={{ minWidth: 64, padding: '6px 0', textAlign: 'center', borderRadius: 10, fontWeight: 800, fontVariantNumeric: 'tabular-nums', background: 'color-mix(in srgb, var(--color-accent) 14%, transparent)', color: 'var(--color-accent)' }}>{fmt(s.min)}</span>
                <VStack gap={0} style={{ flex: 1 }}>
                  <Text weight="semibold">{s.food.name}</Text>
                  <Text size="sm" color="secondary">{`${s.food.carbs} g de glucides · ${s.food.note}`}</Text>
                </VStack>
              </HStack>
            ))}
          </VStack>
        )}

        {p.list.length > 0 && (
          <VStack gap={2} padding={3} style={{ borderRadius: 16, border: '1px solid var(--color-border)' }}>
            <HStack hAlign="between" vAlign="center"><Text weight="semibold">À emporter</Text><Text weight="semibold" hasTabularNumbers>{`≈ ${String(p.cost.toFixed(2)).replace('.', ',')} €`}</Text></HStack>
            {p.list.map((x) => <Text key={x.food.name} size="sm">{`${x.count} × ${x.food.unit} · ${x.food.name}`}</Text>)}
            {p.bottles > 0 && <Text size="sm">{`${p.bottles} bidon${p.bottles > 1 ? 's' : ''} de 500 ml (ou les ravitos de la course)`}</Text>}
          </VStack>
        )}

        {gamme === 'maison' && p.schedule.length > 0 && RECIPES.map((r) => (
          <VStack key={r.id} gap={1} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
            <HStack gap={2} vAlign="center"><Icon icon={CupSoda} size="sm" color="accent" /><Text weight="semibold">{r.name}</Text></HStack>
            {r.items.map((it) => <Text key={it} size="sm">{`• ${it}`}</Text>)}
            <Text size="sm" color="secondary">{r.how}</Text>
          </VStack>
        ))}

        <VStack gap={1}><Text weight="semibold">Avant</Text>{p.before.map((b) => <Text key={b} size="sm" color="secondary">{`• ${b}`}</Text>)}</VStack>
        <VStack gap={1}><Text weight="semibold">Après</Text>{p.after.map((b) => <Text key={b} size="sm" color="secondary">{`• ${b}`}</Text>)}</VStack>
        <Text type="supporting" color="secondary">Repères généraux pour sportifs en bonne santé. Diabète, troubles digestifs ou régime particulier : demande conseil à un professionnel.</Text>
      </VStack>
    </Dialog>
  );
}

// Durée prévue d'une course (minutes) d'après le niveau, sinon 6 min/km.
export function raceMinutes(goal, profile) {
  const km = Number(goal?.distance_km) || 10;
  const p = profile?.paces?.predictions;
  const ref = km <= 6 ? ['5k', 5] : km <= 12 ? ['10k', 10] : km <= 25 ? ['semi', 21.1] : ['marathon', 42.2];
  const perKm = p ? p[ref[0]] / ref[1] / 60 : 6; // min/km
  // 100 m de dénivelé positif ≈ 1 km de plus à courir.
  return Math.round(perKm * (km + (Number(goal?.elevation_m) || 0) / 100));
}
