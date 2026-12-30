// Mes athlètes : suivre quelqu'un qui partage ses séances, et faire son programme.
// Rien ici n'écrit dans les données du coach : tout part vers l'espace partagé.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Banner } from '@astryxdesign/core/Banner';
import { TextInput } from '@astryxdesign/core/TextInput';
import { MoreMenu } from '@astryxdesign/core/MoreMenu';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Activity, BarChart3, ChevronLeft, ChevronRight, ClipboardPaste, Flag, Gauge, HeartPulse, Plus, RefreshCw, ShieldCheck, Sparkles, Trash2, TrendingUp, UserRound, Wrench } from 'lucide-react';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { BarChart } from '../ui/BarChart.jsx';
import { GuardList } from '../ui/Coach.jsx';
import { Dot } from '../ui/Hybrid.jsx';
import { AgendaList } from '../ui/Planner.jsx';
import { WorkoutDialog } from '../ui/Workout.jsx';
import { SessionDetails } from '../ui/StepList.jsx';
import { PlanDialog } from '../ui/PlanDialog.jsx';
import { ActivityAnalysis } from '../ui/ActivityAnalysis.jsx';
import { ProposeDialog, BuilderDialog, PasteDialog } from './ProgramPage.jsx';
import { showToast } from '../ui/Toast.jsx';
import { joinAthlete, leaveAthlete, listAthletes, setAthleteProgram } from '../lib/coach.js';
import { weekDays } from '../lib/hybrid.js';
import { hrSettings } from '../lib/activity.js';
import { formRatio, loadByWeek } from '../lib/load.js';
import { estimateLevel } from '../lib/level.js';
import { injuryGuard, painTrends, TREND_LABEL } from '../lib/guard.js';
import { addWorkout, programStatus, removeWorkout, updateWorkout } from '../lib/program.js';
import { LEVELS, formatPace, formatTime } from '../lib/profile.js';
import { upcomingGoals } from '../lib/goals.js';
import { sortByDateDesc, sportLabel, subtypeLabel } from '../lib/sessions.js';
import { addDays, diffDays, formatDay, formatDuration, formatShort, startOfWeek, today as todayFn } from '../lib/dates.js';

const dec = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const ago = (iso) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  return min < 2 ? 'à l\'instant' : min < 60 ? `il y a ${min} min` : min < 48 * 60 ? `il y a ${Math.round(min / 60)} h` : `il y a ${Math.round(min / 1440)} jours`;
};
const paceOf = (s) => (s.sport === 'course' && Number(s.distance_km) > 0 && Number(s.duration_min) > 0 ? formatPace((s.duration_min * 60) / s.distance_km) : null);

function Rows({ rows }) {
  return (
    <VStack gap={2}>
      {rows.filter((r) => r[1]).map(([k, v]) => (
        <HStack key={k} hAlign="between" gap={3}><Text color="secondary">{k}</Text><Text weight="semibold" hasTabularNumbers style={{ textAlign: 'end' }}>{v}</Text></HStack>
      ))}
    </VStack>
  );
}

// ---------- Bilan ----------

