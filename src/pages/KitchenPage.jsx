// Cuisine : le menu du jour selon tes séances, l'assiette à ajuster, les recettes et la liste de courses.
import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, Shuffle, Plus, BookOpen, ShoppingCart, Copy, RotateCcw, Check, X, IceCream, Clock, Flame, Beef, Package, UtensilsCrossed, Flag, Footprints, Timer, FlaskConical, Zap } from 'lucide-react';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { Plate, PlateLegend } from '../ui/Plate.jsx';
import { Chips } from '../ui/Chips.jsx';
import { showToast } from '../ui/Toast.jsx';
import { FuelDialog, FuelRecipe } from '../ui/Coach.jsx';
import { Bottle, FoodArt } from '../ui/FuelArt.jsx';
import { fuelPlan, fuelShopping, upcomingFuel, RECIPES as FUEL_RECIPES } from '../lib/fuel.js';
import { weekDays } from '../lib/hybrid.js';
import { addDays, diffDays, formatDay, formatDuration, startOfWeek, today as todayFn } from '../lib/dates.js';
import {
  CATS, RECIPES, PRODUCTS, RAYONS, DESSERTS, LEVELS, MEALS, BATCHES, food, recipe, dayContext, dayMenu, dayTotals, dayTargets,
  shoppingList, groupByRayon, listText, searchRecipes, candidates,
} from '../lib/kitchen.js';

const DOW = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const LEVEL_COLOR = { repos: '#7AA7E0', leger: '#4CAF6A', modere: '#E8A23A', dur: '#E0605A' };
const euro = (v) => `${v.toFixed(2).replace('.', ',')} €`;
const EMPTY = { days: {}, batch: {}, list: { checked: {}, extra: [], recipes: [], span: 7 }, pantry: [] };

