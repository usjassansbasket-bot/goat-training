// Renfo par blessure : choisir la zone, dire où on en est, faire la bonne séance.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Dumbbell, Footprints, Info, TriangleAlert, BookOpen, SlidersHorizontal, HeartPulse, ShieldPlus, ChevronLeft, CirclePlay, Mountain } from 'lucide-react';
import { StoryButton } from './Stories.jsx';
import { Tile, TileGroup } from './Tile.jsx';
import { Chips } from './Chips.jsx';
import { BookKine } from './Kine.jsx';
import { VIDEOS, videoUrl } from '../lib/kine.js';
import { INJURIES, STAGES, PAIN_RULE, PREVALENCE_SOURCE, injurySession } from '../lib/injuries.js';

const HERO = { borderRadius: 'var(--radius-container)', color: 'var(--color-on-accent, #fff)', background: 'radial-gradient(130% 100% at 100% 0%, #c9a4ff 0%, #8f52f0 45%, #46208f 100%)' };
const RED = '#ff5d6e';
const White = (p) => <Text color="inherit" {...p} />;

function Sources({ list }) {
  return <VStack gap={2}>{list.map(([label, url]) => <Link key={url} href={url} isExternalLink>{label}</Link>)}</VStack>;
}

function InjurySheet({ id, followed, onFollow, equip, onStart, onLog, onBack, renderExercise }) {
  const inj = INJURIES[id];
  const [stage, setStage] = useState(followed || 'calme');
  const s = injurySession(id, stage, equip);
  const choose = (v) => { if (!v) return; setStage(v); if (followed) onFollow(v); };
  return (
    <VStack gap={4} className="ms-rise">
      <HStack><Button label="Toutes les blessures" size="sm" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} /></HStack>
      <VStack gap={3} padding={5} style={HERO}>
        <VStack gap={1}>
          <White weight="semibold">{inj.medical}</White>
          <White size="3xl" weight="bold">{inj.name}</White>
          <White>{s ? `${STAGES[stage].label} · ${s.minutes} min · ${s.week.toLowerCase()}` : 'Pas de renfo ici : on arrête la course et on consulte.'}</White>
        </VStack>
        {s && (
          <HStack gap={2} wrap="wrap">
            <StoryButton label="Démarrer" onClick={() => onStart(s)} />
            <StoryButton isGhost label="C'est fait" onClick={() => onLog(s)} />
            <StoryButton isPlain label={followed ? '✓ Dans mon renfo' : '+ Ajouter à mon renfo'} onClick={() => onFollow(followed ? null : stage)} />
          </HStack>
        )}
      </VStack>
      {followed && <Text size="sm" color="secondary">Ses exercices clés ouvrent maintenant tes séances de renfo habituelles.</Text>}
      {s && (
        <VStack gap={2}>
          <Chips label="Où tu en es" value={stage} onChange={choose} options={Object.entries(STAGES).map(([value, x]) => ({ value, label: x.label }))} />
          <Text size="sm" color="secondary">{STAGES[stage].hint}</Text>
        </VStack>
      )}
      <TileGroup key={id} defaultOpen={s ? 'Les exercices' : 'Quoi faire'}>
        {s && (
          <Tile icon={Dumbbell} title="Les exercices" note={s.exercises.map((x) => x.name).join(', ')}>
            <VStack gap={0}>{s.exercises.map(renderExercise)}</VStack>
            <Text size="sm" color="secondary">{PAIN_RULE}</Text>
          </Tile>
        )}
        <Tile icon={Footprints} title={s ? 'Et la course ?' : 'Quoi faire'} note={inj.run[0]}>
          <VStack gap={2}>{inj.run.map((r) => <Text key={r}>{r}</Text>)}</VStack>
        </Tile>
        <Tile icon={CirclePlay} title="En vidéo" note={VIDEOS[id].map(([, who]) => who.split(/[,(]/)[0].trim()).join(', ')}>
          {VIDEOS[id].map(([title, who, min, yt]) => (
            <VStack key={yt} gap={0}>
              <Link href={videoUrl(yt)} isExternalLink>{title}</Link>
              <Text size="sm" color="secondary">{`${who} · ${min} min · YouTube`}</Text>
            </VStack>
          ))}
          <Text size="sm" color="secondary">Ces kinés ne sont pas liés à l'appli, et certains vendent un programme. Si un conseil diffère de ta fiche, demande au tien.</Text>
        </Tile>
        <Tile icon={Info} title="Comprendre" note={inj.where}>
          <VStack gap={1}><Text weight="semibold">Où ça fait mal</Text><Text>{inj.where}</Text></VStack>
          <VStack gap={1}><Text weight="semibold">Pourquoi</Text><Text>{inj.why}</Text></VStack>
          {inj.note && <Text color="secondary">{inj.note}</Text>}
        </Tile>
        <Tile icon={TriangleAlert} color={RED} title="Quand consulter" note={inj.consult}><Text>{inj.consult}</Text>{!inj.isMedical && <HStack><BookKine label="Prendre rendez-vous avec un kiné" variant="secondary" /></HStack>}</Tile>
        <Tile icon={BookOpen} title="Études" note={inj.sources.map(([l]) => l).join(', ')}><Sources list={inj.sources} /></Tile>
      </TileGroup>
    </VStack>
  );
}