function Overview({ a, t }) {
  const est = useMemo(() => estimateLevel(a.sessions, t, a.profile), [a, t]);
  const guard = useMemo(() => injuryGuard(a.sessions, t, { painLog: a.painLog, program: a.program, profile: a.profile, planning: a.planning, settings: a.guard }), [a, t]);
  const f = formRatio(a.sessions, t, guard.target);
  const pains = painTrends(a.painLog, t);
  const [sel, setSel] = useState(null);
  // Kilomètres de course par semaine : mêmes barres que la charge, avec des km.
  const weeks = loadByWeek(a.sessions, t).map((b) => {
    const km = Math.round(a.sessions.filter((s) => s.sport === 'course' && s.date >= b.key && s.date < addDays(b.key, 7)).reduce((x, s) => x + (Number(s.distance_km) || 0), 0));
    return { ...b, load: km, bySport: { course: km } };
  });
  const past = weeks.slice(0, -1).filter((w) => w.load > 0);
  const avg = past.length ? Math.round(past.reduce((x, w) => x + w.load, 0) / past.length) : 0;
  // VMA estimée mois par mois.
  const history = [-150, -120, -90, -60, -30, 0].map((d) => addDays(t, d)).map((d) => ({ d, e: estimateLevel(a.sessions.filter((s) => s.date <= d), d) })).filter((x) => x.e);
  const st = a.program ? programStatus(a.program, a.sessions, t) : null;
  const race = upcomingGoals(a.goals, t)[0];
  const picked = weeks.find((w) => w.key === sel);
  return (
    <TileGroup>
      <Tile icon={BarChart3} title="Kilomètres par semaine" value={`${weeks[weeks.length - 1].load} km`} note={`Moyenne : ${avg} km`}>
        <BarChart bars={weeks} selected={sel} onSelect={setSel} average={avg} label="Kilomètres de course par semaine" hasLegend={false} />
        {picked && <Text size="sm" color="secondary">{`${picked.title} : ${picked.load} km`}</Text>}
      </Tile>
      <Tile icon={TrendingUp} title="Progression" value={est ? `${dec(est.vma_kmh)} km/h` : null} note={!est ? 'Pas encore assez de sorties' : est.trendKmh == null ? 'VMA estimée' : `VMA · ${est.trendKmh > 0 ? '+' : ''}${dec(est.trendKmh)} en 2 mois`}>
        {est ? (
          <>
            <Text weight="semibold">VMA estimée au fil des mois</Text>
            <Rows rows={history.map((h) => [formatShort(h.d), `${dec(h.e.vma_kmh)} km/h`])} />
            <Text weight="semibold">Chronos possibles</Text>
            <Rows rows={[['5 km', '5k'], ['10 km', '10k'], ['Semi', 'semi'], ['Marathon', 'marathon']].map(([k, id]) => [k, est.predictions?.[id] ? formatTime(est.predictions[id]) : null])} />
          </>
        ) : <Text color="secondary">Il faut 2 ou 3 sorties avec la distance.</Text>}
      </Tile>
      <Tile icon={HeartPulse} title="Forme" value={f.ratio == null ? null : `${Math.round(f.ratio * 100)} %`} note={f.label}>
        <Text color="secondary">{f.ratio == null ? 'Il faut quelques semaines de séances pour voir la tendance.' : `Charge des 7 derniers jours comparée à ${guard.target.source === 'plan' ? 'son plan' : 'sa semaine normale'} (100 % = pile dedans).`}</Text>
      </Tile>
      <Tile icon={ShieldCheck} title="Garde-fou blessure" value={guard.checks.length ? `${guard.score}/100` : null} note={guard.checks.length ? { ok: 'Au vert', orange: 'À surveiller', rouge: 'À alléger' }[guard.level] : 'Pas encore assez de séances'}>
        {guard.checks.length ? <GuardList guard={guard} /> : <Text color="secondary">Il faut quelques semaines de séances.</Text>}
      </Tile>
      <Tile icon={Activity} title="Douleurs" note={pains.length ? pains.map((p) => p.label).join(', ') : 'Rien de signalé'}>
        {pains.length ? <Rows rows={pains.map((p) => [p.label, `${TREND_LABEL[p.trend]} · ${p.days28} j sur 28`])} /> : <Text color="secondary">Aucune douleur signalée ces dernières semaines.</Text>}
      </Tile>
      {st && (
        <Tile icon={Gauge} title="Assiduité" value={st.adherence == null ? null : `${Math.round(st.adherence * 100)} %`} note={`${st.doneCount} séances faites sur ${st.total}`}>
          <Rows rows={[['Faites', `${st.doneCount}`], ['Manquées', `${st.items.filter((w) => w.state === 'manquee').length}`], ['À venir', `${st.items.filter((w) => w.state === 'a_venir' || w.state === 'aujourdhui').length}`]]} />
        </Tile>
      )}
      {race && (
        <Tile icon={Flag} title={race.name} value={race.date === t ? 'Jour J' : `J-${diffDays(t, race.date)}`} note={formatDay(race.date)}>
          <Rows rows={[['Distance', race.distance_km && `${dec(race.distance_km)} km`], ['Dénivelé', race.elevation_m && `${race.elevation_m} m D+`], ['Note', race.note]]} />
        </Tile>
      )}
      {a.profile && (
        <Tile icon={UserRound} title="Profil" note={LEVELS[a.profile.level]?.label}>
          <Rows rows={[['Séances / semaine', a.profile.answers?.frequence], ['VMA du programme', a.profile.paces && `${dec(a.profile.paces.vma_kmh)} km/h`], ['Footing', a.profile.paces && `${formatPace(a.profile.paces.facile[0]).replace('/km', '')}–${formatPace(a.profile.paces.facile[1])}`]]} />
        </Tile>
      )}
    </TileGroup>
  );
}

