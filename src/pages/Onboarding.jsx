// Questionnaire de profil : une question par écran, puis le bilan.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { SelectableCardGroup } from '@astryxdesign/core/SelectableCardGroup';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, Sparkles, Flag, Zap, Heart, Footprints, Mountain, Timer, Plus, Trophy } from 'lucide-react';
import * as cloud from '../lib/cloud.js';
import {
  visibleQuestions, EMPTY_ANSWERS, DAYS, isAnswered, hasOther, computeLevel, LEVELS, vdotFromAnswers, computePaces,
  formatPace, formatTime, RACE_LABELS, recommendedFeatures, FEATURES, defaultTarget,
} from '../lib/profile.js';
import { TARGETS } from '../lib/program.js';

const OPTION_ICONS = { forme: Heart, premiere: Flag, chrono: Timer, longue: Trophy, trail: Mountain, reprise: Plus, autre: Zap };

// Grandes cartes de choix : texte à gauche, rond à droite, bordure marquée quand c'est choisi.
function Options({ q, value, onChange, type = 'single' }) {
  const multi = type === 'multiple';
  const isOn = (v) => (multi ? (value || []).includes(v) : value === v);
  const toggle = (v) => onChange(multi ? (isOn(v) ? value.filter((x) => x !== v) : [...(value || []), v]) : v);
  const icons = q.id === 'objectif' ? OPTION_ICONS : null;
  return (
    <div role={multi ? 'group' : 'radiogroup'} aria-label={q.title} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {q.options.map((o) => {
        const on = isOn(o.value);
        const Ic = icons?.[o.value];
        return (
          <button key={o.value} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} data-ms-press onClick={() => toggle(o.value)} className="ms-option"
            style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', minHeight: 72, padding: '16px 20px', borderRadius: 22, textAlign: 'start', cursor: 'pointer', font: 'inherit',
              background: 'var(--color-background-card)', color: 'var(--color-text-primary)', border: `2px solid ${on ? 'var(--color-text-primary)' : 'transparent'}`,
              boxShadow: '0 1px 2px rgba(0,0,0,.08), 0 6px 18px rgba(0,0,0,.10)', transition: 'border-color .15s' }}>
            {Ic && <span style={{ display: 'grid', placeItems: 'center', width: 40, flexShrink: 0 }}><Ic size={28} strokeWidth={2.2} /></span>}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 650, fontSize: 17 }}>{o.label}</span>
              {o.hint && <span style={{ display: 'block', marginTop: 2, color: 'var(--color-text-secondary)', fontSize: 15 }}>{o.hint}</span>}
            </span>
            <span aria-hidden="true" style={{ width: 24, height: 24, flexShrink: 0, borderRadius: multi ? 7 : 24, boxSizing: 'border-box',
              border: on ? '7px solid var(--color-text-primary)' : '2px solid var(--color-border-emphasized)' }} />
          </button>
        );
      })}
    </div>
  );
}

// Barre de progression en 3 étapes : toi, ton niveau, ta semaine.
function PhaseBar({ QS, step }) {
  return (
    <div style={{ display: 'flex', gap: 6, flex: 1 }} role="progressbar" aria-label="Avancement" aria-valuemin={0} aria-valuemax={QS.length} aria-valuenow={step}>
      {[1, 2, 3].map((ph) => {
        const idx = QS.map((q, i) => (q.phase === ph ? i : -1)).filter((i) => i >= 0);
        const done = idx.length ? Math.min(1, Math.max(0, (step - idx[0] + 1) / idx.length)) : step >= QS.length ? 1 : 0;
        return (
          <span key={ph} style={{ flex: 1, height: 5, borderRadius: 5, background: 'var(--color-background-muted)', overflow: 'hidden' }}>
            <span style={{ display: 'block', height: '100%', width: `${(step >= QS.length ? 1 : done) * 100}%`, background: 'var(--color-text-primary)', transition: 'width .3s' }} />
          </span>
        );
      })}
    </div>
  );
}

