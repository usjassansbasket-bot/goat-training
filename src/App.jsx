import { useState, useEffect, useRef } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import * as cloud from './lib/cloud.js';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import frFR from '@astryxdesign/core/locales/fr-FR.generated.js';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { VStack } from '@astryxdesign/core/VStack';
import { Center } from '@astryxdesign/core/Center';
import { Sun, CalendarDays, TrendingUp, UserRound, Dumbbell } from 'lucide-react';
import { themes } from './astryx-themes.js';
import * as store from './lib/store.js';
import { STARTER_TEMPLATES, LEGACY_STARTERS } from './lib/exercises.js';
import { useCollection, usePrefs, useWallpaperImage, useSetting } from './ui/hooks.js';
import { ProgramPage } from './pages/ProgramPage.jsx';
import { Onboarding } from './pages/Onboarding.jsx';
import { LearnPage } from './pages/LearnPage.jsx';
import { ALL_FEATURES, buildProfile, recommendedFeatures, applyMode } from './lib/profile.js';
import { buildAutoProgram } from './lib/program.js';
import { today } from './lib/dates.js';
import { Wallpaper } from './ui/Wallpaper.jsx';
import { TodayPage } from './pages/TodayPage.jsx';
import { WeekPage } from './pages/WeekPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { RenfoPage } from './pages/RenfoPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { BottomNav } from './ui/BottomNav.jsx';
import { useSwipeTabs } from './ui/useSwipeTabs.js';
import { GearPage } from './pages/GearPage.jsx';
import { CoachPage } from './pages/CoachPage.jsx';
import { useCoachShare } from './ui/ShareCoach.jsx';
import { KitchenPage } from './pages/KitchenPage.jsx';
import { ToastHost, showToast } from './ui/Toast.jsx';
import { finishStravaAuth } from './lib/strava.js';
import { runStravaSync, syncMessage, anyConnected, lastSyncedAt } from './ui/Connections.jsx';
import { TrackLoader, Footsteps, MedalDrop } from './ui/Anim.jsx';
import { earnedMedals } from './lib/medals.js';
import { storyRecord } from './lib/stories.js';
import { ShareCard } from './ui/ShareCard.jsx';

// 5 espaces : quoi faire aujourd'hui, ma semaine, mon renfo et ma mobilité, est-ce que je progresse, moi.
const TABS = [
  { value: 'aujourdhui', label: 'Aujourd\'hui', icon: Sun },
  { value: 'semaine', label: 'Semaine', icon: CalendarDays },
  { value: 'renfo', label: 'Renfo', icon: Dumbbell },
  { value: 'progres', label: 'Progrès', icon: TrendingUp },
  { value: 'moi', label: 'Moi', icon: UserRound },
];

// Pages hors barre d'onglets, et l'option qui les rend accessibles.
const EXTRA_PAGES = { programme: 'programme', apprendre: 'ressources', matos: 'matos', cuisine: 'cuisine', athletes: 'coach' };
// Anciennes adresses (#sport, #planning…) toujours valables.
const LEGACY = { sport: 'aujourdhui', planning: 'progres', objectifs: 'progres', reglages: 'moi', muscu: 'renfo' };

function initialTab() {
  const raw = window.location.hash.slice(1);
  const h = LEGACY[raw] || raw;
  return TABS.some((t) => t.value === h) || EXTRA_PAGES[h] ? h : 'aujourdhui';
}