// ---------- Programme ----------

function ProgramTab({ a, t, save }) {
  const [monday, setMonday] = useState(startOfWeek(t));
  const [dialog, setDialog] = useState(null); // 'propose' | 'build' | { date } (ajout)
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const days = useMemo(() => weekDays({ program: a.program, profile: a.profile, sessions: a.sessions, monday, today: t, planning: a.planning }), [a, monday, t]);
  const create = (p) => { setDialog(null); save(p, `Programme envoyé à ${a.name}`); };
  const [seen, setSeen] = useState(null);
  const openItem = (it) => (it.source === 'programme' && it.state !== 'faite' ? setOpen(it.workout) : it.session ? setSeen(it.session) : showToast({ text: it.source === 'fixe' ? 'Créneau fixe de son profil' : 'Séance prévue par ton athlète' }));
  return (
    <VStack gap={4}>
      {!a.program && <Text color="secondary">{a.profile ? 'Pas encore de programme. L\'appli peut en proposer un d\'après son profil, et tu modifies ensuite ce que tu veux.' : 'Il doit d\'abord remplir son questionnaire dans son appli.'}</Text>}
      {a.program && (
        <HStack hAlign="between" vAlign="center">
          <VStack gap={0}><Text weight="semibold" size="lg">{a.program.name}</Text><Text type="supporting" color="secondary">{a.isPending ? 'Envoyé : il le recevra en ouvrant son appli' : 'Reçu dans son appli'}</Text></VStack>
          <MoreMenu label="Actions sur le programme" alignment="end" items={[
            a.profile && { label: 'Nouveau programme proposé', icon: <Icon icon={Sparkles} />, onClick: () => setDialog('propose') },
            { label: 'Construire à la main', icon: <Icon icon={Wrench} />, onClick: () => setDialog('build') },
            { label: 'Coller un programme', icon: <Icon icon={ClipboardPaste} />, onClick: () => setDialog('paste') },
            { label: 'Supprimer le programme', icon: <Icon icon={Trash2} />, onClick: () => setConfirm(true) },
          ].filter(Boolean)} />
        </HStack>
      )}
      {!a.program && (
        <HStack gap={2} wrap="wrap">
          {a.profile && <Button label="Proposer un programme" variant="primary" icon={<Icon icon={Sparkles} />} onClick={() => setDialog('propose')} />}
          {a.profile && <Button label="Construire à la main" icon={<Icon icon={Wrench} />} onClick={() => setDialog('build')} />}
          <Button label="Coller un programme" icon={<Icon icon={ClipboardPaste} />} onClick={() => setDialog('paste')} />
        </HStack>
      )}
      <HStack hAlign="between" vAlign="center">
        <Button label="Semaine précédente" isIconOnly variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={() => setMonday(addDays(monday, -7))} />
        <Text weight="semibold">{`${formatShort(monday)} → ${formatShort(addDays(monday, 6))}`}</Text>
        <Button label="Semaine suivante" isIconOnly variant="ghost" icon={<Icon icon={ChevronRight} />} onClick={() => setMonday(addDays(monday, 7))} />
      </HStack>
      <AgendaList days={days} today={t} onOpenItem={openItem} onOpenEvent={() => {}}
        onOpenDay={a.program ? (date) => setDialog({ date }) : null}
        canMove={(it) => it.source === 'programme'}
        onMove={(it, date) => save(updateWorkout(a.program, it.workout.id, { date }), `${it.title} → ${formatDay(date)}`)} />
      {a.program && <Text size="sm" color="secondary">Touche une séance pour la modifier, fais-la glisser pour changer de jour, ou + pour en ajouter une.</Text>}

      {dialog === 'paste' && <PasteDialog onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(a.program)} />}
      {dialog === 'propose' && <ProposeDialog profile={a.profile} goals={a.goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(a.program)} />}
      {dialog === 'build' && <BuilderDialog profile={a.profile} goals={a.goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(a.program)} />}
      {dialog?.date && <PlanDialog plan={{ sport: 'course', date: dialog.date }} sports={['course']} athlete={a} onClose={() => setDialog(null)} onDelete={() => {}}
        onSave={(p) => save(addWorkout(a.program, { date: p.date, time: p.time, subtype: p.subtype, duration_min: p.duration, details: p.details, interval: p.interval }), `Séance ajoutée le ${formatDay(p.date)}`)} />}
      {open && <WorkoutDialog workout={open} program={a.program} isCoach onClose={() => setOpen(null)}
        onSave={(w) => save(updateWorkout(a.program, w.id, w), 'Séance modifiée')} onRemove={(w) => save(removeWorkout(a.program, w.id), 'Séance retirée')} />}
      {seen && <SessionView s={seen} a={a} onClose={() => setSeen(null)} />}
      <AlertDialog isOpen={confirm} onOpenChange={setConfirm} title="Supprimer son programme ?" description="Ses séances déjà faites sont conservées."
        actionLabel="Supprimer" cancelLabel="Annuler" onAction={() => { setConfirm(false); save(null, 'Programme supprimé'); }} />
    </VStack>
  );
}

