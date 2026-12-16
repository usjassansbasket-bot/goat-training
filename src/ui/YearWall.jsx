// Mur de l'année : une case par jour sur 53 semaines, colorée par le sport dominant, plus ou moins vive selon la charge.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { addDays, startOfWeek, formatDay } from '../lib/dates.js';
import { sessionLoad } from '../lib/load.js';
import { kindColor } from './Hybrid.jsx';

export function yearStats(sessions, today, weeks = 53) {
  const start = addDays(startOfWeek(today), -(weeks - 1) * 7);
  const byDay = new Map();
  for (const s of sessions) {
    if (s.date < start || s.date > today) continue;
    const d = byDay.get(s.date) || { load: 0, bySport: {} };
    const l = sessionLoad(s);
    d.load += l;
    d.bySport[s.sport] = (d.bySport[s.sport] || 0) + l;
    byDay.set(s.date, d);
  }
  // Semaines actives d'affilée (au moins 2 séances), jusqu'à cette semaine.
  let streak = 0;
  for (let w = weeks - 1; w >= 0; w--) {
    const mon = addDays(start, w * 7);
    let n = 0;
    for (let i = 0; i < 7; i++) if (byDay.has(addDays(mon, i))) n++;
    if (n >= 2) streak++;
    else if (w < weeks - 1) break;
  }
  return { start, byDay, streak, days: byDay.size };
}

export function YearWall({ sessions, today }) {
  const weeks = 53;
  const { start, byDay, streak, days } = yearStats(sessions, today, weeks);
  const loads = [...byDay.values()].map((d) => d.load).sort((a, b) => a - b);
  const q = (p) => loads[Math.floor(p * (loads.length - 1))] || 1;
  const cell = 11;
  const gap = 3;
  const cells = [];
  for (let w = 0; w < weeks; w++) {
    for (let i = 0; i < 7; i++) {
      const date = addDays(start, w * 7 + i);
      if (date > today) continue;
      const d = byDay.get(date);
      const top = d && Object.entries(d.bySport).sort((a, b) => b[1] - a[1])[0][0];
      const op = !d ? 1 : d.load >= q(0.75) ? 1 : d.load >= q(0.4) ? 0.75 : 0.5;
      cells.push(
        <rect key={date} x={w * (cell + gap)} y={i * (cell + gap)} width={cell} height={cell} rx="3"
          fill={d ? kindColor(top) : 'var(--color-background-muted)'} opacity={op}>
          <title>{d ? `${formatDay(date)} · charge ${d.load}` : formatDay(date)}</title>
        </rect>,
      );
    }
  }
  return (
    <VStack gap={3}>
      <div data-noswipe="" style={{ overflowX: 'auto', direction: 'rtl' }}>
        <svg viewBox={`0 0 ${weeks * (cell + gap)} ${7 * (cell + gap)}`} width={weeks * (cell + gap)} height={7 * (cell + gap)} role="img"
          aria-label={`${days} jours d'entraînement sur l'année`} style={{ display: 'block', direction: 'ltr' }}>{cells}</svg>
      </div>
      <HStack gap={5}>
        <VStack gap={0}><Text size="2xl" weight="semibold" hasTabularNumbers>{days}</Text><Text type="supporting" color="secondary">jours actifs</Text></VStack>
        <VStack gap={0}><Text size="2xl" weight="semibold" hasTabularNumbers color="accent">{streak}</Text><Text type="supporting" color="secondary">semaines d'affilée</Text></VStack>
      </HStack>
    </VStack>
  );
}
