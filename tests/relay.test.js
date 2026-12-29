import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';

// Relais intervals.icu exécuté pour de vrai, avec un faux intervals.icu derrière.
let handler;
let calls;
let settings;
let events;
const post = async (body) => {
  const r = await handler(new Request('http://x', { method: 'POST', body: JSON.stringify({ key: 'abcdefgh12', athlete: 'i1', ...body }) }));
  return { status: r.status, ...(await r.json()) };
};
const event = { action: 'event', name: 'Test', date: '2027-01-02', description: '- 1km 4:00-4:10/km Pace', uid: 'goat-w1' };

beforeAll(async () => {
  globalThis.Deno = { env: { get: () => undefined }, serve: (h) => { handler = h; } };
  await import('../supabase/functions/intervals/index.ts');
});
beforeEach(() => {
  calls = []; events = []; settings = { id: 5, types: ['Run'], threshold_pace: null, pace_zones: null, lthr: 170 };
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const method = init.method || 'GET';
    calls.push({ method, url: url.replace('https://intervals.icu/api/v1', ''), body: init.body && JSON.parse(init.body) });
    return Response.json(url.includes('sport-settings') ? settings : method === 'GET' ? events : { id: 9 });
  });
});

describe('relais intervals.icu', () => {
  it('renseigne l\'allure seuil si elle manque, en gardant le reste', async () => {
    expect((await post({ action: 'pace_setup', threshold: 250 })).data.status).toBe('set');
    const put = calls.find((c) => c.method === 'PUT');
    expect(put.body).toMatchObject({ threshold_pace: 4, lthr: 170 });
    expect(put.body.pace_zones).toHaveLength(7);
  });
  it('ne touche jamais une allure déjà réglée', async () => {
    settings = { ...settings, threshold_pace: 3.5, pace_zones: [80, 100, 999] };
    expect((await post({ action: 'pace_setup', threshold: 250 })).data.status).toBe('ok');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });
  it('sans allure connue : le dit, sans rien écrire', async () => {
    expect((await post({ action: 'pace_setup' })).data.status).toBe('missing');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });
  it('renvoyer une séance remplace seulement celle-là', async () => {
    events = [{ id: 1, uid: 'goat-w1' }, { id: 2, uid: 'autre' }, { id: 3 }];
    expect((await post(event)).status).toBe(200);
    expect(calls.filter((c) => c.method === 'DELETE').map((c) => c.url)).toEqual(['/athlete/i1/events/1']);
    expect(calls.at(-1)).toMatchObject({ method: 'POST', body: { uid: 'goat-w1', target: 'PACE' } });
  });
});
