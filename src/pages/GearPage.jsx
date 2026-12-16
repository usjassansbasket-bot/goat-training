// Mon matos : chaussures (usure, rotation), tenues (selon la météo) et parcours (boucles favorites).
import { useState } from 'react';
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
import { Selector } from '@astryxdesign/core/Selector';
import { Slider } from '@astryxdesign/core/Slider';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Banner } from '@astryxdesign/core/Banner';
import { ChevronLeft, Footprints, Zap, Route as RouteIcon, Mountain, Shirt, Map as MapIcon, Star, Plus, Thermometer, CloudRain, Wind } from 'lucide-react';
import { Tile } from '../ui/Tile.jsx';
import { Chips } from '../ui/Chips.jsx';
import { RouteTrace, ElevationProfile } from '../ui/RouteTrace.jsx';
import { showToast } from '../ui/Toast.jsx';
import { CountUp } from '../ui/Anim.jsx';
import { EMPTY_GEAR, SHOE_USES, shoeWear, costPerKm, WEAR_COLORS, WEAR_LABELS, LAYERS, outfitFor, genericOutfit, SURFACES, routeRecord } from '../lib/gear.js';
import { parseActivityFile } from '../lib/track.js';
import { formatPace } from '../lib/profile.js';
import { newId } from '../lib/store.js';
import { today as todayFn } from '../lib/dates.js';
import { manualWeather } from '../lib/weather.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
export const SHOE_ICON = { quotidien: Footprints, rapide: Zap, long: RouteIcon, trail: Mountain };
const STARTER_CLOTHES = [
  ['T-shirt technique', 'haut', 12, 40], ['Manches longues', 'haut', -10, 15], ['Short', 'bas', 11, 40], ['Collant', 'bas', -15, 12],
  ['Polaire fine', 'chaud', -20, 4], ['Coupe-vent', 'vent', -20, 22], ['Casquette', 'tete', 20, 40], ['Bonnet', 'tete', -20, 6], ['Gants', 'mains', -20, 7],
];

function ShoeCard({ shoe, sessions, onEdit }) {
  const w = shoeWear(shoe, sessions);
  const C = SHOE_ICON[(shoe.uses || [])[0]] || Footprints;
  const cost = costPerKm(shoe, sessions);
  return (
    <Card padding={4}>
      <button type="button" onClick={onEdit} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} aria-label={`Modifier ${shoe.name}`}>
        <HStack gap={3} vAlign="center">
          <span style={{ width: 48, height: 48, borderRadius: 14, display: 'grid', placeItems: 'center', flexShrink: 0, background: `color-mix(in srgb, ${WEAR_COLORS[w.status]} 20%, transparent)`, color: WEAR_COLORS[w.status] }}>
            <Icon icon={C} size="md" color="inherit" />
          </span>
          <VStack gap={1} style={{ flex: 1, minWidth: 0 }}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              <Text weight="semibold" size="lg">{shoe.name}</Text>
              <Text size="sm" weight="semibold" style={{ color: WEAR_COLORS[w.status], whiteSpace: 'nowrap' }}>{shoe.retired ? 'Retraitée' : WEAR_LABELS[w.status]}</Text>
            </HStack>
            <Text size="sm" color="secondary"><CountUp value={w.km} format={(v) => km(v)} />{` km sur ${w.limit}${(shoe.uses || []).length ? ` · ${(shoe.uses || []).map((u) => SHOE_USES[u].toLowerCase()).join(', ')}` : ''}`}</Text>
            <div style={{ height: 10, borderRadius: 10, background: 'var(--color-background-muted)', overflow: 'hidden', marginTop: 4 }}>
              <div data-anim="" className="ms-grow" style={{ height: '100%', width: `${Math.min(100, w.ratio * 100)}%`, borderRadius: 10, background: WEAR_COLORS[w.status] }} />
            </div>
            <Text size="xsm" color="secondary">{shoe.retired ? 'Gardée pour les souvenirs.' : w.status === 'a_changer' ? 'Elle a bien mérité sa retraite : l\'amorti ne protège plus.' : `Encore environ ${w.left} km${cost ? ` · ${String(cost).replace('.', ',')} € le km` : ''}`}</Text>
          </VStack>
        </HStack>
      </button>
    </Card>
  );
}

