// Renfo par blessure : choisir la zone, dire où on en est, faire la bonne séance.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Dumbbell, Footprints, Info, TriangleAlert, BookOpen, SlidersHorizontal, HeartPulse, ShieldPlus, ChevronLeft, CirclePlay, Mountain, Star, Layers, Package } from 'lucide-react';
import { StoryButton } from './Stories.jsx';
import { Tile, TileGroup } from './Tile.jsx';
import { Chips } from './Chips.jsx';
import { BookKine } from './Kine.jsx';
import { EQUIP } from '../lib/equip.js';
import { thingsFor } from './ExerciseFigure.jsx';
import { VIDEOS, videoUrl } from '../lib/kine.js';
import { INJURIES, STAGES, PAIN_RULE, PREVALENCE_SOURCE, DUOS, injurySession, injuryIds, injuryName } from '../lib/injuries.js';

const HERO = { borderRadius: 'var(--radius-container)', color: 'var(--color-on-accent, #fff)', background: 'radial-gradient(130% 100% at 100% 0%, #c9a4ff 0%, #8f52f0 45%, #46208f 100%)' };
const RED = '#ff5d6e';
const GOLD = '#f2b51e';
const White = (p) => <Text color="inherit" {...p} />;

function Sources({ list }) {
  return <VStack gap={2}>{list.map(([label, url]) => <Link key={url} href={url} isExternalLink>{label}</Link>)}</VStack>;
}

const MINUTES = [10, 20, 30];

