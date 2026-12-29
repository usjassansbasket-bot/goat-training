// Apprendre : ressources d'autres auteurs (vidéos, PDF…), tes propres liens, guide de l'appli et lexique.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ArrowLeft, ExternalLink, PlayCircle, FileText, Newspaper, Mic, Globe, Calculator, BookmarkPlus, Trash2, BookOpen } from 'lucide-react';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { SECTIONS, RESOURCE_TYPES, rankSections, APP_GUIDE, GLOSSARY, FAQ, cleanUrl } from '../lib/resources.js';

const TYPE_ICONS = { video: PlayCircle, pdf: FileText, article: Newspaper, podcast: Mic, site: Globe, outil: Calculator };

function ResourceRow({ r, onRemove }) {
  return (
    <ListItem label={r.title} description={[RESOURCE_TYPES[r.type], r.source].filter(Boolean).join(' · ')}
      href={r.url} target="_blank" rel="noopener noreferrer"
      startContent={<Icon icon={TYPE_ICONS[r.type] || Globe} size="sm" color="accent" />}
      endContent={onRemove
        ? <Button label="Retirer" isIconOnly variant="ghost" size="sm" icon={<Icon icon={Trash2} />} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRemove(); }} />
        : <Icon icon={ExternalLink} size="sm" color="secondary" />} />
  );
}

function MyResources({ mine, saveMine }) {
  const items = mine?.items || [];
  const [form, setForm] = useState({ title: '', url: '', type: 'video', section: 'plan' });
  const url = cleanUrl(form.url);
  const add = () => {
    saveMine({ items: [...items, { id: `r-${Date.now().toString(36)}`, title: form.title.trim(), url, type: form.type, section: form.section, source: 'Ajoutée par toi' }] });
    setForm({ ...form, title: '', url: '' });
  };
  return (
    <Tile icon={BookmarkPlus} title="Mes ressources" aside={items.length ? `${items.length}` : undefined}>
      <Text color="secondary">Garde ici les vidéos, PDF ou articles qui t'aident à construire ton programme.</Text>
      {items.length > 0 && (
        <List hasDividers edge="flush">
          {items.map((r) => <ResourceRow key={r.id} r={r} onRemove={() => saveMine({ items: items.filter((x) => x.id !== r.id) })} />)}
        </List>
      )}
      <Collapsible trigger="Ajouter une ressource" defaultIsOpen={items.length === 0}>
        <VStack gap={3}>
          <TextInput label="Titre" placeholder="Séance de côtes expliquée" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
          <TextInput label="Lien" placeholder="https://…" inputMode="url" value={form.url} onChange={(v) => setForm({ ...form, url: v })}
            status={form.url && !url ? { type: 'error', message: 'Ce lien ne semble pas valide.' } : undefined} />
          <HStack gap={3}>
            <Selector label="Type" value={form.type} onChange={(v) => setForm({ ...form, type: v })}
              options={Object.entries(RESOURCE_TYPES).map(([value, label]) => ({ value, label }))} />
            <Selector label="Rubrique" value={form.section} onChange={(v) => setForm({ ...form, section: v })}
              options={SECTIONS.map((s) => ({ value: s.id, label: s.title }))} />
          </HStack>
          <HStack><Button label="Ajouter" variant="primary" isDisabled={!form.title.trim() || !url} onClick={add} /></HStack>
        </VStack>
      </Collapsible>
    </Tile>
  );
}

export function LearnPage({ profile, mine, saveMine, onBack }) {
  const [view, setView] = useState('ressources');
  const sections = rankSections(profile);
  return (
    <VStack gap={4}>
      <HStack><Button label="Retour" variant="ghost" icon={<Icon icon={ArrowLeft} />} onClick={onBack} /></HStack>
      <VStack gap={1}>
        <Heading level={1}>Apprendre</Heading>
        <Text color="secondary">Des vidéos, PDF et articles d'autres auteurs, et le mode d'emploi de l'appli.</Text>
      </VStack>
      <SegmentedControl value={view} onChange={setView} layout="fill">
        <SegmentedControlItem value="ressources" label="Ressources" />
        <SegmentedControlItem value="questions" label="Questions" />
        <SegmentedControlItem value="guide" label="L'appli" />
        <SegmentedControlItem value="lexique" label="Lexique" />
      </SegmentedControl>

      {view === 'ressources' && (
        <>
          {profile && <Text type="supporting" color="secondary">Rubriques classées d'après ton profil. Les liens s'ouvrent sur le site de leur auteur.</Text>}
          <TileGroup>
          <MyResources mine={mine} saveMine={saveMine} />
          {sections.map((s) => (
            <Tile key={s.id} icon={BookOpen} title={s.title}>
              <Text color="secondary">{s.text}</Text>
              <List hasDividers edge="flush">
                {(mine?.items || []).filter((r) => r.section === s.id).map((r) => <ResourceRow key={r.id} r={r} />)}
                {s.items.map((r) => <ResourceRow key={r.url} r={r} />)}
              </List>
            </Tile>
          ))}
          </TileGroup>
        </>
      )}

      {view === 'guide' && (
        <Tile icon={BookOpen} title="Comment marche GOAT Training">
          <VStack gap={2}>
            {APP_GUIDE.map((g, i) => (
              <Collapsible key={g.title} label={g.title} defaultIsOpen={i === 0}>
                <Text color="secondary">{g.text}</Text>
              </Collapsible>
            ))}
          </VStack>
        </Tile>
      )}

      {view === 'questions' && (
        <>
          <Text type="supporting" color="secondary">Les questions qu'on se pose le plus. Conseils généraux : en cas de doute sur une douleur, vois un médecin ou un kiné.</Text>
          <TileGroup>
          {FAQ.map((g) => (
            <Tile key={g.group} icon={BookOpen} title={g.group}>
              <VStack gap={2}>
                {g.items.map(([q, a]) => (
                  <Collapsible key={q} label={q}>
                    <Text color="secondary">{a}</Text>
                  </Collapsible>
                ))}
              </VStack>
            </Tile>
          ))}
          </TileGroup>
        </>
      )}

      {view === 'lexique' && (
        <Tile icon={BookOpen} title="Lexique du coureur">
          <VStack gap={3}>
            {GLOSSARY.map(([k, v]) => (
              <VStack key={k} gap={0}><Text weight="semibold">{k}</Text><Text color="secondary">{v}</Text></VStack>
            ))}
          </VStack>
        </Tile>
      )}
    </VStack>
  );
}
