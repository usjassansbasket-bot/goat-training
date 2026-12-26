// Mon compte : connexion par lien e-mail et sauvegarde en ligne (Supabase).
import { useEffect, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Cloud, CloudOff } from 'lucide-react';
import { Tile } from './Tile.jsx';
import * as cloud from '../lib/cloud.js';

const when = (iso) => (iso ? new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais');

export function AccountTile() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | sent | busy
  const [msg, setMsg] = useState('');
  const [code, setCode] = useState('');
  const [last, setLast] = useState(cloud.lastPush());
  const [remote, setRemote] = useState(null); // données en ligne trouvées au premier login

  useEffect(() => {
    let off = () => {};
    cloud.currentUser().then(setUser);
    cloud.onAuthChange(setUser).then((u) => { off = u; });
    return () => off();
  }, []);

  // Premier passage connecté sur cet appareil : y a-t-il déjà des données en ligne ?
  useEffect(() => {
    if (!user || cloud.lastPush()) return;
    cloud.remoteInfo().then((r) => (r ? setRemote(r) : cloud.push().then(setLast))).catch((e) => setMsg(e.message));
  }, [user]);

  if (!cloud.cloudEnabled) {
    return (
      <Tile icon={CloudOff} title="Mon compte">
        <Text color="secondary">Tes données restent sur ce téléphone. La sauvegarde en ligne arrive bientôt.</Text>
      </Tile>
    );
  }

  const run = async (fn, ok) => {
    setState('busy'); setMsg('');
    try { await fn(); if (ok) setMsg(ok); } catch (e) { setMsg(e.message); }
    setState('idle'); setLast(cloud.lastPush());
  };

  if (!user) {
    return (
      <Tile icon={Cloud} title="Mon compte" aside="facultatif">
        <VStack gap={3}>
          <Text color="secondary">Connecte-toi pour sauvegarder tes séances en ligne et les retrouver sur un autre appareil. Pas de mot de passe : tu reçois un code par e-mail.</Text>
          {state === 'sent' ? (
            <VStack gap={2}>
              <Text weight="semibold">{`E-mail envoyé à ${email}. Tape le code reçu :`}</Text>
              <HStack gap={2} vAlign="end">
                <TextInput label="Code" value={code} onChange={(v) => setCode(String(v).replace(/\D/g, '').slice(0, 8))} placeholder="123456" />
                <Button label="Valider" variant="primary" isDisabled={code.length < 6} onClick={async () => { setMsg(''); try { await cloud.verifyCode(email, code); } catch (e) { setMsg(e.message); } }} />
              </HStack>
              <Button label="Renvoyer un e-mail" size="sm" variant="ghost" onClick={() => { setState('idle'); setCode(''); }} />
            </VStack>
          ) : (
            <HStack gap={2} vAlign="end">
              <TextInput label="E-mail" type="email" value={email} onChange={setEmail} placeholder="toi@exemple.fr" />
              <Button label="Recevoir le code" variant="primary" isDisabled={!/.+@.+\..+/.test(email) || state === 'sending'}
                onClick={async () => { setState('sending'); try { await cloud.sendLoginLink(email); setState('sent'); } catch (e) { setMsg(e.message); setState('idle'); } }} />
            </HStack>
          )}
          {msg && <Text size="sm" color="secondary">{msg}</Text>}
        </VStack>
      </Tile>
    );
  }

  return (
    <Tile icon={Cloud} title="Mon compte" aside={<Text size="sm" color="accent" weight="semibold">Connecté</Text>}>
      <VStack gap={3}>
        <Text>{user.email}</Text>
        {remote ? (
          <VStack gap={2} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
            <Text weight="semibold">{`Une sauvegarde existe en ligne (${when(remote.updated_at)}).`}</Text>
            <HStack gap={2} wrap="wrap">
              <Button label="La récupérer ici" variant="primary" onClick={() => run(async () => { await cloud.pull(); setRemote(null); }, 'Données récupérées.')} />
              <Button label="Garder ce téléphone" onClick={() => run(async () => { await cloud.push(); setRemote(null); }, 'Ce téléphone devient la référence.')} />
            </HStack>
          </VStack>
        ) : (
          <Text size="sm" color="secondary">{`Sauvegarde automatique à chaque changement · dernière : ${when(last)}`}</Text>
        )}
        <HStack gap={2} wrap="wrap">
          <Button label="Sauvegarder maintenant" size="sm" isDisabled={state === 'busy'} onClick={() => run(cloud.push, 'Sauvegardé.')} />
          <Button label="Se déconnecter" size="sm" variant="ghost" onClick={() => run(cloud.signOut)} />
        </HStack>
        {msg && <Text size="sm" color="secondary">{msg}</Text>}
      </VStack>
    </Tile>
  );
}