// Une blessure, ou deux à la fois (« periostite+essuie_glace »).
function InjurySheet({ id: key, settings, setSettings, pains, level, onStart, onLog, onBack, renderExercise }) {
  const ids = injuryIds(key);
  const list = ids.map((id) => ({ id, ...INJURIES[id] }));
  const inj = list[0];
  const isDuo = list.length > 1;
  const injuries = settings.injuries || {};
  const stages = Object.fromEntries(ids.map((id) => [id, injuries[id] || settings.injuryStages?.[id] || 'calme']));
  const minutes = settings.injuryMinutes || 20;
  const [swaps, setSwaps] = useState({});
  const s = injurySession(key, stages, settings.equip, { minutes, level, pains, swaps });
  const isFollowed = ids.every((id) => injuries[id]);
  const favs = settings.favInjuries || [];
  const isFav = favs.includes(key);
  const gear = (settings.equip || []).map((k) => EQUIP[k]).filter(Boolean).join(', ') || 'Poids du corps';
  const needs = s ? [...new Set(s.exercises.flatMap((x) => thingsFor(x.exercise_id)))] : [];

  const choose = (id) => (v) => {
    if (!v) return;
    setSwaps({});
    setSettings({ injuryStages: { ...(settings.injuryStages || {}), [id]: v }, ...(injuries[id] ? { injuries: { ...injuries, [id]: v } } : {}) });
  };
  const follow = () => {
    const next = { ...injuries };
    for (const id of ids) if (isFollowed) delete next[id]; else next[id] = stages[id];
    setSettings({ injuries: next });
  };
  return (
    <VStack gap={4} className="ms-rise">
      <HStack hAlign="between">
        <Button label="Toutes les blessures" size="sm" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} />
        <Button label={isFav ? 'Favori' : 'Mettre en favori'} size="sm" variant={isFav ? 'secondary' : 'ghost'} aria-pressed={isFav}
          icon={<Star size={18} aria-hidden="true" color={GOLD} fill={isFav ? GOLD : 'none'} />} onClick={() => setSettings({ favInjuries: isFav ? favs.filter((x) => x !== key) : [...favs, key] })} />
      </HStack>
      <VStack gap={3} padding={5} style={HERO}>
        <VStack gap={1}>
          <White weight="semibold">{isDuo ? 'Deux blessures, une séance' : inj.medical}</White>
          <White size="3xl" weight="bold">{injuryName(key)}</White>
          <White>{s ? `${s.minutes} min · ${s.exercises.length} exercices · ${s.week.toLowerCase()}` : 'Pas de renfo ici : on arrête la course et on consulte.'}</White>
          {s?.notes.map((n) => <White key={n} size="sm">{n}</White>)}
        </VStack>
        {s && (
          <HStack gap={2} wrap="wrap">
            <StoryButton label="Démarrer" onClick={() => onStart(s)} />
            <StoryButton isGhost label="C'est fait" onClick={() => onLog(s)} />
            <StoryButton isPlain label={isFollowed ? '✓ Dans mon renfo' : '+ Ajouter à mon renfo'} onClick={follow} />
          </HStack>
        )}
      </VStack>
      {isFollowed && <Text size="sm" color="secondary">Ses exercices clés ouvrent maintenant tes séances de renfo habituelles.</Text>}
      {s && (
        <>
          {list.map((x) => (
            <VStack key={x.id} gap={2}>
              <Chips label={isDuo ? x.name : 'Où tu en es'} value={stages[x.id]} onChange={choose(x.id)} options={Object.entries(STAGES).map(([value, o]) => ({ value, label: o.label }))} />
              {!isDuo && <Text size="sm" color="secondary">{STAGES[stages[x.id]].hint}</Text>}
            </VStack>
          ))}
          <Chips label="Temps que tu as" value={minutes} onChange={(v) => { if (v) { setSwaps({}); setSettings({ injuryMinutes: v }); } }} options={MINUTES.map((m) => ({ value: m, label: `${m} min` }))} />
        </>
      )}
      <TileGroup key={key} defaultOpen={s ? 'Les exercices' : 'Quoi faire'}>
        {s && (
          <Tile icon={Dumbbell} title="Les exercices" note={s.exercises.map((x) => x.name).join(', ')}>
            <VStack gap={0}>{s.exercises.map((x) => renderExercise(x, () => setSwaps((c) => ({ ...c, [x.slot]: (c[x.slot] || 0) + 1 }))))}</VStack>
            {needs.length > 0 && <Text size="sm">{`Il te faut : ${needs.join(', ')}.`}</Text>}
            <Text size="sm" color="secondary">{PAIN_RULE}</Text>
          </Tile>
        )}
        {s && (
          <Tile icon={Package} title="Mon matériel" note={gear}>
            <Chips isMulti value={settings.equip} onChange={(v) => { setSwaps({}); setSettings({ equip: v }); }} options={Object.entries(EQUIP).filter(([k]) => k !== 'pdc').map(([value, label]) => ({ value, label }))} />
            <Text size="sm" color="secondary">Les exercices s'adaptent. Tant que tu as mal, on reste sans charge, même avec du matériel.</Text>
          </Tile>
        )}
        <Tile icon={Footprints} title={s ? 'Et la course ?' : 'Quoi faire'} note={inj.run[0]}>
          {list.map((x) => <VStack key={x.id} gap={2}>{isDuo && <Text weight="semibold">{x.name}</Text>}{x.run.map((r) => <Text key={r}>{r}</Text>)}</VStack>)}
        </Tile>
        <Tile icon={CirclePlay} title="En vidéo" note={list.flatMap((x) => VIDEOS[x.id]).map(([, who]) => who.split(/[,(]/)[0].trim()).join(', ')}>
          {list.flatMap((x) => VIDEOS[x.id]).map(([title, who, min, yt]) => (
            <VStack key={yt} gap={0}>
              <Link href={videoUrl(yt)} isExternalLink>{title}</Link>
              <Text size="sm" color="secondary">{`${who} · ${min} min · YouTube`}</Text>
            </VStack>
          ))}
          <Text size="sm" color="secondary">Ces kinés ne sont pas liés à l'appli, et certains vendent un programme. Si un conseil diffère de ta fiche, demande au tien.</Text>
        </Tile>
        <Tile icon={Info} title="Comprendre" note={inj.where}>
          {list.map((x) => (
            <VStack key={x.id} gap={2}>
              {isDuo && <Text weight="semibold" size="lg">{x.name}</Text>}
              <VStack gap={1}><Text weight="semibold">Où ça fait mal</Text><Text>{x.where}</Text></VStack>
              <VStack gap={1}><Text weight="semibold">Pourquoi</Text><Text>{x.why}</Text></VStack>
              {x.note && <Text color="secondary">{x.note}</Text>}
            </VStack>
          ))}
        </Tile>
        <Tile icon={TriangleAlert} color={RED} title="Quand consulter" note={inj.consult}>
          {list.map((x) => <VStack key={x.id} gap={1}>{isDuo && <Text weight="semibold">{x.name}</Text>}<Text>{x.consult}</Text></VStack>)}
          {!inj.isMedical && <HStack><BookKine label="Prendre rendez-vous avec un kiné" variant="secondary" /></HStack>}
        </Tile>
        <Tile icon={BookOpen} title="Études" note={list.flatMap((x) => x.sources).map(([l]) => l).join(', ')}><Sources list={list.flatMap((x) => x.sources)} /></Tile>
      </TileGroup>
    </VStack>
  );
}