export function App() {
  const [tab, setTab] = useState(initialTab);
  const [prefs, setPrefs, prefsLoaded] = usePrefs();
  const [wallImage, setWallImage] = useWallpaperImage();
  const [profile, saveProfile] = useSetting('profile');
  const [program, saveProgram] = useSetting('program');
  const [editingProfile, setEditingProfile] = useState(false);
  const features = { ...ALL_FEATURES, ...(prefs.features || {}), coach: true };
  const [mine, saveMine] = useSetting('my_resources');
  const [gear, saveGear] = useSetting('gear');
  const [planning, savePlanning] = useSetting('planning');
  const [kitchen, saveKitchen] = useSetting('kitchen');
  const [steps, setSteps] = useState(0);
  const [medal, setMedal] = useState(null);
  const [medalStory, setMedalStory] = useState(null);
  const [backTo, setBackTo] = useState('aujourdhui');
  const [section, setSection] = useState(window.location.hash === '#objectifs' ? 'objectifs' : null);
  const tabs = TABS;
  const current = tabs.some((x) => x.value === tab) || (EXTRA_PAGES[tab] && features[EXTRA_PAGES[tab]]) ? tab : 'aujourdhui';
  const sessions = useCollection('sessions');
  const goals = useCollection('goals');
  const templates = useCollection('templates');
  const seeding = useRef(false);
  const scroller = useRef(null);
  const pageRef = useRef(null);

  // Sauvegarde en ligne automatique quand on est connecté.
  useEffect(() => {
    if (!cloud.cloudEnabled) return undefined;
    let off = () => {};
    const sync = (u) => (u && cloud.lastPush() ? cloud.startAutoSync() : cloud.stopAutoSync());
    cloud.currentUser().then(sync);
    cloud.onAuthChange(sync).then((u) => { off = u; });
    return () => { off(); cloud.stopAutoSync(); };
  }, []);

  // Strava / intervals.icu : retour de la page de connexion Strava, puis synchro à l'ouverture (au plus une fois par heure).
  const stravaDone = useRef(false);
  useEffect(() => {
    if (!sessions || !prefsLoaded || profile === undefined || stravaDone.current) return;
    stravaDone.current = true;
    (async () => {
      const auth = await finishStravaAuth();
      if (auth && !auth.ok) { showToast({ text: auth.error }); return; }
      if (auth?.ok) { setTab('moi'); showToast({ text: 'Strava connecté : récupération de tes sorties…' }); }
      const last = lastSyncedAt();
      if (!anyConnected() || (!auth && last && Date.now() - last < 3600e3)) return;
      try {
        const c = await runStravaSync({ sessions, prefs, profile });
        if (auth || c.added || c.merged) showToast({ text: syncMessage(c) });
      } catch (e) { if (auth) showToast({ text: e.message }); }
    })();
  }, [sessions, prefsLoaded, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHash = () => setTab(initialTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Premier lancement : installe les 3 séances de renfo de départ (une seule fois, même si on les supprime ensuite).
  // Version 2 : remplace les anciens modèles « salle de muscu » restés tels quels par les séances de renfo pour coureurs.
  useEffect(() => {
    if (!prefsLoaded || templates === null || prefs.seeded_templates === 2 || seeding.current) return;
    seeding.current = true;
    (async () => {
      const legacy = templates.filter((t) => LEGACY_STARTERS[t.starter] && t.name === LEGACY_STARTERS[t.starter]);
      for (const t of legacy) await store.remove('templates', t.id);
      if (!prefs.seeded_templates || legacy.length) {
        const have = new Set(templates.map((t) => t.starter));
        // created_at décalés pour garder l'ordre des modèles de départ.
        const base = Date.now();
        const fresh = STARTER_TEMPLATES.filter((t) => !have.has(t.starter));
        if (fresh.length) await store.saveMany('templates', fresh.map((t, i) => ({ ...t, created_at: new Date(base + i).toISOString() })));
      }
      await setPrefs({ seeded_templates: 2 });
    })();
  }, [prefsLoaded, templates, prefs.seeded_templates]);

  const go = (v, sub) => {
    if (EXTRA_PAGES[v] && !EXTRA_PAGES[current]) setBackTo(current);
    if (v === 'progres' || v === 'cuisine') setSection(sub || null);
    setTab(v);
    history.replaceState(null, '', `#${v}`);
    scroller.current?.scrollTo?.(0, 0);
  };

  useSwipeTabs(scroller, pageRef, tabs, current, go, (dir) => setSteps(dir));

  // Nouvelle médaille : elle tombe à l'écran une fois. Au premier lancement, on note celles déjà gagnées sans fête.
  const medalCtx = { gear, profile, program, today: today() };
  const medalIds = sessions && gear !== undefined && profile !== undefined && program !== undefined ? earnedMedals(sessions, medalCtx).filter((m) => m.date).map((m) => m.id) : null;
  const medalKey = medalIds?.join(',');
  useEffect(() => {
    if (!medalIds || !prefsLoaded) return;
    const seen = prefs.medals_seen;
    if (!seen) { setPrefs({ medals_seen: medalIds }); return; }
    const fresh = medalIds.filter((id) => !seen.includes(id));
    if (!fresh.length) return;
    setPrefs({ medals_seen: [...seen, ...fresh] });
    // Import de démo ou de masse : pas de pluie de médailles, seulement la dernière.
    const m = earnedMedals(sessions, medalCtx).find((x) => x.id === fresh[fresh.length - 1]);
    if (fresh.length <= 2 && m) setMedal(m);
  }, [medalKey, prefsLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = sessions && goals && templates && prefsLoaded && profile !== undefined && program !== undefined && gear !== undefined && planning !== undefined;
  useCoachShare({ isReady: Boolean(ready), sessions, goals, profile, program, planning, prefs, saveProgram });
  const showOnboarding = ready && (editingProfile || (!profile && !prefs.onboarding_skipped));

  const finishOnboarding = async (answers, target) => {
    const p = buildProfile(answers);
    await saveProfile(p);
    await setPrefs({ features: recommendedFeatures(answers, p.level), onboarding_skipped: true, ...(answers.affichage ? { ui_mode: answers.affichage } : {}) });
    if (answers.mode === 'auto' && !program) await saveProgram(buildAutoProgram(p, target, today()));
    setEditingProfile(false);
    go(answers.mode === 'libre' ? 'aujourdhui' : 'semaine');
  };
  const skipOnboarding = () => {
    if (!editingProfile) setPrefs({ onboarding_skipped: true });
    setEditingProfile(false);
  };
  const openLearn = () => go('apprendre');
  const openProfile = () => { setEditingProfile(true); scroller.current?.scrollTo?.(0, 0); };
  const toggleFeature = (id, on) => setPrefs({ features: { ...features, [id]: on } });
  const uiMode = prefs.ui_mode || 'complet';
  const setUiMode = (mode) => setPrefs({ ui_mode: mode, features: applyMode(features, mode) });
  // Sports notés depuis l'accueil ; le renfo se note depuis son onglet ou le programme, mais reste filtrable.
  const sportsOn = ['course', features.basket && 'basket', features.autre && 'autre', features.muscu && 'muscu'].filter(Boolean);
  const back = () => go(backTo && backTo !== current ? backTo : 'aujourdhui');

  let page = null;
  if (showOnboarding) {
    page = <Onboarding initial={editingProfile ? profile?.answers : null} goals={goals} onFinish={finishOnboarding} onSkip={skipOnboarding} />;
  } else if (ready) {
    if (current === 'aujourdhui') page = <TodayPage sessions={sessions} goals={goals} features={features} profile={profile} program={program} templates={templates}
      sports={sportsOn} prefs={prefs} setPrefs={setPrefs} onOpenProfile={openProfile} go={go} gear={gear} saveProgram={saveProgram} saveGear={saveGear} wallImage={wallImage} isSimple={uiMode === 'simple'} planning={planning} savePlanning={savePlanning} kitchen={kitchen} />;
    else if (current === 'semaine') page = <WeekPage program={program} saveProgram={saveProgram} profile={profile} sessions={sessions} templates={templates}
      features={features} sports={sportsOn} wallImage={wallImage} go={go} planning={planning} savePlanning={savePlanning} prefs={prefs} goals={goals} />;
    else if (current === 'progres') page = <ProgressPage key={section || 'p'} sessions={sessions} goals={goals} features={features} profile={profile} sports={sportsOn} section={section}
      program={features.programme ? program : null} gear={gear} saveGear={saveGear} wallImage={wallImage}
      saveProfile={saveProfile} saveProgram={saveProgram} prefs={prefs} setPrefs={setPrefs} planning={planning} />;
    else if (current === 'matos') page = <GearPage gear={gear} saveGear={saveGear} sessions={sessions} prefs={prefs} setPrefs={setPrefs} onBack={back} />;
    else if (current === 'programme') page = <ProgramPage program={program} saveProgram={saveProgram} profile={profile} sessions={sessions} goals={goals} features={features}
      onOpenProfile={openProfile} onOpenLearn={features.ressources ? openLearn : null} onBack={() => go('semaine')} onOpenWeek={() => go('semaine')}
      saveProfile={saveProfile} planning={planning} savePlanning={savePlanning} />;
    else if (current === 'renfo') page = <RenfoPage sessions={sessions} goals={goals} templates={templates} prefs={prefs} setPrefs={setPrefs} profile={profile}
      program={program} saveProgram={saveProgram} features={features} sports={sportsOn} planning={planning} />;
    else if (current === 'cuisine') page = <KitchenPage key={section || 'k'} initialTab={section === 'ravitos' ? 'ravitos' : 'jour'} goals={goals} kitchen={kitchen} saveKitchen={saveKitchen} program={program} profile={profile} sessions={sessions} planning={planning} features={features} onBack={back} />;
    else if (current === 'athletes') page = <CoachPage onBack={() => go('moi')} />;
    else if (current === 'apprendre') page = <LearnPage profile={profile} mine={mine} saveMine={saveMine} onBack={back} />;
    else page = <SettingsPage prefs={prefs} setPrefs={setPrefs} sessions={sessions} wallImage={wallImage} setWallImage={setWallImage}
      profile={profile} features={features} onToggleFeature={toggleFeature} onOpenProfile={openProfile} onOpenLearn={features.ressources ? openLearn : null}
      gear={gear} saveGear={saveGear} onOpenGear={() => go('matos')} onOpenCoach={() => go('athletes')} onOpenKitchen={features.cuisine ? () => go('cuisine') : null} uiMode={uiMode} setUiMode={setUiMode} />;
  }

  return (
    <InternationalizationProvider locale="fr-FR" messages={{ 'fr-FR': frFR }}>
    <Theme theme={themes[prefs.accent] || themes['accent-bleu']} mode={prefs.mode}>
      <div className={wallImage ? 'ms-wall' : undefined} style={{ position: 'relative', height: '100%' }}>
      <Wallpaper image={wallImage} wall={prefs.wall} />
      <Layout
        height="fill"
        style={{ position: 'relative', zIndex: 1, background: wallImage ? 'transparent' : 'var(--color-background-body)' }}
        contentWidth="40rem"
        content={
          <LayoutContent ref={scroller} label="Contenu" padding={4}>
            <VStack ref={pageRef} paddingBlockEnd={8} gap={4}>
              {ready ? page : <Center height="60dvh"><TrackLoader /></Center>}
            </VStack>
          </LayoutContent>
        }
        footer={showOnboarding ? null : <BottomNav tabs={tabs} value={{ programme: 'semaine', apprendre: 'moi', matos: 'moi', athletes: 'moi', cuisine: backTo === 'moi' ? 'moi' : 'aujourdhui' }[current] || current} onChange={go} />}
      />
      <ToastHost />
      {steps !== 0 && <Footsteps dir={steps} onDone={() => setSteps(0)} />}
      {medal && <MedalDrop medal={medal} onDone={() => setMedal(null)} onShare={() => { setMedalStory(storyRecord(sessions, medal, profile?.answers?.prenom)); setMedal(null); }} />}
      {medalStory && <ShareCard contents={{ record: medalStory }} initial="record" image={wallImage} onClose={() => setMedalStory(null)} />}
      </div>
    </Theme>
    </InternationalizationProvider>
  );
}
