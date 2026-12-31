// Progrès : forme en jauge, prochaine course, mur de l'année, simulateur, puis charge, objectifs et historique.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { CalendarDays, Gauge as GaugeIcon, Award, Sparkles, HeartPulse, ListChecks } from 'lucide-react';
import { Medal } from '../ui/Anim.jsx';
import { KineCard } from '../ui/Kine.jsx';
import { LevelTile, GuardTile, PainTrends, FuelDialog, raceMinutes } from '../ui/Coach.jsx';
import { injuryGuard } from '../lib/guard.js';
import { Bib } from '../ui/Bib.jsx';
import { Recap } from '../ui/Recap.jsx';
import { ShareCard } from '../ui/ShareCard.jsx';
import { earnedMedals, monthRecap, monthName } from '../lib/medals.js';
import { storyMois, storyRecord } from '../lib/stories.js';
import { addMonths, startOfMonth, formatShort } from '../lib/dates.js';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { Ring } from '../ui/Ring.jsx';
import { YearWall } from '../ui/YearWall.jsx';
import { Simulator } from '../ui/Simulator.jsx';
import { Dot } from '../ui/Hybrid.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { PlanningPage } from './PlanningPage.jsx';
import { GoalsPage } from './GoalsPage.jsx';
import { formRatio, sessionLoad } from '../lib/load.js';
import { headlineGoal, stepLine } from '../lib/goals.js';
import { SPORTS, sortByDateDesc, sportLabel, subtypeLabel } from '../lib/sessions.js';
import { today as todayFn, formatDay, formatDuration, diffDays } from '../lib/dates.js';
import { predictTime, formatTime } from '../lib/profile.js';

const PAGE = 8;
const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const ZONE_COLOR = { allegee: 'var(--color-data-categorical-blue)', equilibree: 'var(--color-data-categorical-green)', hausse: 'var(--color-data-categorical-orange)', inconnue: 'var(--color-text-secondary)' };
const ZONE_TEXT = {
  allegee: 'Tu en fais moins que prévu : parfait pour récupérer, ou c\'est le moment de relancer.',
  equilibree: 'Pile dans ce qui est prévu pour toi : tu peux enchaîner sereinement.',
  hausse: 'Au-dessus de ce qui est prévu pour toi : garde un jour facile pour éviter la blessure.',
  inconnue: 'Note quelques semaines de séances pour voir ta tendance.',
};

function History({ sessions, sports, onOpen }) {
  const [filter, setFilter] = useState('tous');
  const [shown, setShown] = useState(PAGE);
  const list = sortByDateDesc(sessions).filter((s) => filter === 'tous' || s.sport === filter);
  const kinds = Object.keys(SPORTS).filter((k) => sports.includes(k) || sessions.some((s) => s.sport === k));
  return (
    <VStack gap={3}>
      {kinds.length > 1 && (
        <SegmentedControl value={filter} onChange={(v) => { setFilter(v); setShown(PAGE); }} layout="fill" size="sm">
          <SegmentedControlItem value="tous" label="Tout" />
          {kinds.map((k) => <SegmentedControlItem key={k} value={k} label={SPORTS[k].label} />)}
        </SegmentedControl>
      )}
      {list.length === 0 ? <EmptyState title="Aucune séance" description="Note ta première séance avec le bouton + de l'accueil." /> : (
        <List hasDividers edge="flush">
          {list.slice(0, shown).map((s) => (
            <ListItem key={s.id} itemKey={s.id} onClick={() => onOpen(s)} startContent={<Dot kind={s.sport} />}
              label={s.sport === 'muscu' ? `Renfo${s.note ? ` · ${s.note}` : ''}` : s.sport === 'autre' ? `Autre sport${s.note ? ` · ${s.note}` : ''}` : `${sportLabel(s)} · ${subtypeLabel(s)}`}
              description={[formatDay(s.date), formatDuration(s.duration_min), s.distance_km && `${km(s.distance_km)} km`].filter(Boolean).join(' · ')}
              endContent={<VStack gap={0} hAlign="end"><Text weight="semibold" hasTabularNumbers>{sessionLoad(s)}</Text><Text size="3xs" color="secondary">{`effort ${s.effort}`}</Text></VStack>} />
          ))}
        </List>
      )}
      {list.length > shown && <HStack hAlign="center"><Button label={`Voir plus (${list.length - shown})`} variant="ghost" onClick={() => setShown(shown + PAGE)} /></HStack>}
    </VStack>
  );
}