function ShoeDialog({ shoe, onSave, onDelete, onClose }) {
  const [s, setS] = useState(shoe);
  const set = (p) => setS({ ...s, ...p });
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={shoe.id ? 'Modifier la paire' : 'Nouvelle paire'} />
      <VStack gap={4} padding={4}>
        <TextInput label="Nom" value={s.name || ''} onChange={(v) => set({ name: v })} placeholder="Ex. Route du quotidien" />
        <Chips label="Pour quelles séances ?" isMulti value={s.uses || []} onChange={(v) => set({ uses: v })}
          options={Object.entries(SHOE_USES).map(([value, label]) => ({ value, label, icon: <Icon icon={SHOE_ICON[value]} size="sm" color="inherit" /> }))} />
        <HStack gap={3} wrap="wrap">
          <NumberInput label="Durée de vie" units="km" value={s.limit_km ?? 700} min={100} max={2000} step={50} onChange={(v) => set({ limit_km: v })} />
          <NumberInput label="Déjà parcourus" units="km" value={s.start_km ?? 0} min={0} step={10} onChange={(v) => set({ start_km: v })} />
          <NumberInput label="Prix" units="€" isOptional value={s.price ?? null} min={0} onChange={(v) => set({ price: v })} />
        </HStack>
        <Text type="supporting" color="secondary">Une chaussure de route dure souvent 600 à 800 km, une chaussure à plaque 300 à 500 km.</Text>
        {shoe.id && <Switch label="À la retraite (ne plus la proposer)" value={Boolean(s.retired)} onChange={(v) => set({ retired: v })} />}
        <HStack gap={2} hAlign="between">
          {shoe.id ? <Button label="Supprimer" variant="ghost" onClick={() => { onDelete(shoe); onClose(); }} /> : <span />}
          <HStack gap={2}>
            <Button label="Annuler" variant="ghost" onClick={onClose} />
            <Button label="Enregistrer" variant="primary" isDisabled={!String(s.name || '').trim()} onClick={() => { onSave({ ...s, id: s.id || newId(), name: s.name.trim() }); onClose(); }} />
          </HStack>
        </HStack>
      </VStack>
    </Dialog>
  );
}

function ClothDialog({ item, onSave, onDelete, onClose }) {
  const [c, setC] = useState(item);
  const set = (p) => setC({ ...c, ...p });
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(28rem, 100vw)">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={item.id ? 'Modifier' : 'Nouvelle pièce'} />
      <VStack gap={4} padding={4}>
        <TextInput label="Nom" value={c.name || ''} onChange={(v) => set({ name: v })} placeholder="Ex. Veste orange" />
        <Selector label="Couche" value={c.layer || 'haut'} onChange={(v) => set({ layer: v })} options={Object.entries(LAYERS).map(([value, label]) => ({ value, label }))} />
        <HStack gap={3}>
          <NumberInput label="De" units="°C" value={c.min ?? 0} min={-30} max={45} onChange={(v) => set({ min: v })} />
          <NumberInput label="À" units="°C" value={c.max ?? 20} min={-30} max={45} onChange={(v) => set({ max: v })} />
        </HStack>
        <Text type="supporting" color="secondary">Températures ressenties en courant (environ 8 °C de plus que dehors).</Text>
        <Switch label="Tenue porte-bonheur de course" value={Boolean(c.lucky)} onChange={(v) => set({ lucky: v })} />
        <HStack gap={2} hAlign="between">
          {item.id ? <Button label="Supprimer" variant="ghost" onClick={() => { onDelete(item); onClose(); }} /> : <span />}
          <HStack gap={2}>
            <Button label="Annuler" variant="ghost" onClick={onClose} />
            <Button label="Enregistrer" variant="primary" isDisabled={!String(c.name || '').trim()} onClick={() => { onSave({ ...c, id: c.id || newId(), layer: c.layer || 'haut', name: c.name.trim() }); onClose(); }} />
          </HStack>
        </HStack>
      </VStack>
    </Dialog>
  );
}