export function KitchenPage({ kitchen, saveKitchen, program, profile, sessions, planning, features, onBack, goals = [], initialTab = 'jour' }) {
  const k = { ...EMPTY, ...(kitchen || {}), list: { ...EMPTY.list, ...(kitchen?.list || {}) } };
  const t = todayFn();
  const [tab, setTab] = useState(initialTab);
  const [date, setDate] = useState(t);
  const [open, setOpen] = useState(null);
  const save = (patch) => saveKitchen({ ...k, ...patch });

  // Deux semaines de séances (cette semaine et la suivante) pour lire chaque jour et son lendemain.
  const monday = startOfWeek(t);
  const days = useMemo(() => {
    const opts = { program: features.programme ? program : null, profile, sessions, today: t, planning };
    return [...weekDays({ ...opts, monday }), ...weekDays({ ...opts, monday: addDays(monday, 7) })];
  }, [program, profile, sessions, planning, monday, t, features.programme]);
  const strip = Array.from({ length: 7 }, (_, i) => addDays(t, i));

  const batchFor = (d) => {
    const dow = (new Date(`${d}T12:00`).getDay() + 6) % 7;
    return dow <= 4 ? k.batch[startOfWeek(d)] || null : null;
  };
  const menuFor = (d) => dayMenu(dayContext(days, d), k.days[d], batchFor(d));
  const ctx = dayContext(days, date);
  const menu = menuFor(date);
  const lv = LEVELS[ctx.level];

  const setMeal = (d, meal, patch) => {
    const day = k.days[d] || {};
    const cur = day.meals?.[meal] || {};
    const next = { ...cur, ...patch };
    save({ days: { ...k.days, [d]: { ...day, meals: { ...(day.meals || {}), [meal]: next } } } });
  };
  const resetMeal = (d, meal) => {
    const day = k.days[d] || {};
    const meals = { ...(day.meals || {}) };
    delete meals[meal];
    save({ days: { ...k.days, [d]: { ...day, meals } } });
  };

  return (
    <VStack gap={4}>
      <HStack gap={2} vAlign="center">
        <Button label="Retour" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} />
      </HStack>
      <Heading level={1}>Cuisine</Heading>
      <SegmentedControl value={tab} onChange={setTab} layout="fill">
        <SegmentedControlItem value="jour" label="Assiette" />
        <SegmentedControlItem value="recettes" label="Recettes" />
        <SegmentedControlItem value="ravitos" label="Ravitos" />
        <SegmentedControlItem value="courses" label="Courses" />
      </SegmentedControl>

      {tab === 'jour' && (
        <VStack gap={4}>
          <DayStrip dates={strip} value={date} onChange={setDate} days={days} />
          <DayHeader ctx={ctx} lv={lv} menu={menu} weight={k.weight} onWeight={(w) => save({ weight: w })} />
          {menu.map((m) => (
            <MealCard key={m.meal} m={m} ctx={ctx} isBatch={m.meal === 'midi' && batchFor(date) === m.recipe.id && !k.days[date]?.meals?.midi?.recipe}
              onToggle={(name) => {
                const s = k.days[date]?.meals?.[m.meal] || {};
                const removed = new Set(s.removed || []);
                if (removed.has(name)) removed.delete(name); else removed.add(name);
                setMeal(date, m.meal, { recipe: s.recipe || m.recipe.id, removed: [...removed] });
              }}
              onRemoveAdded={(name) => {
                const s = k.days[date]?.meals?.[m.meal] || {};
                setMeal(date, m.meal, { recipe: s.recipe || m.recipe.id, added: (s.added || []).filter((x) => x !== name) });
              }}
              onAdd={() => setOpen({ kind: 'food', meal: m.meal })}
              onDessert={() => setOpen({ kind: 'dessert', meal: m.meal })}
              onShuffle={() => {
                const s = k.days[date]?.meals?.[m.meal] || {};
                setMeal(date, m.meal, { recipe: null, removed: [], added: s.added || [], shuffle: (s.shuffle || 0) + 1 });
              }}
              onChoose={() => setOpen({ kind: 'choose', meal: m.meal })}
              onRecipe={() => setOpen({ kind: 'recipe', id: m.recipe.id })}
              onReset={() => resetMeal(date, m.meal)}
            />
          ))}
          <Text type="supporting" color="secondary">Calories et protéines estimées, pour te repérer. Les parts de l'assiette suivent « l'assiette de l'athlète » : plus de féculents les grosses journées, plus de légumes les jours calmes.</Text>
        </VStack>
      )}

      {tab === 'recettes' && <RecipesTab onOpen={(id) => setOpen({ kind: 'recipe', id })} />}

      {tab === 'ravitos' && (
        <FuelTab items={upcomingFuel({ days, goals, profile, today: t })} t={t} onList={(key, p) => {
          // Même sortie ajoutée deux fois : on remplace, on ne double pas.
          const buy = fuelShopping(p).map((x) => ({ ...x, fuel: key }));
          const names = new Set(buy.map((x) => x.name));
          const checked = Object.fromEntries(Object.entries(k.list.checked || {}).filter(([n]) => !names.has(n)));
          save({ pantry: k.pantry.filter((n) => !names.has(n)), list: { ...k.list, checked, extra: [...k.list.extra.filter((e) => e.fuel !== key), ...buy] } });
          showToast({ text: 'Ravitos ajoutés à ta liste de courses' });
        }} />
      )}

      {tab === 'courses' && (
        <ShoppingTab k={k} save={save} menuFor={menuFor} batchFor={batchFor} t={t} onAddProduct={() => setOpen({ kind: 'product' })} onOpenRecipe={(id) => setOpen({ kind: 'recipe', id })} />
      )}

      {open?.kind === 'food' && (
        <FoodPicker onClose={() => setOpen(null)} onPick={(name) => {
          const s = k.days[date]?.meals?.[open.meal] || {};
          const m = menu.find((x) => x.meal === open.meal);
          setMeal(date, open.meal, { recipe: s.recipe || m.recipe.id, added: [...new Set([...(s.added || []), name])] });
          setOpen(null);
        }} />
      )}
      {open?.kind === 'product' && (
        <FoodPicker title="Ajouter à la liste" onClose={() => setOpen(null)} onPick={(name) => {
          const p = PRODUCTS.find((x) => x.name === name);
          if (!k.list.extra.some((e) => e.name === name)) save({ list: { ...k.list, extra: [...k.list.extra, { name, rayon: p?.rayon || 'Épicerie', price: p?.price || 0 }] } });
          showToast({ text: `${name} ajouté à la liste` });
        }} />
      )}
      {open?.kind === 'dessert' && (
        <DessertPicker value={k.days[date]?.meals?.[open.meal]?.dessert} onClose={() => setOpen(null)} onPick={(id) => {
          const s = k.days[date]?.meals?.[open.meal] || {};
          const m = menu.find((x) => x.meal === open.meal);
          setMeal(date, open.meal, { recipe: s.recipe || m.recipe.id, dessert: id });
          setOpen(null);
        }} />
      )}
      {open?.kind === 'choose' && (
        <RecipeChooser meal={open.meal} ctx={ctx} onClose={() => setOpen(null)} onPick={(id) => { setMeal(date, open.meal, { recipe: id, removed: [], added: [] }); setOpen(null); }} />
      )}
      {open?.kind === 'recipe' && (
        <RecipeDialog r={recipe(open.id)} onClose={() => setOpen(null)}
          onMenu={(meal) => { setMeal(date, meal, { recipe: open.id, removed: [], added: [] }); setOpen(null); setTab('jour'); showToast({ text: 'Ajouté au menu' }); }}
          onList={() => {
            if (!k.list.recipes.includes(open.id)) save({ list: { ...k.list, recipes: [...k.list.recipes, open.id] } });
            showToast({ text: 'Ingrédients ajoutés à la liste de courses' });
          }}
          onBatch={recipe(open.id)?.cat === 'batch' ? () => { save({ batch: { ...k.batch, [startOfWeek(date)]: open.id } }); setOpen(null); showToast({ text: 'Batch de la semaine choisi : tes 5 midis sont prêts' }); } : null}
        />
      )}
    </VStack>
  );
}