export function ProgressPage({ sessions, goals, features, profile, sports, section: initialSection, program, gear, saveGear, wallImage, saveProfile, saveProgram, prefs = {}, setPrefs, planning }) {
  const t = todayFn();
  const tabs = ['resume', features.objectifs && 'objectifs', 'trophees', 'seances'].filter(Boolean);
  const [section, setSection] = useState(initialSection === 'charge' ? 'seances' : tabs.includes(initialSection) ? initialSection : tabs[0]);
  const [edit, setEdit] = useState(null);
  const { race, step } = features.objectifs ? headlineGoal(goals, t) : {};
  const vdot = profile?.paces?.vdot;
  const [bib, setBib] = useState(false);
  const [fuel, setFuel] = useState(false);
  const guard = injuryGuard(sessions, t, { painLog: prefs.pain_log, program, profile, planning, settings: prefs.guard });
  const f = formRatio(sessions, t, guard.target);
  const [allMedals, setAllMedals] = useState(false);
  const [recap, setRecap] = useState(null);
  const [story, setStory] = useState(null);
  const medals = earnedMedals(sessions, { gear, profile, program, today: t });
  const won = medals.filter((m) => m.date).sort((a, b) => b.date.localeCompare(a.date));
  const name = profile?.answers?.prenom || '';
  const prevMonth = addMonths(startOfMonth(t), -1);
  const months = [prevMonth, startOfMonth(t)].filter((m) => sessions.some((s) => s.date >= m && s.date < addMonths(m, 1)));

  return (
    <VStack gap={4}>
      <Heading level={1}>Progrès</Heading>

      <SegmentedControl value={section} onChange={setSection} layout="fill" size="sm">
        {tabs.map((k) => <SegmentedControlItem key={k} value={k} label={{ resume: 'Bilan', trophees: 'Trophées', objectifs: 'Courses', seances: 'Séances' }[k]} />)}
      </SegmentedControl>

      {section === 'resume' && (<>
          {race && (
            <Card padding={4} style={{ background: 'radial-gradient(130% 100% at 100% 0%, #ff9bb8 0%, #f0507f 45%, #8a1840 100%)', color: '#fff' }}>
              <VStack gap={1}>
                <Text color="inherit" style={{ opacity: 0.85 }}>{race.name}</Text>
                <Text size="4xl" weight="bold" color="inherit">{race.date === t ? 'Jour J' : `J-${diffDays(t, race.date)}`}</Text>
                <Text color="inherit" style={{ opacity: 0.9 }}>{[formatDay(race.date), race.distance_km && `${km(race.distance_km)} km`].filter(Boolean).join(' · ')}</Text>
                {step && <Text color="inherit" weight="semibold">{stepLine(step, t)}</Text>}
                {vdot && race.distance_km && !race.elevation_m && race.terrain !== 'trail' && <Text color="inherit" weight="semibold">{`Chrono possible : ${formatTime(predictTime(vdot, race.distance_km * 1000))}`}</Text>}
                <HStack gap={2} wrap="wrap">
                  <button type="button" onClick={() => setBib(true)} style={{ marginTop: 6, minHeight: 40, padding: '0 14px', borderRadius: 12, border: 0, background: '#fff', color: '#8a1840', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>Mon dossard et mon plan</button>
                  <button type="button" onClick={() => setFuel(true)} style={{ marginTop: 6, minHeight: 40, padding: '0 14px', borderRadius: 12, border: 0, background: 'rgba(255,255,255,.22)', color: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>Mes ravitos</button>
                </HStack>
              </VStack>
            </Card>
          )}
      <TileGroup>
        {features.forme && (
          <Tile icon={HeartPulse} color={ZONE_COLOR[f.zone]} title="Ta forme" note={f.label} value={f.ratio == null ? null : `${Math.round(f.ratio * 100)} %`}>
            <HStack gap={4} vAlign="center">
              <Ring value={f.ratio == null ? 0 : Math.min(1, f.ratio / 1.5)} size={96} stroke={10} color={ZONE_COLOR[f.zone]} label={f.ratio == null ? '—' : `${Math.round(f.ratio * 100)}%`} ariaLabel={`Forme : ${f.label}`} />
              <Text size="sm" color="secondary" style={{ flex: 1 }}>{ZONE_TEXT[f.zone]}</Text>
            </HStack>
          </Tile>
        )}
        <LevelTile sessions={sessions} profile={profile} saveProfile={saveProfile} program={program} saveProgram={saveProgram} today={t} />
        <GuardTile guard={guard} log={prefs.pain_log} today={t} settings={prefs.guard} onSettings={(g) => setPrefs({ guard: g })} />
        <PainTrends log={prefs.pain_log} today={t} advice={<KineCard log={prefs.pain_log} today={t} kine={prefs.kine} onKine={(k) => setPrefs({ kine: k })} />} />
      </TileGroup>
      </>)}

      {section === 'trophees' && (<>

      {months.length > 0 && (
        <Card padding={4} style={{ background: 'radial-gradient(130% 100% at 100% 0%, #6f9dff 0%, #3d7bff 40%, #14266b 100%)', color: '#fff' }}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center"><Sparkles size={20} aria-hidden="true" /><Text weight="semibold" size="lg" color="inherit">Ton récap du mois</Text></HStack>
            <HStack gap={2} wrap="wrap">
              {months.map((m) => (
                <button key={m} type="button" onClick={() => setRecap(monthRecap(sessions, m, gear, { goals, medals }))}
                  style={{ minHeight: 44, padding: '0 16px', borderRadius: 14, border: 0, background: m === prevMonth ? '#fff' : 'rgba(255,255,255,.2)', color: m === prevMonth ? '#14266b' : '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
                  {`${monthName(m).replace(/^./, (c) => c.toUpperCase())}${m === startOfMonth(t) ? ' (en cours)' : ''}`}
                </button>
              ))}
            </HStack>
          </VStack>
        </Card>
      )}

      <TileGroup defaultOpen="Médailles">
      <Tile icon={Award} title="Médailles" aside={`${won.length} sur ${medals.length}`}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 14 }}>
          {(allMedals ? [...won, ...medals.filter((m) => !m.date)] : [...won, ...medals.filter((m) => !m.date)].slice(0, 6)).map((m) => (
            <button key={m.base} type="button" disabled={!m.date} onClick={() => setStory({ record: storyRecord(sessions, m, name) })}
              aria-label={`${m.name} : ${m.date ? `gagnée le ${formatShort(m.date)}` : m.desc}`}
              style={{ all: 'unset', cursor: m.date ? 'pointer' : 'default', display: 'grid', justifyItems: 'center', gap: 4, textAlign: 'center' }}>
              <Medal short={m.short} size={54} isLocked={!m.date} />
              <Text size="xsm" weight="semibold">{m.name}</Text>
              {m.levels > 1 && (
                <div aria-hidden="true" style={{ display: 'flex', gap: 3 }}>
                  {Array.from({ length: m.levels }, (_, i) => <span key={i} style={{ width: 8, height: 8, borderRadius: 8, background: i < m.level ? '#f2c14e' : 'var(--color-background-muted)' }} />)}
                </div>
              )}
              <Text size="3xs" color="secondary">{m.date ? (m.next || formatShort(m.date)) : m.desc}</Text>
            </button>
          ))}
        </div>
        {medals.length > 6 && <HStack><Button label={allMedals ? 'Voir moins' : `Voir les ${medals.length} médailles`} size="sm" onClick={() => setAllMedals(!allMedals)} /></HStack>}
        {won.length > 0 && <Text type="supporting" color="secondary">Touche une médaille gagnée pour en faire une story.</Text>}
      </Tile>

      <Tile icon={CalendarDays} title="Ton année" aside="une case = un jour">
        <YearWall sessions={sessions} today={t} />
      </Tile>
      </TileGroup>

      </>)}

      {section === 'seances' && features.stats && <PlanningPage sessions={sessions} goals={goals} isEmbedded />}
      {section === 'objectifs' && <GoalsPage goals={goals} program={program} isEmbedded />}
      {section === 'objectifs' && features.allures && (
        <TileGroup><Tile icon={GaugeIcon} title="Et si…" note="Simulateur de chrono">
          <Simulator initialVma={profile?.paces?.vma_kmh} />
        </Tile></TileGroup>
      )}

      {section === 'seances' && <TileGroup defaultOpen="Mes séances"><Tile icon={ListChecks} title="Mes séances" note={`${sessions.length} séance${sessions.length > 1 ? 's' : ''} notée${sessions.length > 1 ? 's' : ''}`}><History sessions={sessions} sports={sports} onOpen={setEdit} /></Tile></TileGroup>}

      <SessionForm isOpen={Boolean(edit)} initial={edit} sessions={sessions} onClose={() => setEdit(null)} sports={sports} />
      {fuel && race && <FuelDialog title={race.name} minutes={raceMinutes(race, profile)} intensity="course" onClose={() => setFuel(false)} />}
      {bib && race && <Bib goal={race} profile={profile} program={program} sessions={sessions} today={t} wallImage={wallImage} gear={gear} saveGear={saveGear} onClose={() => setBib(false)} />}
      {recap && <Recap recap={recap} onClose={() => setRecap(null)} onShare={() => { setStory({ mois: storyMois(recap, name), record: storyRecord(sessions, null, name) }); setRecap(null); }} />}
      {story && <ShareCard contents={story} initial={Object.keys(story)[0]} image={wallImage} onClose={() => setStory(null)} />}
    </VStack>
  );
}