const SQUARE = { width: 48, height: 48, borderRadius: 16, display: 'grid', placeItems: 'center', border: 'none', cursor: 'pointer',
  background: 'var(--color-background-card)', color: 'var(--color-text-primary)', boxShadow: '0 1px 2px rgba(0,0,0,.08), 0 6px 18px rgba(0,0,0,.12)' };

const DISPLAY = { fontFamily: 'Anton, "Plus Jakarta Sans Variable", sans-serif', textTransform: 'uppercase', lineHeight: 0.95, letterSpacing: '0.005em', margin: 0 };

// Écran de motivation après le choix de l'objectif.
const HERO = {
  premiere: ['Prêt à passer ta première ligne ?', 'On construit pas à pas la prépa qui t\'amènera jusqu\'à l\'arche d\'arrivée.'],
  chrono: ['Prêt à faire tomber le chrono ?', 'Séances ciblées, allures précises : on va chercher ton record ensemble.'],
  longue: ['Prêt pour le grand format ?', 'Volume progressif, sorties longues, ravitos : on prépare ton semi ou ton marathon.'],
  trail: ['Prêt à avaler le dénivelé ?', 'Côtes, renfo, sorties longues : on construit la prépa qui t\'amènera au sommet.'],
  forme: ['Prêt à en faire une habitude ?', 'Des séances qui te font du bien, à ton rythme, semaine après semaine.'],
  reprise: ['On repart doucement, et bien.', 'Reprise progressive et garde-fou blessure : on sécurise chaque semaine.'],
  autre: ['Prêt à te dépasser ?', 'Dis-nous en un peu plus, on construit le reste ensemble.'],
};
function Hero({ objectif }) {
  const [title, text] = HERO[objectif] || HERO.autre;
  const Ic = OPTION_ICONS[objectif] || Zap;
  return (
    <div style={{ position: 'relative', minHeight: '58dvh', borderRadius: 28, overflow: 'hidden', display: 'flex', alignItems: 'flex-end', color: '#fff',
      background: 'radial-gradient(110% 70% at 80% 10%, color-mix(in srgb, var(--color-accent) 85%, #fff 0%), transparent 60%), linear-gradient(160deg, color-mix(in srgb, var(--color-accent) 70%, #000), #0b0c10 85%)' }}>
      <Ic size={220} strokeWidth={1.2} style={{ position: 'absolute', top: 24, right: -30, opacity: 0.22 }} />
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: '#E8FF5A', color: '#111' }}><Ic size={24} strokeWidth={2.4} /></span>
        <h2 style={{ ...DISPLAY, fontSize: 'clamp(2.4rem, 11vw, 3.4rem)' }}>{title}</h2>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.4, opacity: 0.9 }}>{text}</p>
      </div>
    </div>
  );
}