function DayStrip({ dates, value, onChange, days }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
      {dates.map((d, i) => {
        const on = d === value;
        const lvl = dayContext(days, d).level;
        const dow = DOW[(new Date(`${d}T12:00`).getDay() + 6) % 7];
        return (
          <button key={d} type="button" onClick={() => onChange(d)} aria-pressed={on} aria-label={`${dow} ${d.slice(8)} : ${LEVELS[lvl].label}`}
            style={{ all: 'unset', cursor: 'pointer', textAlign: 'center', padding: '8px 0', borderRadius: 14, border: on ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
              background: on ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)' : 'transparent' }}>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{i === 0 ? 'auj.' : dow}</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{Number(d.slice(8))}</div>
            <div style={{ width: 8, height: 8, borderRadius: 8, background: LEVEL_COLOR[lvl], margin: '4px auto 0' }} />
          </button>
        );
      })}
    </div>
  );
}

function DayHeader({ ctx, lv, menu, weight, onWeight }) {
  const [edit, setEdit] = useState(false);
  const tot = dayTotals(menu);
  const goal = dayTargets(ctx.level, weight);
  const sessions = ctx.items.filter((x) => x.state !== 'sautee');
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <span style={{ width: 12, height: 12, borderRadius: 12, background: LEVEL_COLOR[ctx.level] }} />
          <Text weight="semibold" size="lg">{lv.label}</Text>
        </HStack>
        <Text color="secondary">{sessions.length ? sessions.map((s) => `${s.title}${s.duration ? ` ${s.duration} min` : ''}`).join(' · ') : 'Pas de séance prévue.'}{ctx.tomorrowBig ? ' Grosse séance demain.' : ''}</Text>
        <Text>{lv.tip}</Text>
        <PlateLegend ratios={lv.plate} />
        <HStack gap={4} wrap="wrap">
          <Gauge label="Calories" value={tot.kcal} goal={goal.kcal} unit="kcal" color="#E8A23A" />
          <Gauge label="Protéines" value={tot.prot} goal={goal.prot} unit="g" color="#E0605A" />
        </HStack>
        {edit ? (
          <HStack gap={2} vAlign="end">
            <NumberInput label="Ton poids (kg)" value={weight || 70} onChange={(v) => onWeight(v)} min={35} max={150} />
            <Button label="OK" onClick={() => setEdit(false)} />
          </HStack>
        ) : (
          <button type="button" onClick={() => setEdit(true)} style={{ all: 'unset', cursor: 'pointer', fontSize: 13, color: 'var(--color-text-secondary)', textDecoration: 'underline' }}>
            {`Repères calculés pour ${weight || 70} kg : modifier`}
          </button>
        )}
      </VStack>
    </Card>
  );
}

function Gauge({ label, value, goal, unit, color }) {
  const r = Math.min(1, value / (goal || 1));
  return (
    <VStack gap={1} style={{ flex: 1, minWidth: 130 }}>
      <HStack hAlign="between"><Text size="sm" color="secondary">{label}</Text><Text size="sm" weight="semibold" hasTabularNumbers>{`≈ ${value} / ${goal} ${unit}`}</Text></HStack>
      <div style={{ height: 8, borderRadius: 8, background: 'var(--color-background-muted)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${r * 100}%`, background: color, borderRadius: 8, transition: 'width .3s' }} />
      </div>
    </VStack>
  );
}

const chip = (on, color) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 38, padding: '0 12px', borderRadius: 12, font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer',
  border: on ? `1.5px solid ${color}` : '1px dashed var(--color-border)', background: on ? `color-mix(in srgb, ${color} 14%, transparent)` : 'transparent',
  color: on ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
});