// ---------- Séances ----------

function SessionView({ s, a, onClose }) {
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={s.sport === 'muscu' ? 'Renfo' : `${sportLabel(s)} · ${subtypeLabel(s)}`} subtitle={formatDay(s.date)} />
      <VStack gap={4} padding={4}>
        <Rows rows={[
          ['Durée', s.duration_min && formatDuration(s.duration_min)], ['Distance', s.distance_km && `${dec(s.distance_km)} km`], ['Allure', paceOf(s)],
          ['Cœur moyen', s.avg_hr && `${s.avg_hr} bpm`], ['Cœur max', s.max_hr && `${s.max_hr} bpm`], ['Dénivelé', s.elevation_m && `${s.elevation_m} m D+`], ['Effort ressenti', s.effort && `${s.effort}/10`],
        ]} />
        {s.note && <SessionDetails details={s.note} />}
        <ActivityAnalysis session={{ ...s, intervals_id: null }} hr={hrSettings({ hr: a.hr }, a.sessions)} />
      </VStack>
    </Dialog>
  );
}

function SessionsTab({ a }) {
  const [shown, setShown] = useState(12);
  const [open, setOpen] = useState(null);
  const list = sortByDateDesc(a.sessions);
  if (!list.length) return <EmptyState title="Aucune séance" description="Ses séances arriveront ici dès qu'il en aura noté ou synchronisé une." />;
  return (
    <VStack gap={3}>
      <List hasDividers edge="flush">
        {list.slice(0, shown).map((s) => (
          <ListItem key={s.id} itemKey={s.id} onClick={() => setOpen(s)} startContent={<Dot kind={s.sport} />}
            label={s.sport === 'muscu' ? 'Renfo' : `${sportLabel(s)} · ${subtypeLabel(s)}`}
            description={[formatDay(s.date), formatDuration(s.duration_min), s.distance_km && `${dec(s.distance_km)} km`].filter(Boolean).join(' · ')}
            endContent={<VStack gap={0} hAlign="end"><Text weight="semibold" hasTabularNumbers>{paceOf(s) || ''}</Text><Text type="supporting" color="secondary">{s.avg_hr ? `${s.avg_hr} bpm` : `effort ${s.effort}`}</Text></VStack>} />
        ))}
      </List>
      {list.length > shown && <HStack hAlign="center"><Button label={`Voir plus (${list.length - shown})`} variant="ghost" onClick={() => setShown(shown + 20)} /></HStack>}
      {open && <SessionView s={open} a={a} onClose={() => setOpen(null)} />}
    </VStack>
  );
}

// ---------- Page ----------