function RouteDialog({ route, onSave, onDelete, onClose }) {
  const [r, setR] = useState(route);
  const [err, setErr] = useState(null);
  const set = (p) => setR({ ...r, ...p });
  const onFile = async (f) => {
    if (!f) return;
    setErr(null);
    try {
      const a = await parseActivityFile(f);
      set({ points: a.points, distance_km: a.distance_km, elevation_m: a.elevation_m, name: r.name || f.name.replace(/\.(gpx|tcx|fit)$/i, '') });
    } catch (e) { setErr(e.message); }
  };
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={route.id ? 'Modifier le parcours' : 'Nouveau parcours'} />
      <VStack gap={4} padding={4}>
        <FileInput label="Tracé de ta montre (facultatif)" accept=".gpx,.tcx,.fit" value={null} onChange={onFile} placeholder="Fichier GPX, TCX ou FIT" />
        {err && <Banner status="error" title={err} collapsible={false} />}
        {r.points?.length > 1 && <Card padding={3}><RouteTrace points={r.points} height={160} isAnimated /><ElevationProfile points={r.points} /></Card>}
        <TextInput label="Nom" value={r.name || ''} onChange={(v) => set({ name: v })} placeholder="Ex. Boucle du parc" />
        <HStack gap={3}>
          <NumberInput label="Distance" units="km" value={r.distance_km ?? null} min={0.1} step={0.1} onChange={(v) => set({ distance_km: v })} />
          <NumberInput label="Dénivelé" units="m D+" isOptional value={r.elevation_m ?? null} min={0} onChange={(v) => set({ elevation_m: v })} />
        </HStack>
        <Chips label="Surface" value={r.surface || 'route'} onChange={(v) => set({ surface: v || 'route' })} options={Object.entries(SURFACES).map(([value, label]) => ({ value, label }))} />
        <Switch label="Éclairé la nuit" value={Boolean(r.lit)} onChange={(v) => set({ lit: v })} />
        <Switch label="Favori" value={Boolean(r.favorite)} onChange={(v) => set({ favorite: v })} />
        <HStack gap={2} hAlign="between">
          {route.id ? <Button label="Supprimer" variant="ghost" onClick={() => { onDelete(route); onClose(); }} /> : <span />}
          <HStack gap={2}>
            <Button label="Annuler" variant="ghost" onClick={onClose} />
            <Button label="Enregistrer" variant="primary" isDisabled={!String(r.name || '').trim() || !(r.distance_km > 0)}
              onClick={() => { onSave({ ...r, id: r.id || newId(), name: r.name.trim(), surface: r.surface || 'route' }); onClose(); }} />
          </HStack>
        </HStack>
      </VStack>
    </Dialog>
  );
}

export function WeatherPicker({ weather, onChange }) {
  const w = weather || { temp: 10 };
  return (
    <VStack gap={3}>
      <Slider label="Température dehors" value={Math.round(w.temp)} min={-15} max={40} step={1} valueDisplay="text" formatValue={(v) => `${v} °C`}
        onChange={(v) => onChange({ ...w, temp: v })} />
      <HStack gap={2} wrap="wrap">
        <Chips options={[{ value: 'rain', label: 'Pluie', icon: <Icon icon={CloudRain} size="sm" color="inherit" /> }, { value: 'wind', label: 'Vent fort', icon: <Icon icon={Wind} size="sm" color="inherit" /> }]}
          isMulti value={[w.rain && 'rain', w.wind && 'wind'].filter(Boolean)} onChange={(v) => onChange({ ...w, rain: v.includes('rain'), wind: v.includes('wind') })} />
      </HStack>
    </VStack>
  );
}