function MealCard({ m, ctx, isBatch, onToggle, onRemoveAdded, onAdd, onDessert, onShuffle, onChoose, onRecipe, onReset }) {
  const bowl = m.meal === 'pdj' || m.meal === 'collation';
  const visible = m.items.filter((i) => i.group !== 'cond');
  const seasoning = m.items.filter((i) => i.group === 'cond' && !i.off);
  const missing = bowl ? [] : ['leg', 'prot', 'fec'].filter((g) => !visible.some((i) => i.group === g && !i.off));
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="start" gap={2}>
          <VStack gap={0.5} style={{ minWidth: 0 }}>
            <Text size="sm" weight="semibold" color="secondary">{m.label.toUpperCase()}{isBatch ? ' · BATCH' : ''}</Text>
            <button type="button" onClick={onRecipe} style={{ all: 'unset', cursor: 'pointer', fontWeight: 700, fontSize: 17, lineHeight: 1.25 }}>{m.recipe.name}</button>
            <Text size="sm" color="secondary">{`${m.recipe.min} min · ≈ ${m.kcal} kcal · ${m.prot} g de protéines`}</Text>
          </VStack>
          <Button label="Autre idée" variant="ghost" size="sm" icon={<Icon icon={Shuffle} />} isIconOnly onClick={onShuffle} />
        </HStack>
        {m.why && <Text size="sm">{m.why}</Text>}
        <Plate items={m.items} ratios={LEVELS[ctx.level].plate} dessert={m.dessert} bowl={bowl} size={bowl ? 150 : 190} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {visible.map((i) => (
            <button key={`${i.name}-${i.added ? 'a' : 'b'}`} type="button" onClick={() => (i.added ? onRemoveAdded(i.name) : onToggle(i.name))} aria-pressed={!i.off}
              aria-label={i.added ? `Retirer ${i.name}` : i.off ? `Remettre ${i.name}` : `Je n'ai pas de ${i.name}`} style={chip(!i.off, i.added ? '#4CAF6A' : 'var(--color-accent)')}>
              <span aria-hidden="true">{i.emoji}</span>
              <span style={{ textDecoration: i.off ? 'line-through' : 'none' }}>{i.name}</span>
              {i.added && <X size={14} aria-hidden="true" />}
            </button>
          ))}
          {m.dessert && (
            <button type="button" onClick={onDessert} style={chip(true, '#E86FA0')}><span aria-hidden="true">{m.dessert.emoji}</span>{m.dessert.name}</button>
          )}
        </div>
        {seasoning.length > 0 && <Text size="xsm" color="secondary">{`Assaisonnement : ${seasoning.map((s) => s.name.toLowerCase()).join(', ')}`}</Text>}
        {missing.length > 0 && <Text size="sm" color="secondary">{`Il manque ${missing.map((g) => ({ leg: 'des légumes', prot: 'des protéines', fec: 'des féculents' })[g]).join(' et ')} : ajoute ce que tu as.`}</Text>}
        <Text size="xsm" color="secondary">Touche un aliment si tu n'en as pas.</Text>
        <HStack gap={2} wrap="wrap">
          <Button label="Aliment" size="sm" icon={<Icon icon={Plus} />} onClick={onAdd} />
          {!m.dessert && m.meal !== 'collation' && <Button label="Dessert" size="sm" icon={<Icon icon={IceCream} />} onClick={onDessert} />}
          <Button label="Choisir" size="sm" variant="ghost" icon={<Icon icon={BookOpen} />} onClick={onChoose} />
          {m.changed && <Button label="Revenir à la proposition" size="sm" variant="ghost" icon={<Icon icon={RotateCcw} />} onClick={onReset} />}
        </HStack>
      </VStack>
    </Card>
  );
}

function FoodPicker({ onPick, onClose, title = 'Ajouter un aliment' }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => food(p.name).group !== 'cond' || title !== 'Ajouter un aliment').filter((p) => !s || p.name.toLowerCase().includes(s));
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={title} />
      <VStack gap={3} padding={4}>
        <TextInput label="Chercher" value={q} onChange={setQ} placeholder="Ex. riz, œufs, tomates" />
        {groupByRayon(list.map((p) => ({ ...p, key: p.name }))).sort((a, b) => RAYONS.indexOf(a.rayon) - RAYONS.indexOf(b.rayon)).map((g) => (
          <VStack key={g.rayon} gap={1.5}>
            <Text size="sm" weight="semibold" color="secondary">{g.rayon}</Text>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {g.items.map((p) => {
                const f = food(p.name);
                return (
                  <button key={p.name} type="button" onClick={() => onPick(p.name)} style={chip(true, 'var(--color-border)')}>
                    <span aria-hidden="true">{f.emoji}</span>{p.name}{f.portion ? <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>{f.portion}</span> : null}
                  </button>
                );
              })}
            </div>
          </VStack>
        ))}
      </VStack>
    </Dialog>
  );
}