export function CoachPage({ onBack }) {
  const t = todayFn();
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [tab, setTab] = useState('bilan');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [leaving, setLeaving] = useState(false);

  const load = useCallback(async () => {
    try { const l = await listAthletes(); setList(l); setErr(null); return l; } catch (e) { setErr(e.message); setList((x) => x || []); return null; }
  }, []);
  useEffect(() => { load(); }, [load]);
  const a = list?.find((x) => x.id === sel) || null;

  const join = async () => {
    setBusy(true); setErr(null);
    try { const id = await joinAthlete(code); setCode(''); await load(); setSel(id); setTab('bilan'); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  // Le programme a pu bouger chez l'athlète depuis l'affichage : on vérifie avant d'écraser.
  const save = async (program, text) => {
    const shown = a.program;
    setBusy(true);
    try {
      const fresh = (await listAthletes()).find((x) => x.id === a.id);
      if (fresh && JSON.stringify(fresh.program) !== JSON.stringify(shown)) {
        await load();
        showToast({ text: `${a.name} vient de changer son programme : regarde la nouvelle version et recommence.`, ms: 6000 });
      } else {
        await setAthleteProgram(a.id, program);
        await load();
        showToast({ text });
      }
    } catch (e) { showToast({ text: e.message, ms: 6000 }); }
    setBusy(false);
  };

  if (a) {
    return (
      <VStack gap={4}>
        <HStack hAlign="between"><Button label="Mes athlètes" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={() => setSel(null)} />
          <Button label="Actualiser" isIconOnly variant="ghost" icon={<Icon icon={RefreshCw} />} tooltip="Actualiser" onClick={load} /></HStack>
        <VStack gap={0}>
          <Heading level={1}>{a.name}</Heading>
          <Text type="supporting" color="secondary">{`Données reçues ${ago(a.dataAt)}`}</Text>
        </VStack>
        <SegmentedControl value={tab} onChange={setTab} layout="fill">
          <SegmentedControlItem value="bilan" label="Bilan" />
          <SegmentedControlItem value="programme" label="Programme" />
          <SegmentedControlItem value="seances" label="Séances" />
        </SegmentedControl>
        {err && <Banner status="error" title={err} collapsible={false} />}
        {tab === 'bilan' && <Overview a={a} t={t} />}
        {tab === 'programme' && <ProgramTab a={a} t={t} save={busy ? () => {} : save} />}
        {tab === 'seances' && <SessionsTab a={a} />}
        {tab === 'bilan' && <HStack><Button label={`Ne plus suivre ${a.name}`} variant="ghost" onClick={() => setLeaving(true)} /></HStack>}
        <AlertDialog isOpen={leaving} onOpenChange={setLeaving} title={`Ne plus suivre ${a.name} ?`} description="Ses données en ligne sont effacées. Sur son téléphone, il garde tout."
          actionLabel="Ne plus suivre" cancelLabel="Annuler" onAction={async () => { setLeaving(false); try { await leaveAthlete(a.id); setSel(null); await load(); } catch (e) { setErr(e.message); } }} />
      </VStack>
    );
  }
  return (
    <VStack gap={4}>
      <HStack><Button label="Retour" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} /></HStack>
      <Heading level={1}>Mes athlètes</Heading>
      {err && <Banner status="error" title={err} collapsible={false} />}
      {!list && <Text color="secondary">Chargement…</Text>}
      {list?.length > 0 && (
        <TileGroup>
          {list.map((x) => {
            const n = x.sessions.filter((s) => s.date >= startOfWeek(t)).length;
            return <Tile key={x.id} icon={UserRound} title={x.name} note={`${n} séance${n > 1 ? 's' : ''} cette semaine · ${ago(x.dataAt)}`} onOpen={() => { setSel(x.id); setTab('bilan'); }} />;
          })}
        </TileGroup>
      )}
      <TileGroup key={list?.length ? 'suivis' : 'vide'} defaultOpen={list?.length ? null : 'Ajouter un athlète'}>
        <Tile icon={Plus} title="Ajouter un athlète" note="Avec le code de son appli">
          <Text color="secondary">Dans son appli GOAT Training : Moi → « Partager avec mon coach » → « Créer mon code ». Tape ici le code qu'il t'envoie.</Text>
          <TextInput label="Son code" value={code} onChange={setCode} placeholder="3F8A9-1C02B" />
          <HStack><Button label="Suivre" variant="primary" isLoading={busy} isDisabled={code.replace(/[^0-9a-z]/gi, '').length !== 10} onClick={join} /></HStack>
        </Tile>
      </TileGroup>
    </VStack>
  );
}
