// « Prends rendez-vous avec un kiné » : quand une douleur est forte ou dure, avec de quoi le faire tout de suite.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { showToast } from './Toast.jsx';
import { KINE_URL, KINE_ACCESS, kineAdvice, kineSummary } from '../lib/kine.js';
import { PAIN_PLAN } from '../lib/guard.js';
import { formatShort } from '../lib/dates.js';

export const BookKine = (p) => <Button label="Prendre rendez-vous" size="sm" variant="primary" href={KINE_URL} target="_blank" rel="noopener noreferrer" {...p} />;

export function KineCard({ log, today, kine, onKine }) {
  const a = kineAdvice(log, today, kine);
  if (!a) return null;
  if (a.isBooked) {
    return (
      <HStack gap={2} vAlign="center" hAlign="between">
        <Text size="sm" color="secondary" style={{ flex: 1 }}>{`Kiné : rendez-vous noté le ${formatShort(kine.date)}`}</Text>
        <Button label="Annuler" size="sm" variant="ghost" onClick={() => onKine(null)} />
      </HStack>
    );
  }
  const z = a.zones[0];
  const share = async () => {
    const text = kineSummary(a);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); showToast({ text: 'Résumé copié' }); }
    } catch { /* partage annulé */ }
  };
  return (
    <VStack gap={3} padding={3} style={{ borderRadius: 'var(--radius-element)', background: 'color-mix(in srgb, var(--color-accent) 14%, transparent)' }}>
      <VStack gap={1}>
        <Text weight="bold" size="lg">Prends rendez-vous avec un kiné</Text>
        <Text size="sm">{z.isStrong ? `${z.name} : tu as noté une douleur forte. Ne force pas dessus en attendant.` : `${z.name} : ça dure depuis le ${formatShort(z.since)}, noté ${z.days} jours. Mieux vaut un avis que d'attendre.`}</Text>
      </VStack>
      <HStack gap={2} wrap="wrap">
        <BookKine />
        <Button label="C'est pris" size="sm" variant="secondary" onClick={() => onKine({ date: today })} />
        <Button label="Résumé pour le kiné" size="sm" variant="ghost" onClick={share} />
      </HStack>
      <Text size="sm" color="secondary">{`Vois plutôt un médecin si : ${PAIN_PLAN[z.zone].consult}`}</Text>
      <Text size="sm" color="secondary">Une ordonnance est souvent nécessaire pour être remboursé : demande en réservant. <Link href={KINE_ACCESS[1]} isExternalLink>{KINE_ACCESS[0]}</Link></Text>
    </VStack>
  );
}
