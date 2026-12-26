// Détail d'une sortie : tracé, chiffres clés, allure au km, zones cardio, meilleurs efforts, conseils.
// S'affiche dès qu'une séance vient de Strava ou d'un fichier de montre.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { formatPace, formatTime } from '../lib/profile.js';
import { ZONES, insights } from '../lib/activity.js';
import { stravaUrl } from '../lib/strava.js';
import { intervalsUrl } from '../lib/icu.js';
import { RouteTrace, ElevationProfile } from './RouteTrace.jsx';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const TONE = { good: '#1f9d5b', warn: '#d9822b', info: 'var(--color-accent)' };

function Fact({ label, value }) {
  if (value == null || value === '') return null;
  return (
    <VStack gap={0} style={{ minWidth: 0 }}>
      <Text size="lg" weight="bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</Text>
      <Text size="xs" color="secondary">{label}</Text>
    </VStack>
  );
}

function Splits({ splits }) {
  const [all, setAll] = useState(false);
  const full = splits.filter((x) => !x.partial);
  if (!splits.length) return null;
  const secs = splits.map((x) => x.sec);
  const fast = Math.min(...secs), slow = Math.max(...secs);
  const ref = full.length ? full.reduce((a, x) => a + x.sec, 0) / full.length : fast;
  return (
    <VStack gap={1}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><Text weight="bold">Allure au kilomètre</Text><Text size="xs" color="secondary">allure · bpm</Text></div>
      {(all || splits.length <= 10 ? splits : splits.slice(0, 8)).map((x) => {
        // barre plus longue = plus rapide
        const w = slow === fast ? 80 : 35 + (65 * (slow - x.sec)) / (slow - fast);
        return (
          <div key={x.km} style={{ display: 'flex', alignItems: 'center', gap: 8, fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>
            <span style={{ width: 26, textAlign: 'right', color: 'var(--color-text-secondary)', flexShrink: 0 }}>{x.partial ? (x.partial / 1000).toFixed(1).replace('.', ',') : x.km}</span>
            <div style={{ flex: 1, height: 16, background: 'var(--color-surface-secondary, rgba(127,127,127,.12))', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ width: `${w}%`, height: '100%', borderRadius: 6, background: x.sec < ref - 3 ? 'var(--color-accent)' : 'color-mix(in srgb, var(--color-accent) 45%, transparent)' }} />
            </div>
            <span style={{ width: 38, fontWeight: 700, flexShrink: 0 }}>{mmss(x.sec)}</span>
            <span style={{ width: 26, textAlign: 'right', color: 'var(--color-text-secondary)', flexShrink: 0 }}>{x.hr || ''}</span>
          </div>
        );
      })}
      {splits.length > 10 && (
        <button type="button" onClick={() => setAll(!all)} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: '6px 0', color: 'var(--color-accent)', font: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
          {all ? 'Réduire' : `Voir les ${splits.length} km`}
        </button>
      )}
    </VStack>
  );
}

function Zones({ zones }) {
  if (!zones) return null;
  const total = zones.reduce((a, b) => a + b, 0) || 1;
  return (
    <VStack gap={2}>
      <Text weight="bold">Temps par zone cardio</Text>
      <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden' }} role="img" aria-label={ZONES.map((z, i) => `${z.label} ${Math.round((zones[i] / total) * 100)} %`).join(', ')}>
        {zones.map((v, i) => v > 0 && <div key={i} style={{ width: `${(v / total) * 100}%`, background: ZONES[i].color }} />)}
      </div>
      <HStack gap={3} wrap="wrap">
        {ZONES.map((z, i) => zones[i] >= 30 && (
          <HStack key={z.key} gap={1} alignItems="center">
            <span style={{ width: 10, height: 10, borderRadius: 3, background: z.color, display: 'inline-block' }} />
            <Text size="xs">{`Z${z.key} ${z.label} · ${Math.round(zones[i] / 60)} min`}</Text>
          </HStack>
        ))}
      </HStack>
    </VStack>
  );
}

export function ActivityAnalysis({ session: s, hr }) {
  const a = s.analysis || {};
  const isRun = s.sport === 'course';
  const pace = isRun && Number(s.distance_km) > 0 ? formatPace((Number(s.duration_min) * 60) / Number(s.distance_km)) : null;
  const tips = insights(s, hr);
  const hasMore = s.points?.length > 1 || a.splits?.length || a.zones || s.avg_hr;
  if (!hasMore) return null;
  return (
    <Card padding={4}>
      <VStack gap={4}>
        {s.points?.length > 1 && (
          <VStack gap={1}>
            <RouteTrace points={s.points} height={150} />
            <ElevationProfile points={s.points} />
          </VStack>
        )}
        <HStack gap={4} wrap="wrap">
          <Fact label="allure moy." value={pace?.replace('/km', '')} />
          <Fact label="FC moy." value={s.avg_hr ? `${s.avg_hr}` : null} />
          <Fact label="FC max" value={s.max_hr ? `${s.max_hr}` : null} />
          <Fact label="D+ (m)" value={s.elevation_m || null} />
          <Fact label="cadence" value={s.cadence || null} />
          <Fact label="charge cardio" value={a.trimp || null} />
        </HStack>
        {tips.map((t, i) => (
          <HStack key={i} gap={2} alignItems="start">
            <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: TONE[t.tone], flexShrink: 0 }} />
            <Text size="sm">{t.text}</Text>
          </HStack>
        ))}
        {isRun && <Splits splits={a.splits || []} />}
        <Zones zones={a.zones} />
        {isRun && a.best?.length > 0 && (
          <VStack gap={1}>
            <Text weight="bold">Meilleurs efforts de la sortie</Text>
            <HStack gap={2} wrap="wrap">
              {a.best.map((b) => (
                <div key={b.key} style={{ padding: '6px 10px', borderRadius: 12, background: 'var(--color-surface-secondary, rgba(0,0,0,.05))' }}>
                  <Text size="xs" color="secondary">{b.label}{b.pr ? ' · record' : ''}</Text>
                  <Text size="sm" weight="bold" style={{ display: 'block', fontVariantNumeric: 'tabular-nums' }}>{formatTime(b.sec)}</Text>
                </div>
              ))}
            </HStack>
          </VStack>
        )}
        {(s.device || s.strava_id || s.intervals_id) && (
          <HStack gap={2} justifyContent="space-between" alignItems="center" wrap="wrap">
            <Text size="xs" color="secondary">{[s.device, s.source === 'strava' ? 'Compatible avec Strava' : null].filter(Boolean).join(' · ')}</Text>
            {s.intervals_id && (
              <a href={intervalsUrl(s.intervals_id)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)', fontWeight: 700, fontSize: 13 }}>Voir sur intervals.icu</a>
            )}
            {s.strava_id && (
              <a href={stravaUrl(s.strava_id)} target="_blank" rel="noopener noreferrer" style={{ color: '#FC5200', fontWeight: 700, fontSize: 13 }}>Voir sur Strava</a>
            )}
          </HStack>
        )}
      </VStack>
    </Card>
  );
}
