import { useState, useEffect, useRef } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import frFR from '@astryxdesign/core/locales/fr-FR.generated.js';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { VStack } from '@astryxdesign/core/VStack';
import { Center } from '@astryxdesign/core/Center';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Activity, CalendarDays, Flag, Dumbbell, Settings } from 'lucide-react';
import { themes } from './astryx-themes.js';
import * as store from './lib/store.js';
import { STARTER_TEMPLATES } from './lib/exercises.js';
import { useCollection, usePrefs, useWallpaperImage } from './ui/hooks.js';
import { Wallpaper } from './ui/Wallpaper.jsx';
import { SportPage } from './pages/SportPage.jsx';
import { PlanningPage } from './pages/PlanningPage.jsx';
import { GoalsPage } from './pages/GoalsPage.jsx';
import { MuscuPage } from './pages/MuscuPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { BottomNav } from './ui/BottomNav.jsx';
import { useSwipeTabs } from './ui/useSwipeTabs.js';

const TABS = [
  { value: 'sport', label: 'Sport', icon: Activity },
  { value: 'planning', label: 'Planning', icon: CalendarDays },
  { value: 'objectifs', label: 'Objectifs', icon: Flag },
  { value: 'muscu', label: 'Muscu', icon: Dumbbell },
  { value: 'reglages', label: 'Réglages', icon: Settings },
];

function initialTab() {
  const h = window.location.hash.slice(1);
  return TABS.some((t) => t.value === h) ? h : 'sport';
}

export function App() {
  const [tab, setTab] = useState(initialTab);
  const [prefs, setPrefs, prefsLoaded] = usePrefs();
  const [wallImage, setWallImage] = useWallpaperImage();
  const sessions = useCollection('sessions');
  const goals = useCollection('goals');
  const templates = useCollection('templates');
  const seeding = useRef(false);
  const scroller = useRef(null);
  const pageRef = useRef(null);

  useEffect(() => {
    const onHash = () => setTab(initialTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Premier lancement : installe les 3 modèles de départ (une seule fois, même si on les supprime ensuite).
  useEffect(() => {
    if (!prefsLoaded || templates === null || prefs.seeded_templates || seeding.current) return;
    seeding.current = true;
    (async () => {
      if (templates.length === 0) {
        // created_at décalés pour garder l'ordre des modèles de départ.
        const base = Date.now();
        await store.saveMany('templates', STARTER_TEMPLATES.map((t, i) => ({ ...t, created_at: new Date(base + i).toISOString() })));
      }
      await setPrefs({ seeded_templates: true });
    })();
  }, [prefsLoaded, templates, prefs.seeded_templates]);

  const go = (v) => {
    setTab(v);
    history.replaceState(null, '', `#${v}`);
    scroller.current?.scrollTo?.(0, 0);
  };

  useSwipeTabs(scroller, pageRef, TABS, tab, go);

  const ready = sessions && goals && templates && prefsLoaded;
  let page = null;
  if (ready) {
    if (tab === 'sport') page = <SportPage sessions={sessions} goals={goals} />;
    else if (tab === 'planning') page = <PlanningPage sessions={sessions} goals={goals} />;
    else if (tab === 'objectifs') page = <GoalsPage goals={goals} />;
    else if (tab === 'muscu') page = <MuscuPage sessions={sessions} goals={goals} templates={templates} />;
    else page = <SettingsPage prefs={prefs} setPrefs={setPrefs} sessions={sessions} wallImage={wallImage} setWallImage={setWallImage} />;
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
              {ready ? page : <Center height="60dvh"><Spinner label="Chargement" /></Center>}
            </VStack>
          </LayoutContent>
        }
        footer={
          <BottomNav tabs={TABS} value={tab} onChange={go} />
        }
      />
      </div>
    </Theme>
    </InternationalizationProvider>
  );
}