export function InjuriesPart({ injuries = {}, setInjuries, equip, onStart, onLog, renderExercise, open, setOpen, onFocus }) {
  const follow = (id) => (stage) => {
    const next = { ...injuries };
    if (stage) next[id] = stage; else delete next[id];
    setInjuries(next);
  };
  const show = (id) => { setOpen(id); window.scrollTo({ top: 0 }); };
  if (open) {
    return <InjurySheet key={open} id={open} followed={injuries[open]} onFollow={follow(open)} equip={equip} onStart={onStart} onLog={onLog} onBack={() => show(null)} renderExercise={renderExercise} />;
  }
  const all = Object.entries(INJURIES);
  const mine = all.filter(([id]) => injuries[id]);
  const row = ([id, x]) => (
    <Tile key={id} icon={x.isMedical ? TriangleAlert : injuries[id] ? ShieldPlus : HeartPulse} color={x.isMedical ? RED : undefined} title={x.name}
      note={injuries[id] ? `Dans ton renfo · ${STAGES[injuries[id]].label}` : `${x.tag} · ${x.where}`} onOpen={() => show(id)} />
  );
  return (
    <>
      <VStack gap={1}>
        <Text weight="semibold">Où as-tu mal, ou que veux-tu protéger ?</Text>
        <Text size="sm" color="secondary">Une séance adaptée à chaque blessure, de la douleur à la prévention.</Text>
      </VStack>
      <TileGroup>
        <Tile icon={ShieldPlus} title="Rien ne me fait mal" note="La séance de prévention du coureur" onOpen={() => onFocus('prevention')} />
        <Tile icon={Mountain} title="Je prépare un trail" note="Descentes, montées et appuis" onOpen={() => onFocus('trail')} />
      </TileGroup>
      {mine.length > 0 && <TileGroup>{mine.map(row)}</TileGroup>}
      <TileGroup>{all.filter(([id]) => !injuries[id]).map(row)}</TileGroup>
      <TileGroup>
        <Tile icon={SlidersHorizontal} title="Comment doser" note="3 sur 10 maximum, et rien de plus le lendemain"><Text>{PAIN_RULE}</Text><Text color="secondary">Ces fiches donnent des conseils généraux tirés des études. Elles ne posent pas de diagnostic : en cas de doute, vois un kiné ou un médecin.</Text></Tile>
        <Tile icon={BookOpen} title="D'où ça vient" note="Le classement et les études"><Sources list={[PREVALENCE_SOURCE]} /></Tile>
      </TileGroup>
    </>
  );
}
