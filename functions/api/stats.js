/* 관리자: 방문 통계  GET /api/stats?from=YYYY-MM-DD&to=YYYY-MM-DD */
import { json } from '../_lib.js';
import { ensure } from '../t.js';

const D = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? s : null;
function shift(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function span(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5) + 1; }

export async function onRequestGet({ request, env }) {
  if (!env.STATS) return json({ setup: true });
  const db = env.STATS; await ensure(db);
  const u = new URL(request.url);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const to = D(u.searchParams.get('to')) || today;
  const from = D(u.searchParams.get('from')) || shift(to, -29);
  const n = span(from, to), pfrom = shift(from, -n), pto = shift(from, -1);
  const all = (q, ...a) => db.prepare(q).bind(...a).all().then(r => r.results || []);
  const one = (q, ...a) => db.prepare(q).bind(...a).first();

  async function totals(f, t) {
    const pv = await one(`SELECT COUNT(*) pv, COUNT(DISTINCT day||vid) visits, SUM(newv) newv FROM hits WHERE kind='pv' AND day BETWEEN ? AND ?`, f, t);
    const dur = await one(`SELECT AVG(dur) d FROM hits WHERE kind='leave' AND dur BETWEEN 2 AND 3600 AND day BETWEEN ? AND ?`, f, t);
    const single = await one(`SELECT COUNT(*) c FROM (SELECT day,vid,COUNT(*) n FROM hits WHERE kind='pv' AND day BETWEEN ? AND ? GROUP BY day,vid HAVING n=1)`, f, t);
    return { pv: pv.pv || 0, visits: pv.visits || 0, newv: pv.newv || 0, dur: Math.round(dur.d || 0), single: single.c || 0 };
  }
  const [cur, prev] = await Promise.all([totals(from, to), totals(pfrom, pto)]);
  const W = `day BETWEEN ? AND ?`;
  const [cities, series, heat, regions, countries, sources, campaigns, pages, events, chat, miss, devices, browsers, funnel] = await Promise.all([
    all(`SELECT COALESCE(NULLIF(region,''),'?') r, COALESCE(NULLIF(city,''),'알 수 없음') k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND country='KR' AND ${W} GROUP BY r, k ORDER BY v DESC LIMIT 60`, from, to),
    all(`SELECT day, COUNT(*) pv, COUNT(DISTINCT vid) v FROM hits WHERE kind='pv' AND ${W} GROUP BY day ORDER BY day`, from, to),
    all(`SELECT dow, hour, COUNT(*) c FROM hits WHERE kind='pv' AND ${W} GROUP BY dow, hour`, from, to),
    all(`SELECT COALESCE(NULLIF(region,''),'알 수 없음') k, COUNT(DISTINCT day||vid) v, COUNT(*) pv FROM hits WHERE kind='pv' AND country='KR' AND ${W} GROUP BY k ORDER BY v DESC`, from, to),
    all(`SELECT COALESCE(NULLIF(country,''),'??') k, COUNT(DISTINCT day||vid) v, COUNT(DISTINCT CASE WHEN path LIKE '%/en/%' THEN day||vid END) en FROM hits WHERE kind='pv' AND ${W} GROUP BY k ORDER BY v DESC LIMIT 15`, from, to),
    all(`SELECT CASE WHEN src LIKE 'other:%' THEN 'other' ELSE src END k, COUNT(*) c FROM hits WHERE kind='pv' AND src<>'internal' AND ${W} GROUP BY k ORDER BY c DESC`, from, to),
    all(`SELECT campaign k, COUNT(*) c FROM hits WHERE kind='pv' AND campaign<>'' AND ${W} GROUP BY k ORDER BY c DESC LIMIT 15`, from, to),
    all(`SELECT path k, MAX(title) t, COUNT(*) pv, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND ${W} GROUP BY path ORDER BY pv DESC LIMIT 25`, from, to),
    all(`SELECT ev, label, COUNT(*) c FROM hits WHERE kind='ev' AND ev NOT IN ('chat','chat-miss') AND ${W} GROUP BY ev, label ORDER BY c DESC LIMIT 60`, from, to),
    all(`SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat' AND ${W} GROUP BY label ORDER BY c DESC LIMIT 20`, from, to),
    all(`SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat-miss' AND ${W} GROUP BY label ORDER BY c DESC LIMIT 20`, from, to),
    all(`SELECT device k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND ${W} GROUP BY k ORDER BY v DESC`, from, to),
    all(`SELECT browser k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND ${W} GROUP BY k ORDER BY v DESC`, from, to),
    all(`SELECT 'recruit' f, (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='pv' AND path LIKE '%/recruit/%' AND ${W}) a,
           (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='ev' AND ev='form-start' AND label='apply' AND ${W}) b,
           (SELECT COUNT(*) FROM hits WHERE kind='ev' AND ev='form-ok' AND label='apply' AND ${W}) c
         UNION ALL SELECT 'give', (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='pv' AND path LIKE '%/give/%' AND ${W}),
           (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='ev' AND ev='form-start' AND label='donate' AND ${W}),
           (SELECT COUNT(*) FROM hits WHERE kind='ev' AND ev='form-ok' AND label='donate' AND ${W})`, from, to, from, to, from, to, from, to, from, to, from, to)
  ]);
  const first = await one(`SELECT MIN(day) d FROM hits`);
  return json({ from, to, prev: { from: pfrom, to: pto }, since: first && first.d, cur, prevTotals: prev, cities, series, heat, regions, countries, sources, campaigns, pages, events, chat, miss, devices, browsers, funnel });
}
