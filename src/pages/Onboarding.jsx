// Questionnaire de profil : une question par écran, puis le bilan.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { SelectableCardGroup } from '@astryxdesign/core/SelectableCardGroup';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ArrowLeft, Sparkles } from 'lucide-react';
import {
  visibleQuestions, EMPTY_ANSWERS, DAYS, isAnswered, hasOther, computeLevel, LEVELS, vdotFromAnswers, computePaces,
  formatPace, formatTime, RACE_LABELS, recommendedFeatures, FEATURES, defaultTarget,
} from '../lib/profile.js';
import { TARGETS } from '../lib/program.js';

function Options({ q, value, onChange, type = 'single' }) {
  return (
    <SelectableCardGroup label={q.title} isLabelHidden type={type} value={value} onChange={onChange} orientation="vertical">
      {q.options.map((o) => (
        <SelectableCard key={o.value} value={o.value} label={o.label} padding={4}>
          <VStack gap={1}>
            <Text weight="semibold">{o.label}</Text>
            {o.hint && <Text type="supporting" color="secondary">{o.hint}</Text>}
          </VStack>
        </SelectableCard>
      ))}
    </SelectableCardGroup>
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
  const firstRace = goals.filter((g) => g.date >= new Date().toISOString().slice(0, 10) && g.priority !== 'C').sort((a, b) => a.date.localeCompare(b.date))[0];
  const [target, setTarget] = useState(null);
  const QS = visibleQuestions(answers);
  const total = QS.length;
  const isSummary = step >= total;
  const q = QS[step];
  const set = (v) => setAnswers({ ...answers, [q.id]: v });
  const tgt = target || { type: defaultTarget(answers), ...(firstRace ? { goal_id: firstRace.id, date: firstRace.date, name: firstRace.name } : {}) };

  return (
    <div data-noswipe=""><VStack gap={5}>
      <HStack hAlign="between" vAlign="center">
        {step > 0
          ? <Button label="Retour" variant="ghost" icon={<Icon icon={ArrowLeft} />} onClick={() => setStep(step - 1)} />
          : <span />}
        <Button label={initial ? 'Annuler' : 'Plus tard'} variant="ghost" onClick={onSkip} />
      </HStack>
      <ProgressBar label={isSummary ? 'Terminé' : `Question ${step + 1} sur ${total}`} value={step} max={total} />
      {isSummary ? (
        <>
          <HStack gap={2} vAlign="center">
            <Icon icon={Sparkles} color="accent" />
            <Heading level={1}>{answers.prenom ? `C'est prêt, ${answers.prenom}` : 'C\'est prêt'}</Heading>
          </HStack>
          <Summary answers={answers} target={tgt} setTarget={setTarget} goals={goals} />
          <Button label="C'est parti" variant="primary" size="lg" onClick={() => onFinish(answers, tgt)} />
        </>
      ) : (
        <>
          <VStack gap={2}>
            <Heading level={1}>{q.title}</Heading>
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
          <Button label={step === total - 1 ? 'Voir mon profil' : 'Suivant'} variant="primary" size="lg"
            isDisabled={!isAnswered(q, answers)} onClick={() => setStep(step + 1)} />
        </>
      )}
    </VStack></div>
  );
}