export function OutfitList({ clothes, weather, intense }) {
  const w = weather || { temp: 10 };
  const mine = outfitFor(clothes, w.temp, { ...w, intense });
  const items = mine.length ? mine.map((c) => `${c.name}`) : genericOutfit(w.temp, { ...w, intense });
  return (
    <HStack gap={1.5} wrap="wrap">
      {items.map((t) => (
        <span key={t} className="ms-pop" style={{ padding: '6px 12px', borderRadius: 99, background: 'var(--color-background-muted)', fontWeight: 600, fontSize: 14 }}>{t}</span>
      ))}
    </HStack>
  );
}

export function GearPage({ gear: stored, saveGear, sessions, prefs, setPrefs, onBack }) {
  const gear = { ...EMPTY_GEAR, ...(stored || {}) };
  const [tab, setTab] = useState('chaussures');
  const [shoe, setShoe] = useState(null);
  const [cloth, setCloth] = useState(null);
  const [route, setRoute] = useState(null);
  const t = todayFn();
  const weather = manualWeather(prefs, t) || { temp: 10 };

  const put = (key, item) => {
    const before = gear[key];
    const list = before.some((x) => x.id === item.id) ? before.map((x) => (x.id === item.id ? item : x)) : [...before, item];
    saveGear({ ...gear, [key]: list });
  };
  const del = (key, item, label) => {
    const before = gear[key];
    saveGear({ ...gear, [key]: before.filter((x) => x.id !== item.id) });
    showToast({ text: `${label} supprimé`, undo: () => saveGear({ ...gear, [key]: before }) });
  };
  const shoes = [...gear.shoes].sort((a, b) => Number(Boolean(a.retired)) - Number(Boolean(b.retired)));
  const routes = [...gear.routes].sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)));
  const traced = routes.filter((r) => r.points?.length > 1);
  const runsOn = (r) => sessions.filter((s) => s.route_id === r.id).length;
  const maxRuns = Math.max(1, ...traced.map(runsOn));

  return (
    <VStack gap={4}>
      <HStack gap={2} vAlign="center">
        <Button label="Moi" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} />
      </HStack>
      <Heading level={1}>Mon matos</Heading>
      <SegmentedControl value={tab} onChange={setTab} layout="fill">
        <SegmentedControlItem value="chaussures" label="Chaussures" />
        <SegmentedControlItem value="tenues" label="Tenues" />
        <SegmentedControlItem value="parcours" label="Parcours" />
      </SegmentedControl>

      {tab === 'chaussures' && (
        <VStack gap={3}>
          {shoes.length === 0 && <EmptyState title="Aucune paire" description="Ajoute tes chaussures : l'appli compte les kilomètres à chaque séance et te prévient quand il faut les changer." />}
          {shoes.map((s) => <ShoeCard key={s.id} shoe={s} sessions={sessions} onEdit={() => setShoe(s)} />)}
          <HStack><Button label="Ajouter une paire" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setShoe({ limit_km: 700, start_km: 0, uses: ['quotidien'] })} /></HStack>
          {shoes.filter((s) => !s.retired).length === 1 && <Text type="supporting" color="secondary">Conseil : alterner deux paires laisse à chacune le temps de récupérer, et les fait durer plus longtemps.</Text>}
        </VStack>
      )}

      {tab === 'tenues' && (
        <VStack gap={3}>
          <Tile icon={Thermometer} title="Quoi mettre ce matin">
            <WeatherPicker weather={weather} onChange={(w) => setPrefs({ weather: { ...w, date: t, source: 'manuel' } })} />
            <OutfitList clothes={gear.clothes} weather={weather} />
            {!gear.clothes.length && <Text type="supporting" color="secondary">Conseil général. Ajoute tes habits pour une tenue tirée de ton armoire.</Text>}
          </Tile>
          <Tile icon={Shirt} title="Mon armoire" aside={`${gear.clothes.length} pièce${gear.clothes.length > 1 ? 's' : ''}`}>
            {Object.entries(LAYERS).map(([layer, label]) => {
              const items = gear.clothes.filter((c) => c.layer === layer);
              if (!items.length) return null;
              return (
                <VStack key={layer} gap={1.5}>
                  <Text size="sm" weight="semibold" color="secondary">{label}</Text>
                  <HStack gap={1.5} wrap="wrap">
                    {items.map((c) => (
                      <button key={c.id} type="button" onClick={() => setCloth(c)}
                        style={{ minHeight: 40, padding: '0 12px', borderRadius: 12, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-primary)', font: 'inherit', cursor: 'pointer' }}>
                        {`${c.lucky ? '★ ' : ''}${c.name} · ${c.min}…${c.max} °C`}
                      </button>
                    ))}
                  </HStack>
                </VStack>
              );
            })}
            <HStack gap={2} wrap="wrap">
              <Button label="Ajouter une pièce" icon={<Icon icon={Plus} />} onClick={() => setCloth({ layer: 'haut', min: 5, max: 20 })} />
              {!gear.clothes.length && <Button label="Armoire type" variant="ghost" onClick={() => saveGear({ ...gear, clothes: STARTER_CLOTHES.map(([name, layer, min, max]) => ({ id: newId(), name, layer, min, max })) })} />}
            </HStack>
          </Tile>
        </VStack>
      )}

      {tab === 'parcours' && (
        <VStack gap={3}>
          {traced.length > 0 && (
            <Tile icon={MapIcon} title="Ta carte" aside="plus c'est vif, plus tu y cours">
              <RouteTrace traces={traced.map((r) => r.points)} weights={traced.map((r) => runsOn(r) / maxRuns)} height={200} strokeWidth={3} />
            </Tile>
          )}
          {routes.length === 0 && <EmptyState title="Aucun parcours" description="Importe un tracé de ta montre (GPX, TCX ou FIT) ou décris ta boucle : l'appli te proposera le bon parcours selon la séance." />}
          {routes.map((r) => {
            const rec = routeRecord(r, sessions);
            return (
              <Card key={r.id} padding={4}>
                <button type="button" onClick={() => setRoute(r)} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} aria-label={`Modifier ${r.name}`}>
                  <HStack gap={3} vAlign="center">
                    <div style={{ width: 84, flexShrink: 0, borderRadius: 12, background: 'var(--color-background-muted)', padding: 4 }}>
                      {r.points?.length > 1 ? <RouteTrace points={r.points} width={84} height={64} strokeWidth={3} /> : <div style={{ height: 64, display: 'grid', placeItems: 'center' }}><Icon icon={RouteIcon} color="secondary" /></div>}
                    </div>
                    <VStack gap={1} style={{ flex: 1, minWidth: 0 }}>
                      <HStack gap={1.5} vAlign="center">
                        {r.favorite && <Icon icon={Star} size="sm" color="accent" />}
                        <Text weight="semibold" size="lg">{r.name}</Text>
                      </HStack>
                      <Text size="sm" color="secondary">{[`${km(r.distance_km)} km`, r.elevation_m ? `${r.elevation_m} m D+` : null, SURFACES[r.surface], r.lit ? 'éclairé' : null].filter(Boolean).join(' · ')}</Text>
                      {rec && <Text size="sm">{`Record : ${formatPace(rec.pace)} · ${rec.count} sortie${rec.count > 1 ? 's' : ''}`}</Text>}
                    </VStack>
                  </HStack>
                </button>
              </Card>
            );
          })}
          <HStack><Button label="Ajouter un parcours" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setRoute({ surface: 'route' })} /></HStack>
          <Text type="supporting" color="secondary">Le tracé est dessiné sans fond de carte. Les rues apparaîtront avec l'appli installée sur le téléphone.</Text>
        </VStack>
      )}

      {shoe && <ShoeDialog shoe={shoe} onClose={() => setShoe(null)} onSave={(x) => put('shoes', x)} onDelete={(x) => del('shoes', x, 'Paire')} />}
      {cloth && <ClothDialog item={cloth} onClose={() => setCloth(null)} onSave={(x) => put('clothes', x)} onDelete={(x) => del('clothes', x, 'Pièce')} />}
      {route && <RouteDialog route={route} onClose={() => setRoute(null)} onSave={(x) => put('routes', x)} onDelete={(x) => del('routes', x, 'Parcours')} />}
    </VStack>
  );
}