const validFavs = (settings) => (settings.favInjuries || []).filter((k) => injuryIds(k).length === k.split('+').length);

/** Raccourcis vers les blessures favorites (lignes d'un TileGroup). */
export function favoriteTiles(settings, onOpen) {
  return validFavs(settings).map((key) => (
    <Tile key={`fav-${key}`} icon={Star} color={GOLD} title={injuryName(key)} note={INJURIES[injuryIds(key)[0]].isMedical ? 'Ta fiche favorite' : `Ta séance · ${settings.injuryMinutes || 20} min`} onOpen={() => onOpen(key)} />
  ));
}

export function InjuriesPart({ settings, setSettings, pains, level, onStart, onLog, renderExercise, open, setOpen, onFocus }) {
  const injuries = settings.injuries || {};
  const show = (id) => { setOpen(id); window.scrollTo({ top: 0 }); };
  if (open && injuryIds(open).length) {
    return <InjurySheet key={open} id={open} settings={settings} setSettings={setSettings} pains={pains} level={level} onStart={onStart} onLog={onLog} onBack={() => show(null)} renderExercise={renderExercise} />;
  }
  const favs = validFavs(settings);
  const all = Object.entries(INJURIES).filter(([id]) => !favs.includes(id));
  const mine = all.filter(([id]) => injuries[id]);
  const row = ([id, x]) => (
    <Tile key={id} icon={x.isMedical ? TriangleAlert : injuries[id] ? ShieldPlus : HeartPulse} color={x.isMedical ? RED : undefined} title={x.name}
      note={injuries[id] ? `Dans ton renfo · ${STAGES[injuries[id]].label}` : `${x.tag} · ${x.where}`} onOpen={() => show(id)} />
  );
  // Deux favoris simples : on propose aussi de les travailler ensemble.
  const pair = favs.filter((k) => !k.includes('+') && !INJURIES[k].isMedical).slice(0, 2);
  const duos = [...new Set([...DUOS, ...(pair.length === 2 && !DUOS.some((d) => pair.every((k) => d.includes(k))) ? [pair.join('+')] : [])])].filter((k) => !favs.includes(k));
  return (
    <>
      <VStack gap={1}>
        <Text weight="semibold">Où as-tu mal, ou que veux-tu protéger ?</Text>
        <Text size="sm" color="secondary">Ouvre une fiche et touche l'étoile pour la garder en haut.</Text>
      </VStack>
      {favs.length > 0 && <TileGroup>{favoriteTiles(settings, show)}</TileGroup>}
      {duos.length > 0 && <TileGroup>{duos.map((k) => <Tile key={k} icon={Layers} title={injuryName(k)} note="Les deux à la fois, dans une seule séance" onOpen={() => show(k)} />)}</TileGroup>}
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