function DessertPicker({ value, onPick, onClose }) {
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(28rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Un petit dessert" />
      <VStack gap={2} padding={4}>
        {DESSERTS.map((d) => (
          <button key={d.id} type="button" onClick={() => onPick(d.id)} aria-pressed={value === d.id}
            style={{ ...chip(value === d.id, '#E86FA0'), minHeight: 52, justifyContent: 'space-between', width: '100%', boxSizing: 'border-box', border: value === d.id ? '1.5px solid #E86FA0' : '1px solid var(--color-border)' }}>
            <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}><span style={{ fontSize: 24 }} aria-hidden="true">{d.emoji}</span>{d.name}</span>
            <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>{`≈ ${d.kcal} kcal`}</span>
          </button>
        ))}
        {value && <HStack><Button label="Sans dessert" variant="ghost" onClick={() => onPick(null)} /></HStack>}
      </VStack>
    </Dialog>
  );
}

function RecipeRow({ r, onClick, aside }) {
  const emojis = [...new Set(r.ing.map((i) => food(i.name)).filter((f) => f.group !== 'cond').map((f) => f.emoji))].slice(0, 4).join('');
  return (
    <button type="button" onClick={onClick} style={{ all: 'unset', cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center', padding: '12px 14px', borderRadius: 16, border: '1px solid var(--color-border)' }}>
      <span style={{ fontSize: 22, minWidth: 64, letterSpacing: -4 }} aria-hidden="true">{emojis}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 650 }}>{r.name}</span>
        <span style={{ display: 'block', fontSize: 13, color: 'var(--color-text-secondary)' }}>{`${r.min} min · ${r.kcal} kcal · ${r.prot} g prot.${r.portions > 1 ? ` · ${r.portions} portions` : ''}`}</span>
      </span>
      {aside}
    </button>
  );
}

function RecipesTab({ onOpen }) {
  const [cat, setCat] = useState(null);
  const [q, setQ] = useState('');
  const list = searchRecipes(q, cat);
  return (
    <VStack gap={3}>
      <TextInput label="Chercher une recette ou un ingrédient" value={q} onChange={setQ} placeholder="Ex. poulet, avoine, wok" />
      <Chips options={Object.entries(CATS).map(([value, c]) => ({ value, label: c.label }))} value={cat} onChange={setCat} />
      <Text size="sm" color="secondary">{`${list.length} recette${list.length > 1 ? 's' : ''}`}</Text>
      {list.map((r) => <RecipeRow key={r.id} r={r} onClick={() => onOpen(r.id)} />)}
    </VStack>
  );
}

function RecipeChooser({ meal, ctx, onPick, onClose }) {
  const good = new Set(candidates(meal, ctx).map((r) => r.id));
  const cats = meal === 'pdj' ? ['pdj'] : meal === 'collation' ? ['collation'] : ['lunch', 'diner', 'batch'];
  const list = RECIPES.filter((r) => cats.includes(r.cat)).sort((a, b) => Number(good.has(b.id)) - Number(good.has(a.id)));
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Choisir une recette" />
      <VStack gap={2} padding={4}>
        {list.map((r) => (
          <RecipeRow key={r.id} r={r} onClick={() => onPick(r.id)} aside={good.has(r.id) ? <Text size="xsm" weight="semibold" style={{ color: '#4CAF6A' }}>idéal</Text> : null} />
        ))}
      </VStack>
    </Dialog>
  );
}

function RecipeDialog({ r, onClose, onMenu, onList, onBatch }) {
  const [where, setWhere] = useState(r.cat === 'pdj' ? 'pdj' : r.cat === 'collation' ? 'collation' : 'soir');
  if (!r) return null;
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={r.name} />
      <VStack gap={4} padding={4}>
        <HStack gap={3} wrap="wrap">
          <Fact icon={Clock} text={`${r.min} min`} />
          <Fact icon={Flame} text={`${r.kcal} kcal`} />
          <Fact icon={Beef} text={`${r.prot} g prot.`} />
          {r.portions > 1 && <Fact icon={Package} text={`${r.portions} portions`} />}
        </HStack>
        <Text size="sm" color="secondary">{r.tags.join(' · ')}</Text>
        <VStack gap={1.5}>
          <Text weight="semibold">Ingrédients</Text>
          {r.ing.map((i) => (
            <HStack key={i.name} gap={2} vAlign="center">
              <span style={{ width: 28, fontSize: 20 }} aria-hidden="true">{food(i.name).emoji}</span>
              <Text style={{ flex: 1 }}>{i.name}</Text>
              <Text color="secondary" hasTabularNumbers>{`${String(i.qty).replace('.', ',')} ${i.unit}`}</Text>
            </HStack>
          ))}
        </VStack>
        <VStack gap={1.5}>
          <Text weight="semibold">Étapes</Text>
          {r.steps.map((s, n) => (
            <HStack key={n} gap={2} vAlign="start">
              <span style={{ width: 24, height: 24, borderRadius: 24, flexShrink: 0, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, background: 'var(--color-background-muted)' }}>{n + 1}</span>
              <Text>{s}</Text>
            </HStack>
          ))}
        </VStack>
        {r.variants.length > 0 && (
          <VStack gap={1}>
            <Text weight="semibold">Variantes</Text>
            {r.variants.map((v) => <Text key={v} size="sm" color="secondary">{`• ${v}`}</Text>)}
          </VStack>
        )}
        <VStack gap={2}>
          <Chips label="Mettre au menu" options={MEALS.map((m) => ({ value: m.key, label: m.label }))} value={where} onChange={(v) => v && setWhere(v)} />
          <HStack gap={2} wrap="wrap">
            <Button label="Au menu du jour choisi" variant="primary" icon={<Icon icon={Check} />} onClick={() => onMenu(where)} />
            <Button label="À la liste de courses" icon={<Icon icon={ShoppingCart} />} onClick={onList} />
            {onBatch && <Button label="Batch de la semaine" icon={<Icon icon={Package} />} onClick={onBatch} />}
          </HStack>
        </VStack>
      </VStack>
    </Dialog>
  );
}

