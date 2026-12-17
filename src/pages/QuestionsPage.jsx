// Questions : discuter avec le coach IA (Claude) sur son programme et ses séances.
import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Icon } from '@astryxdesign/core/Icon';
import { Sparkles, Send } from 'lucide-react';
import { Tile } from '../ui/Tile.jsx';
import * as cloud from '../lib/cloud.js';

const KEY = 'goat_questions';
const SUGGESTIONS = [
  'Pourquoi cette séance aujourd\'hui ?',
  'Comment se passe mon programme ?',
  'C\'est quoi la VMA et le seuil ?',
  'J\'ai mal au genou, je fais quoi ?',
];

// Ce que le coach sait de toi : profil, programme, séances récentes (sans les tracés GPS).
const slim = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !['id', 'route', 'points', 'track', 'image', 'photo'].includes(k) && v !== null && v !== ''));
export function coachContext({ profile, program, sessions }) {
  const recent = [...(sessions || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20).map(slim);
  return JSON.stringify({
    aujourdhui: new Date().toISOString().slice(0, 10),
    profil: profile ? { reponses: profile.answers, niveau: profile.level, allures: profile.paces } : null,
    programme: program ? JSON.stringify(program).slice(0, 8000) : null,
    seances_recentes: recent,
  });
}

function Bubble({ m }) {
  const me = m.role === 'user';
  return (
    <div style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '85%', padding: '10px 14px', borderRadius: 20,
      borderBottomRightRadius: me ? 6 : 20, borderBottomLeftRadius: me ? 20 : 6, whiteSpace: 'pre-wrap', lineHeight: 1.45,
      background: me ? 'var(--color-accent)' : '#FFFFFF', color: me ? 'var(--color-on-accent)' : '#14161C',
      boxShadow: '0 4px 14px rgba(0,0,0,.18)' }}>
      {m.content}
    </div>
  );
}

export function QuestionsPage({ profile, program, sessions }) {
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [user, setUser] = useState(null);
  const end = useRef(null);

  useEffect(() => { cloud.currentUser().then(setUser); }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); end.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' }); }, [msgs, busy]);

  const ask = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    const next = [...msgs, { role: 'user', content: question }];
    setMsgs(next); setText(''); setErr(''); setBusy(true);
    try {
      const answer = await cloud.askCoach(next, coachContext({ profile, program, sessions }));
      setMsgs([...next, { role: 'assistant', content: answer }]);
    } catch (e) {
      setErr(e.message === 'nocloud' ? 'Le coach a besoin de la sauvegarde en ligne.' : e.message);
    } finally { setBusy(false); }
  };

  const ready = cloud.cloudEnabled && user;
  return (
    <VStack gap={4}>
      <HStack gap={2} align="center" justify="between">
        <Heading level={1}>Questions</Heading>
        {msgs.length > 0 && <Button label="Effacer" size="sm" variant="ghost" onClick={() => setMsgs([])} />}
      </HStack>

      {!ready ? (
        <Tile icon={Sparkles} title="Ton coach IA">
          <Text color="secondary">
            Pose tes questions sur ton programme, tes séances, tes allures ou ta récup : le coach te répond en connaissant ton profil et tes dernières séances.
            {' '}{cloud.cloudEnabled ? 'Connecte-toi dans Moi → Mon compte pour l\'activer.' : 'Il s\'active avec la sauvegarde en ligne (bientôt).'}
          </Text>
        </Tile>
      ) : (
        <>
          {msgs.length === 0 && (
            <div className="ms-hero" style={{ padding: 20, borderRadius: 26 }}>
              <VStack gap={3}>
                <HStack gap={2} align="center"><Sparkles size={20} /><Text weight="bold" size="lg" color="inherit">Salut, je suis ton coach</Text></HStack>
                <Text color="inherit">Je connais ton programme et tes séances. Demande-moi ce que tu veux.</Text>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" data-ms-press onClick={() => ask(s)}
                      style={{ border: 'none', cursor: 'pointer', font: 'inherit', fontSize: 14, padding: '8px 12px', borderRadius: 999, background: 'rgba(255,255,255,.22)', color: 'inherit' }}>{s}</button>
                  ))}
                </div>
              </VStack>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {msgs.map((m, i) => <Bubble key={i} m={m} />)}
            {busy && <Bubble m={{ role: 'assistant', content: 'Le coach réfléchit…' }} />}
            <div ref={end} />
          </div>
          {err && <Text color="danger">{err}</Text>}
          <form onSubmit={(e) => { e.preventDefault(); ask(); }}>
            <HStack gap={2} align="end">
              <div style={{ flex: 1 }}><TextInput label="Ta question" value={text} onChange={setText} placeholder="Pose ta question…" /></div>
              <Button label="Envoyer" icon={<Icon icon={Send} />} variant="primary" onClick={() => ask()} isDisabled={!text.trim() || busy} />
            </HStack>
          </form>
          <Text size="sm" color="secondary">Le coach peut se tromper et ne remplace pas un médecin ou un kiné.</Text>
        </>
      )}
    </VStack>
  );
}