// Accueil : grand titre, Commencer, et connexion pour retrouver ses données.
function Welcome({ onStart }) {
  const [login, setLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try { await cloud.sendLoginLink(email); setSent(true); setMsg('E-mail envoyé ! Tape ici le code reçu (regarde aussi dans les indésirables).'); } catch (e) { setMsg(e.message || 'Envoi impossible, réessaie.'); }
    setBusy(false);
  };
  const verify = async () => {
    setBusy(true);
    try {
      await cloud.verifyCode(email, code);
      const remote = await cloud.remoteInfo();
      if (remote) { setMsg('Connecté ! Récupération de tes données…'); await cloud.pull(); window.location.reload(); return; }
      setMsg('Connecté ! Pas encore de sauvegarde : crée ton profil, il sera sauvegardé.');
      setLogin(false);
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 20, display: 'flex', flexDirection: 'column', color: '#fff', overflow: 'auto',
      padding: 'calc(env(safe-area-inset-top) + 28px) 24px calc(env(safe-area-inset-bottom) + 28px)',
      background: 'radial-gradient(80% 50% at 85% 15%, color-mix(in srgb, var(--color-accent) 75%, transparent), transparent 65%), radial-gradient(70% 45% at 0% 70%, rgba(232,255,90,.18), transparent 70%), #0b0c10' }}>
      <div style={{ textAlign: 'center', fontFamily: 'Anton, sans-serif', letterSpacing: '0.18em', fontSize: 20 }}>GOAT TRAINING</div>
      <div style={{ flex: 1 }} />
      <h1 style={{ ...DISPLAY, fontSize: 'clamp(3.6rem, 19vw, 5.6rem)', color: '#fff' }}>
        Cours<br />comme<br />un <span style={{ color: '#E8FF5A' }}>goat</span>
      </h1>
      <p style={{ margin: '14px 0 28px', fontSize: 17, opacity: 0.85, lineHeight: 1.4 }}>Ton plan de course, ton renfo et tes autres sports, réunis dans un coach qui s'adapte à toi.</p>
      {!login ? (
        <>
          <button type="button" data-ms-press onClick={onStart} style={{ height: 60, borderRadius: 20, border: 'none', background: '#fff', color: '#111', font: 'inherit', fontWeight: 700, fontSize: 17, cursor: 'pointer' }}>Commencer</button>
          {cloud.cloudEnabled && (
            <button type="button" onClick={() => setLogin(true)} style={{ marginTop: 18, border: 'none', background: 'none', color: '#fff', font: 'inherit', fontWeight: 600, fontSize: 16, cursor: 'pointer' }}>Tu as déjà un compte ?</button>
          )}
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ton e-mail" aria-label="E-mail"
            style={{ height: 56, borderRadius: 18, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', padding: '0 18px', font: 'inherit', fontSize: 17 }} />
          {sent && (
            <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="Code reçu par e-mail" aria-label="Code"
              style={{ height: 56, borderRadius: 18, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', padding: '0 18px', font: 'inherit', fontSize: 22, letterSpacing: '0.3em' }} />
          )}
          <button type="button" data-ms-press disabled={busy || (sent ? code.length < 6 : !/.+@.+\..+/.test(email))} onClick={sent ? verify : send}
            style={{ height: 60, borderRadius: 20, border: 'none', background: '#fff', color: '#111', font: 'inherit', fontWeight: 700, fontSize: 17, cursor: 'pointer', opacity: busy || (sent ? code.length < 6 : !/.+@.+\..+/.test(email)) ? 0.5 : 1 }}>
            {busy ? '…' : sent ? 'Valider le code' : 'Recevoir mon code de connexion'}
          </button>
          {sent && <button type="button" onClick={() => { setSent(false); setCode(''); setMsg(''); }} style={{ border: 'none', background: 'none', color: '#fff', opacity: 0.8, font: 'inherit', cursor: 'pointer' }}>Renvoyer un e-mail</button>}
          {msg && <p style={{ margin: 0, opacity: 0.9 }}>{msg}</p>}
          <button type="button" onClick={() => setLogin(false)} style={{ border: 'none', background: 'none', color: '#fff', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Retour</button>
        </div>
      )}
    </div>
  );
}

function Days({ value, onChange }) {
  return (
    <SelectableCardGroup label="Jours disponibles" isLabelHidden type="multiple" value={value.map(String)}
      onChange={(v) => onChange(v.map(Number).sort((a, b) => a - b))}>
      {DAYS.map((d, i) => (
        <SelectableCard key={d} value={String(i)} label={d} padding={3}>
          <Text weight="semibold">{d}</Text>
        </SelectableCard>
      ))}
    </SelectableCardGroup>
  );
}

function DayChips({ label, value = [], onChange, isSingle }) {
  return (
    <VStack gap={2}>
      <Text weight="semibold">{label}</Text>
      <HStack gap={1.5} wrap="wrap">
        {DAYS.map((d, i) => {
          const on = isSingle ? value === i : value.includes(i);
          return (
            <button key={d} type="button" aria-pressed={on} onClick={() => onChange(isSingle ? (on ? null : i) : on ? value.filter((x) => x !== i) : [...value, i].sort((a, b) => a - b))}
              style={{ minWidth: 44, minHeight: 44, padding: '0 10px', borderRadius: 12, font: 'inherit', fontWeight: 600, cursor: 'pointer',
                border: on ? '2px solid var(--color-accent)' : '1px solid var(--color-border)', background: on ? 'color-mix(in srgb, var(--color-accent) 18%, transparent)' : 'transparent', color: 'var(--color-text-primary)' }}>
              {d}
            </button>
          );
        })}
      </HStack>
    </VStack>
  );
}

// Créneaux fixes des autres sports (basket : entraînements + match ; autre sport : jours et durée).
function Fixes({ answers, value = {}, onChange }) {
  const sports = answers.sports || [];
  const set = (sport, patch) => onChange({ ...value, [sport]: { ...(value[sport] || {}), ...patch } });
  const other = String(answers.autres?.sports || '').trim() || 'Autre sport';
  return (
    <VStack gap={5}>
      {sports.includes('basket') && (
        <Card padding={4}>
          <VStack gap={4}>
            <Text weight="semibold" size="lg">Basket</Text>
            <DayChips label="Entraînements" value={value.basket?.train || []} onChange={(v) => set('basket', { train: v })} />
            <DayChips label="Jour de match (facultatif)" isSingle value={value.basket?.match ?? null} onChange={(v) => set('basket', { match: v })} />
          </VStack>
        </Card>
      )}
      {sports.includes('autre') && (
        <Card padding={4}>
          <VStack gap={4}>
            <Text weight="semibold" size="lg">{other}</Text>
            <DayChips label="Jours" value={value.autre?.train || []} onChange={(v) => set('autre', { train: v })} />
            <Selector label="Durée habituelle" value={String(value.autre?.duration || 60)} onChange={(v) => set('autre', { duration: Number(v) })}
              options={[30, 45, 60, 90, 120].map((m) => ({ value: String(m), label: m < 60 ? `${m} min` : m === 60 ? '1 h' : m === 90 ? '1 h 30' : '2 h' }))} />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}

function Reference({ value, onChange }) {
  const r = value;
  const set = (patch) => onChange({ ...r, ...patch });
  const paces = computePaces(vdotFromAnswers({ reference: r }));
  return (
    <VStack gap={4}>
      <SegmentedControl value={r.kind} onChange={(v) => set({ kind: v })} layout="fill">
        <SegmentedControlItem value="aucune" label="Aucun" />
        <SegmentedControlItem value="chrono" label="Un chrono" />
        <SegmentedControlItem value="vma" label="Ma VMA" />
      </SegmentedControl>
      {r.kind === 'chrono' && (
        <HStack gap={3} vAlign="start">
          <Selector label="Distance" value={r.distance} onChange={(v) => set({ distance: v })}
            options={Object.entries(RACE_LABELS).map(([v, l]) => ({ value: v, label: l }))} />
          <TextInput label="Temps" placeholder="45:30 ou 1:52:00" value={r.time} onChange={(v) => set({ time: v })} />
        </HStack>
      )}
      {r.kind === 'vma' && (
        <TextInput label="VMA (km/h)" placeholder="15,5" inputMode="decimal" value={r.vma} onChange={(v) => set({ vma: v })} />
      )}
      {r.kind !== 'aucune' && (
        paces
          ? <Text color="secondary">{`VMA estimée ${String(paces.vma_kmh).replace('.', ',')} km/h · footing ${formatPace(paces.facile[0]).replace('/km', '')}–${formatPace(paces.facile[1])}`}</Text>
          : <Text type="supporting" color="secondary">{r.kind === 'chrono' ? 'Format : minutes:secondes, ou heures:minutes:secondes.' : 'Entre 8 et 26 km/h.'}</Text>
      )}
    </VStack>
  );
}

function Summary({ answers, target, setTarget, goals }) {
  const level = computeLevel(answers);
  const paces = computePaces(vdotFromAnswers(answers));
  const rec = recommendedFeatures(answers, level);
  const races = goals.filter((g) => g.date >= new Date().toISOString().slice(0, 10));
  return (
    <VStack gap={4}>
      <Card padding={5}>
        <VStack gap={2}>
          <Text type="supporting" color="secondary">Ton profil</Text>
          <Heading level={2}>{`Coureur ${LEVELS[level].label.toLowerCase()}`}</Heading>
          <Text color="secondary">{LEVELS[level].text}</Text>
        </VStack>
      </Card>
      {paces && (
        <Card padding={5}>
          <VStack gap={3}>
            <Text weight="semibold">Tes allures</Text>
            {[
              ['Footing', `${formatPace(paces.facile[0]).replace('/km', '')}–${formatPace(paces.facile[1])}`],
              ['Seuil', formatPace(paces.seuil)],
              ['Allure 10 km', formatPace(paces['10k'])],
              ['VMA', `${formatPace(paces.vma)} · ${String(paces.vma_kmh).replace('.', ',')} km/h`],
            ].map(([k, v]) => (
              <HStack key={k} hAlign="between"><Text color="secondary">{k}</Text><Text weight="semibold" hasTabularNumbers>{v}</Text></HStack>
            ))}
            <Text type="supporting" color="secondary">{`Temps possibles : 10 km en ${formatTime(paces.predictions['10k'])}, semi en ${formatTime(paces.predictions.semi)}.`}</Text>
          </VStack>
        </Card>
      )}
      {answers.mode === 'auto' && (
        <Card padding={5}>
          <VStack gap={3}>
            <Text weight="semibold">Ton programme</Text>
            <Selector label="Préparer" value={target.type} onChange={(v) => setTarget({ ...target, type: v })}
              options={Object.entries(TARGETS).map(([v, t]) => ({ value: v, label: t.label }))} />
            {races.length > 0 && (
              <Selector label="Pour la course" value={target.goal_id || ''} onChange={(id) => {
                const g = races.find((x) => x.id === id);
                setTarget(g ? { ...target, goal_id: g.id, date: g.date, name: g.name } : { ...target, goal_id: null });
              }} options={[{ value: '', label: 'Aucune en particulier' }, ...races.map((g) => ({ value: g.id, label: g.name }))]} />
            )}
            {target.type !== 'forme' && !target.goal_id && (
              <DateInput label="Date de la course (facultatif)" value={target.date || ''} onChange={(v) => setTarget({ ...target, date: v || null })} />
            )}
            <Text type="supporting" color="secondary">{`${answers.frequence} séances par semaine, ${target.date ? 'jusqu\'au jour J' : `sur ${TARGETS[target.type].weeks} semaines`}.`}</Text>
          </VStack>
        </Card>
      )}
      <Card padding={5}>
        <VStack gap={2}>
          <Text weight="semibold">Ce qu'on active pour toi</Text>
          {FEATURES.filter((f) => rec[f.id]).map((f) => <Text key={f.id} color="secondary">{`✓ ${f.label}`}</Text>)}
          <Text type="supporting" color="secondary">Tout se change ensuite dans Moi → Fonctionnalités.</Text>
        </VStack>
      </Card>
    </VStack>
  );
}

export function Onboarding({ initial, goals = [], onFinish, onSkip }) {
  const [answers, setAnswers] = useState({ ...EMPTY_ANSWERS, ...(initial || {}), autres: { ...(initial?.autres || {}) } });
  const [step, setStep] = useState(0);
  const [welcome, setWelcome] = useState(!initial);
  const firstRace = goals.filter((g) => g.date >= new Date().toISOString().slice(0, 10) && g.priority !== 'C').sort((a, b) => a.date.localeCompare(b.date))[0];
  const [target, setTarget] = useState(null);
  const QS = visibleQuestions(answers);
  const total = QS.length;
  const isSummary = step >= total;
  const q = QS[step];
  const set = (v) => setAnswers({ ...answers, [q.id]: v });
  const tgt = target || { type: defaultTarget(answers), ...(firstRace ? { goal_id: firstRace.id, date: firstRace.date, name: firstRace.name } : {}) };
  const next = () => { setStep(step + 1); window.scrollTo?.(0, 0); };
  const hello = answers.prenom && q?.id === 'objectif' ? `Salut ${answers.prenom} 👋, ` : '';

  if (welcome) return <Welcome onStart={() => setWelcome(false)} />;
  return (
    <div data-noswipe="" style={{ paddingBottom: 96 }}><VStack gap={5}>
      <HStack gap={3} vAlign="center">
        <button type="button" aria-label="Retour" style={{ ...SQUARE, visibility: step > 0 || initial ? 'visible' : 'hidden' }}
          onClick={() => (step > 0 ? setStep(step - 1) : onSkip())}><ChevronLeft size={22} /></button>
        <PhaseBar QS={QS} step={step} />
        <Button label={initial ? 'Annuler' : 'Plus tard'} variant="ghost" size="sm" onClick={onSkip} />
      </HStack>
      {isSummary ? (
        <>
          <HStack gap={2} vAlign="center">
            <Icon icon={Sparkles} color="accent" />
            <Heading level={1}>{answers.prenom ? `C'est prêt, ${answers.prenom}` : 'C\'est prêt'}</Heading>
          </HStack>
          <Summary answers={answers} target={tgt} setTarget={setTarget} goals={goals} />
        </>
      ) : q.type === 'hero' ? (
        <Hero objectif={answers.objectif} />
      ) : (
        <>
          <VStack gap={2}>
            <Heading level={1}>{hello ? `${hello}${q.title.charAt(0).toLowerCase()}${q.title.slice(1)}` : q.title}</Heading>
            {q.help && <Text color="secondary">{q.help}</Text>}
          </VStack>
          {q.type === 'text' && <TextInput label="Prénom" value={answers[q.id]} onChange={set} autoComplete="given-name" />}
          {q.type === 'single' && <Options q={q} value={answers[q.id]} onChange={(v) => { set(v); }} />}
          {q.type === 'multi' && <Options q={q} type="multiple" value={answers[q.id] || []} onChange={set} />}
          {q.type === 'days' && <Days value={answers.jours || []} onChange={set} />}
          {q.type === 'reference' && <Reference value={answers.reference} onChange={set} />}
          {q.type === 'fixes' && <Fixes answers={answers} value={answers.fixes} onChange={set} />}
          {hasOther(q, answers) && (
            <TextInput label="Précise" placeholder="Dis-nous en quelques mots" value={answers.autres?.[q.id] || ''}
              onChange={(v) => setAnswers({ ...answers, autres: { ...(answers.autres || {}), [q.id]: v } })} />
          )}
        </>
      )}
    </VStack>
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 10, padding: '14px 16px calc(env(safe-area-inset-bottom) + 14px)',
        background: 'linear-gradient(to top, var(--color-background-body) 70%, transparent)' }}>
        <div style={{ maxWidth: '40rem', margin: '0 auto' }}>
          {(() => {
            const ok = isSummary || isAnswered(q, answers);
            const label = isSummary ? 'C\'est parti' : q.type === 'hero' ? 'Démarrer' : step === total - 1 ? 'Voir mon profil' : 'Continuer';
            return (
              <button type="button" data-ms-press disabled={!ok} onClick={() => (isSummary ? onFinish(answers, tgt) : next())}
                style={{ width: '100%', height: 60, borderRadius: 20, border: 'none', font: 'inherit', fontWeight: 700, fontSize: 17, cursor: ok ? 'pointer' : 'default',
                  background: ok ? 'var(--color-text-primary)' : 'var(--color-background-muted)', color: ok ? 'var(--color-background-body)' : 'var(--color-text-secondary)', transition: 'background .2s' }}>
                {label}
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