function Fact({ icon, text }) {
  return <HStack gap={1} vAlign="center"><Icon icon={icon} size="sm" color="secondary" /><Text size="sm" weight="semibold">{text}</Text></HStack>;
}

function ShoppingTab({ k, save, menuFor, batchFor, t, onAddProduct, onOpenRecipe }) {
  const span = k.list.span || 7;
  const dates = Array.from({ length: span }, (_, i) => addDays(t, i));
  const menus = [];
  const batches = new Set();
  for (const d of dates) {
    for (const m of menuFor(d)) {
      const b = batchFor(d);
      if (m.meal === 'midi' && b === m.recipe.id && !k.days[d]?.meals?.midi?.recipe) { batches.add(b); continue; }
      menus.push(m);
    }
  }
  const recipes = [...new Set([...batches, ...k.list.recipes])];
  const items = shoppingList({ menus, recipes, extra: k.list.extra, pantry: k.pantry });
  const checked = k.list.checked || {};
  const left = items.filter((i) => !checked[i.key]);
  const total = left.reduce((a, i) => a + (i.price || 0), 0);
  const setList = (patch) => save({ list: { ...k.list, ...patch } });
  const weekBatch = k.batch[startOfWeek(t)];

  const copy = async () => {
    const text = `Courses (${span} jours)\n\n${listText(items, checked)}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Liste de courses', text });
      else { await navigator.clipboard.writeText(text); showToast({ text: 'Liste copiée' }); }
    } catch { /* partage annulé */ }
  };

  return (
    <VStack gap={4}>
      <Card padding={4}>
        <VStack gap={3}>
          <Chips label="Pour combien de jours ?" options={[{ value: 3, label: '3 jours' }, { value: 5, label: '5 jours' }, { value: 7, label: 'La semaine' }]} value={span} onChange={(v) => v && setList({ span: v })} />
          <HStack hAlign="between" vAlign="center">
            <Text>{`${left.length} article${left.length > 1 ? 's' : ''} à prendre`}</Text>
            <Text weight="semibold" hasTabularNumbers>{`≈ ${euro(total)}`}</Text>
          </HStack>
          <HStack gap={2} wrap="wrap">
            <Button label="Envoyer la liste" variant="primary" icon={<Icon icon={Copy} />} onClick={copy} />
            <Button label="Produit" icon={<Icon icon={Plus} />} onClick={onAddProduct} />
            {Object.keys(checked).length > 0 && <Button label="Tout décocher" variant="ghost" onClick={() => setList({ checked: {} })} />}
          </HStack>
        </VStack>
      </Card>

      <Card padding={4}>
        <VStack gap={2}>
          <Text weight="semibold">Batch de la semaine</Text>
          {weekBatch ? (
            <HStack gap={2} vAlign="center" hAlign="between">
              <button type="button" onClick={() => onOpenRecipe(weekBatch)} style={{ all: 'unset', cursor: 'pointer', fontWeight: 600 }}>{recipe(weekBatch)?.name}</button>
              <Button label="Retirer" size="sm" variant="ghost" onClick={() => { const b = { ...k.batch }; delete b[startOfWeek(t)]; save({ batch: b }); }} />
            </HStack>
          ) : (
            <>
              <Text size="sm" color="secondary">Cuisine une fois le dimanche pour tes 5 midis : choisis une recette, elle remplit tes déjeuners et la liste.</Text>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {BATCHES.map((b) => (
                  <button key={b.id} type="button" onClick={() => onOpenRecipe(b.id)} style={chip(false, 'var(--color-accent)')}>{b.name}</button>
                ))}
              </div>
            </>
          )}
          {k.list.recipes.length > 0 && (
            <VStack gap={1}>
              <Text size="sm" weight="semibold">Recettes ajoutées</Text>
              {k.list.recipes.map((id) => (
                <HStack key={id} hAlign="between" vAlign="center">
                  <Text size="sm">{recipe(id)?.name}</Text>
                  <Button label="Retirer" size="sm" variant="ghost" icon={<Icon icon={X} />} isIconOnly onClick={() => setList({ recipes: k.list.recipes.filter((x) => x !== id) })} />
                </HStack>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>

      {groupByRayon(items).map((g) => (
        <VStack key={g.rayon} gap={1.5}>
          <Text size="sm" weight="semibold" color="secondary">{g.rayon.toUpperCase()}</Text>
          {g.items.map((i) => {
            const on = Boolean(checked[i.key]);
            return (
              <div key={i.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 14, border: '1px solid var(--color-border)', opacity: on ? 0.5 : 1 }}>
                <button type="button" aria-pressed={on} aria-label={on ? `Décocher ${i.name}` : `Cocher ${i.name}`} onClick={() => setList({ checked: { ...checked, [i.key]: !on } })}
                  style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0, cursor: 'pointer', display: 'grid', placeItems: 'center', border: on ? 'none' : '2px solid var(--color-border)', background: on ? 'var(--color-accent)' : 'transparent', color: '#fff' }}>
                  {on && <Check size={16} />}
                </button>
                <span style={{ fontSize: 22 }} aria-hidden="true">{i.emoji}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, textDecoration: on ? 'line-through' : 'none' }}>{i.name}</span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--color-text-secondary)' }}>{[i.qty, i.format].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" onClick={() => {
                  if (k.list.extra.some((e) => e.name === i.name)) setList({ extra: k.list.extra.filter((e) => e.name !== i.name) });
                  else { save({ pantry: [...k.pantry, i.name] }); showToast({ text: `${i.name} : noté que tu en as`, undo: () => save({ pantry: k.pantry }) }); }
                }} style={{ all: 'unset', cursor: 'pointer', fontSize: 12, color: 'var(--color-text-secondary)', textDecoration: 'underline', whiteSpace: 'nowrap' }}>
                  {k.list.extra.some((e) => e.name === i.name) ? 'Retirer' : 'J\'en ai'}
                </button>
              </div>
            );
          })}
        </VStack>
      ))}
      {k.pantry.length > 0 && (
        <VStack gap={1.5}>
          <Text size="sm" weight="semibold" color="secondary">DÉJÀ DANS MES PLACARDS</Text>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {k.pantry.map((n) => (
              <button key={n} type="button" onClick={() => save({ pantry: k.pantry.filter((x) => x !== n) })} style={chip(true, '#4CAF6A')} aria-label={`Je n'ai plus de ${n}`}>
                <span aria-hidden="true">{food(n).emoji}</span>{n}<X size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
          <Text size="xsm" color="secondary">Touche un produit quand il n'y en a plus : il revient dans la liste.</Text>
        </VStack>
      )}
      <Text type="supporting" color="secondary">Quantités pour une personne, prix moyens estimés (non relevés en magasin).</Text>
    </VStack>
  );
}

