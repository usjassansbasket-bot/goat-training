// Planning perso : créneaux (boulot, soirée…), jours indisponibles ou chargés, notes du jour,
// et exceptions sur les créneaux fixes (basket déplacé ou sauté une fois).
// Tout est stocké dans un seul réglage { id: 'planning', ... } pour pouvoir, plus tard,
// le synchroniser avec le calendrier de l'iPhone (app native).
import { addDays, diffDays, startOfWeek } from './dates.js';

export const EMPTY_PLANNING = { id: 'planning', events: [], days: {}, fixed: {}, plans: [] };

// Séances à prévoir ajoutées à la main (hors programme) : { id, date, time, sport, subtype, duration, details }.
// Elles se déplacent comme les autres ; une séance notée avec plan_id les valide.
export function upsertPlan(planning, plan) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  const plans = p.plans || [];
  const next = plans.some((x) => x.id === plan.id) ? plans.map((x) => (x.id === plan.id ? { ...x, ...plan } : x)) : [...plans, plan];
  return { ...p, plans: next };
}
export function removePlan(planning, id) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  return { ...p, plans: (p.plans || []).filter((x) => x.id !== id) };
}
export const plansBetween = (planning, from, to) => (planning?.plans || []).filter((x) => x.date >= from && x.date <= to);

export const DAY_STATUS = {
  indispo: { label: 'Pas dispo', hint: 'Aucune séance ce jour-là.' },
  charge: { label: 'Journée chargée', hint: 'Une séance facile au plus.' },
};

export const EVENT_KINDS = {
  travail: { label: 'Boulot / cours', color: '#7b8496' },
  perso: { label: 'Perso', color: '#9a7bd1' },
  deplacement: { label: 'Déplacement', color: '#c9915b' },
};

export const toMin = (hhmm) => {
  if (!hhmm) return null;
  const [h, m] = String(hhmm).split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};
export const toTime = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`;
export const timeLabel = (hhmm) => (hhmm ? hhmm.replace(':', 'h').replace(/h00$/, 'h') : '');

const dow = (date) => diffDays(startOfWeek(date), date); // 0 = lundi

/** Créneaux perso entre deux dates (incluses), répétitions déroulées. */
export function eventsBetween(planning, from, to) {
  const out = [];
  for (const ev of planning?.events || []) {
    if (ev.repeat?.days?.length) {
      for (let d = from; d <= to; d = addDays(d, 1)) {
        if (!ev.repeat.days.includes(dow(d))) continue;
        if (ev.repeat.from && d < ev.repeat.from) continue;
        if (ev.repeat.until && d > ev.repeat.until) continue;
        if ((ev.exceptions || []).includes(d)) continue;
        out.push({ ...ev, date: d, key: `${ev.id}-${d}` });
      }
    } else if (ev.date >= from && ev.date <= to) {
      out.push({ ...ev, key: ev.id });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (toMin(a.start) ?? 0) - (toMin(b.start) ?? 0));
}

export function dayInfo(planning, date) {
  const d = planning?.days?.[date] || {};
  return { status: d.status || null, note: d.note || '' };
}

export function setDayInfo(planning, date, patch) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  const cur = { ...(p.days[date] || {}), ...patch };
  const days = { ...p.days };
  if (!cur.status && !cur.note) delete days[date];
  else days[date] = cur;
  return { ...p, days };
}

export function upsertEvent(planning, ev) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  const exists = p.events.some((x) => x.id === ev.id);
  return { ...p, events: exists ? p.events.map((x) => (x.id === ev.id ? ev : x)) : [...p.events, ev] };
}

/** Supprime un créneau ; pour un créneau répété, `onlyDate` ne retire que cette occurrence. */
export function removeEvent(planning, id, onlyDate = null) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  if (onlyDate) {
    return { ...p, events: p.events.map((x) => (x.id === id ? { ...x, exceptions: [...(x.exceptions || []), onlyDate] } : x)) };
  }
  return { ...p, events: p.events.filter((x) => x.id !== id) };
}

/** Exception sur un créneau fixe (id `f-<date>-<sport>-<subtype>`) : { date, time, skipped }. */
export function setFixedOverride(planning, fixedId, patch) {
  const p = { ...EMPTY_PLANNING, ...(planning || {}) };
  const cur = { ...(p.fixed[fixedId] || {}), ...patch };
  const fixed = { ...p.fixed };
  if (patch === null) delete fixed[fixedId];
  else fixed[fixedId] = cur;
  return { ...p, fixed };
}

/** Applique les exceptions aux créneaux fixes (déplacés, sautés, heure changée). */
export function applyFixed(list, planning) {
  const over = planning?.fixed || {};
  return list
    .map((f) => {
      const o = over[f.id];
      return o ? { ...f, date: o.date || f.date, time: o.time ?? f.time, skipped: Boolean(o.skipped), moved: Boolean(o.date && o.date !== f.date) } : f;
    })
    .filter((f) => !f.skipped);
}

/** Chevauchement entre une séance à heure fixe et les créneaux perso du même jour. */
export function clashWith(item, events) {
  const s = toMin(item.time);
  if (s == null) return null;
  const e = s + (Number(item.duration) || 45);
  return events.find((ev) => ev.date === item.date && toMin(ev.start) != null && toMin(ev.start) < e && (toMin(ev.end) ?? toMin(ev.start) + 60) > s) || null;
}

// ---------- Export calendrier (iPhone, Google, Outlook) ----------

const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const ymd = (date) => date.replace(/-/g, '');
const stamp = (d = new Date()) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
// Lignes de 75 octets max (RFC 5545), en coupant sur les caractères.
const fold = (line) => {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ` ${ch}`; } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n');
};

/**
 * Fichier .ics des séances : heure locale « flottante » (comme dans l'appli) si l'heure est connue,
 * sinon un événement sur la journée. items : { key, date, time?, duration?, title, details? }.
 */
export function buildICS(items, { calName = 'GOAT Training', now = new Date() } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GOAT-Training//Planning//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(calName)}`];
  for (const it of items) {
    lines.push('BEGIN:VEVENT', `UID:${esc(it.key)}@monsport`, `DTSTAMP:${stamp(now)}`);
    const s = toMin(it.time);
    if (s != null) {
      const end = s + (Number(it.duration) || 45);
      const endDate = end >= 24 * 60 ? addDays(it.date, 1) : it.date;
      lines.push(`DTSTART:${ymd(it.date)}T${toTime(s).replace(':', '')}00`, `DTEND:${ymd(endDate)}T${toTime(end % (24 * 60)).replace(':', '')}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${ymd(it.date)}`, `DTEND;VALUE=DATE:${ymd(addDays(it.date, 1))}`);
    }
    lines.push(`SUMMARY:${esc(it.title)}`);
    if (it.details) lines.push(`DESCRIPTION:${esc(it.details)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