// ---------- Ravitos ----------

const when = (date, t) => { const n = diffDays(t, date); return n === 0 ? 'Aujourd\'hui' : n === 1 ? 'Demain' : formatDay(date); };
const fuelNote = (it, t) => {
  const p = fuelPlan(it);
  const n = p.schedule.length;
  return [when(it.date, t), `${it.isRace ? '≈ ' : ''}${formatDuration(it.minutes)}`, n ? `${n} prise${n > 1 ? 's' : ''}` : 'eau'].join(' · ');
};

function FuelTab({ items, t, onList }) {
  const [open, setOpen] = useState(null);
  const [minutes, setMinutes] = useState(90);
  const [intensity, setIntensity] = useState('facile');
  const next = items[0];
  const plan = next && fuelPlan(next);
  return (
    <VStack gap={4}>
      {next ? (
        <Card padding={4}>
          <VStack gap={3}>
            <VStack gap={0.5}>
              <Text type="supporting" color="secondary">{`${next.isRace ? 'Prochaine course' : 'Prochaine sortie longue'} · ${when(next.date, t)}`}</Text>
              <Text weight="bold" size="xl">{`${next.title} · ${next.isRace ? '≈ ' : ''}${formatDuration(next.minutes)}`}</Text>
            </VStack>
            <HStack gap={4} vAlign="end" wrap="wrap">
              {plan.list.map((x) => (
                <VStack key={x.food.key} gap={1} hAlign="center"><FoodArt art={x.food.art} h={56} /><Text size="sm" weight="semibold">{`× ${x.count}`}</Text></VStack>
              ))}
              {plan.bottles > 0 && !plan.sodium && <VStack gap={1} hAlign="center"><Bottle h={56} label="Gourde d'eau" /><Text size="sm" weight="semibold">{`× ${plan.bottles}`}</Text></VStack>}
            </HStack>
            <Text color="secondary">{plan.needed ? plan.summary : plan.drink}</Text>
            <Button label="Voir quoi prendre et quand" variant="primary" onClick={() => setOpen(next)} />
          </VStack>
        </Card>
      ) : <Text color="secondary">Aucune sortie longue ni course prévue pour l'instant. Tu peux quand même préparer une sortie ci-dessous.</Text>}

      {items.length > 1 && (
        <TileGroup>
          {items.slice(1, 6).map((it) => <Tile key={it.key} icon={it.isRace ? Flag : Footprints} title={it.title} note={fuelNote(it, t)} onOpen={() => setOpen(it)} />)}
        </TileGroup>
      )}

      <TileGroup defaultOpen={next ? null : 'Une autre sortie'}>
        <Tile icon={Timer} title="Une autre sortie" note="Choisis la durée, je calcule">
          <NumberInput label="Durée" units="min" value={minutes} min={20} max={900} step={10} onChange={(v) => setMinutes(v || 0)} />
          <SegmentedControl value={intensity} onChange={setIntensity} layout="fill">
            <SegmentedControlItem value="facile" label="Facile" />
            <SegmentedControlItem value="soutenu" label="Soutenue" />
            <SegmentedControlItem value="course" label="Course" />
          </SegmentedControl>
          <HStack><Button label="Voir mes ravitos" variant="primary" isDisabled={!(minutes >= 20)} onClick={() => setOpen({ key: 'libre', title: 'Ma sortie', minutes, intensity })} /></HStack>
        </Tile>
        <Tile icon={FlaskConical} title="Gel et boisson maison" note="2 recettes, moins de 0,50 € la dose">
          {FUEL_RECIPES.map((r) => <FuelRecipe key={r.id} r={r} />)}
        </Tile>
      </TileGroup>
      {open && <FuelDialog title={open.title} minutes={open.minutes} intensity={open.intensity} onClose={() => setOpen(null)} onList={(p) => onList(open.key, p)} />}
    </VStack>
  );
}

// Rappel de l'accueil : seulement quand une sortie longue ou une course arrive dans les 3 jours.
export function TodayFuelRow({ days, goals, profile, today, onOpen }) {
  const it = upcomingFuel({ days, goals, profile, today }).find((x) => diffDays(today, x.date) <= 3);
  return it ? <Tile icon={Zap} title="Mes ravitos" note={`${it.title} · ${fuelNote(it, today)}`} onOpen={onOpen} /> : null;
}

// Carte de l'accueil : ce que l'appli propose aujourd'hui, en un coup d'œil.
export function TodayKitchenCard({ days, today, kitchen, onOpen, children }) {
  const k = { ...EMPTY, ...(kitchen || {}) };
  const ctx = dayContext(days, today);
  const dow = (new Date(`${today}T12:00`).getDay() + 6) % 7;
  const menu = dayMenu(ctx, k.days[today], dow <= 4 ? k.batch[startOfWeek(today)] : null);
  const main = menu.filter((m) => m.meal === 'midi' || m.meal === 'soir');
  return (
    <TileGroup><Tile icon={UtensilsCrossed} title="Mon assiette du jour" note={LEVELS[ctx.level].label}>
      <button type="button" onClick={onOpen} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} aria-label="Ouvrir la cuisine">
        <VStack gap={2}>
          {main.map((m) => (
            <HStack key={m.meal} gap={2} vAlign="center">
              <Text size="sm" color="secondary" style={{ width: 64 }}>{m.label}</Text>
              <span style={{ fontSize: 18, letterSpacing: -3 }} aria-hidden="true">{[...new Set(m.items.filter((i) => !i.off && i.group !== 'cond').map((i) => i.emoji))].slice(0, 3).join('')}</span>
              <Text weight="semibold" style={{ flex: 1, minWidth: 0 }}>{m.recipe.name}</Text>
            </HStack>
          ))}
          <Text size="sm" weight="semibold" color="accent">Ouvrir la cuisine</Text>
        </VStack>
      </button>
    </Tile>{children}</TileGroup>
  );
}
