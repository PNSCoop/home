/* 관리자: 검색엔진 노출 통계  GET /api/search?from=YYYY-MM-DD&to=YYYY-MM-DD
   - Google Search Console: Cloudflare 비밀값 GSC_KEY(서비스 계정 JSON, 서치 콘솔 '제한됨' 권한)가 있으면 API로 바로 가져온다.
   - Bing 웹마스터 도구: 비밀값 BING_KEY(API 키)가 있으면 API로 가져온다.
   - 키가 없으면 비공개 저장소 search/snapshot.json(직원이 웹마스터 도구에서 옮겨 둔 값)을 보여 준다.
   - 네이버·다음은 공개 API가 없어 스냅숏만 쓴다. */
import { json, readFile, REPOS } from '../_lib.js';

const SITE = 'https://www.pns.or.kr/';
const D = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? s : null;
function shift(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(new TextEncoder().encode(s));

async function googleToken(env) {
  const sa = JSON.parse(env.GSC_KEY);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64uStr(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + body + '.' + b64u(sig) });
  const j = await r.json();
  if (!j.access_token) throw new Error('구글 인증 실패: ' + (j.error_description || j.error || r.status));
  return j.access_token;
}

async function google(env, from, to) {
  const tok = await googleToken(env);
  const q = (dims, rows = 25) => fetch('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(SITE) + '/searchAnalytics/query', {
    method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' },
    body: JSON.stringify({ startDate: from, endDate: to, dimensions: dims, rowLimit: rows, dataState: 'all' })
  }).then(async r => { const j = await r.json(); if (j.error) throw new Error('서치 콘솔: ' + j.error.message); return j.rows || []; });
  const [tot, days, queries, pages, countries, devices, cq] = await Promise.all([q([], 1), q(['date'], 500), q(['query'], 25), q(['page'], 15), q(['country'], 12), q(['device'], 5), q(['country', 'query'], 1000)]);
  const countryQueries = {};
  cq.forEach(r => { (countryQueries[r.keys[0]] = countryQueries[r.keys[0]] || []).push({ k: r.keys[1], clicks: r.clicks, impr: r.impressions, pos: Math.round(r.position * 10) / 10 }); });
  Object.keys(countryQueries).forEach(k => { countryQueries[k] = countryQueries[k].sort((a, b) => b.clicks - a.clicks || b.impr - a.impr).slice(0, 30); });
  const t = tot[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  const row = r => ({ k: r.keys[0], clicks: r.clicks, impr: r.impressions, pos: Math.round(r.position * 10) / 10 });
  return {
    source: 'api', from, to,
    totals: { clicks: t.clicks, impr: t.impressions, ctr: Math.round(t.ctr * 1000) / 10, pos: Math.round(t.position * 10) / 10 },
    series: days.map(r => ({ day: r.keys[0], clicks: r.clicks, impr: r.impressions })),
    queries: queries.map(row), pages: pages.map(row), countries: countries.map(row), devices: devices.map(row), countryQueries
  };
}

async function bing(env, from, to) {
  const call = m => fetch('https://ssl.bing.com/webmaster/api.svc/json/' + m + '?siteUrl=' + encodeURIComponent(SITE) + '&apikey=' + encodeURIComponent(env.BING_KEY)).then(async r => { if (!r.ok) throw new Error('Bing ' + m + ' ' + r.status); return (await r.json()).d || []; });
  const day = s => { const m = /Date\((\d+)/.exec(s || ''); return m ? new Date(+m[1] + 9 * 3600e3).toISOString().slice(0, 10) : ''; };
  const [traffic, qs, ps] = await Promise.all([call('GetRankAndTrafficStats'), call('GetQueryStats'), call('GetPageStats')]);
  const inR = x => { const d = day(x.Date); return d >= from && d <= to; };
  const series = traffic.filter(inR).map(x => ({ day: day(x.Date), clicks: x.Clicks || 0, impr: x.Impressions || 0 })).sort((a, b) => a.day < b.day ? -1 : 1);
  const agg = (list) => { const M = {}; list.filter(inR).forEach(x => { const k = x.Query; const o = M[k] || (M[k] = { k, clicks: 0, impr: 0, ps: 0 }); o.clicks += x.Clicks || 0; o.impr += x.Impressions || 0; o.ps += (x.AvgImpressionPosition || 0) * (x.Impressions || 0); }); return Object.values(M).map(o => ({ k: o.k, clicks: o.clicks, impr: o.impr, pos: o.impr ? Math.round(o.ps / o.impr * 10) / 10 : 0 })).sort((a, b) => b.clicks - a.clicks || b.impr - a.impr).slice(0, 25); };
  const clicks = series.reduce((a, r) => a + r.clicks, 0), impr = series.reduce((a, r) => a + r.impr, 0);
  const queries = agg(qs), pages = agg(ps).slice(0, 15);
  const pw = queries.reduce((a, r) => a + r.pos * r.impr, 0), iw = queries.reduce((a, r) => a + r.impr, 0);
  return { source: 'api', from, to, totals: { clicks, impr, ctr: impr ? Math.round(clicks / impr * 1000) / 10 : 0, pos: iw ? Math.round(pw / iw * 10) / 10 : 0 }, series, queries, pages, countries: [], devices: [] };
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const to = D(u.searchParams.get('to')) || today;
  const from = D(u.searchParams.get('from')) || shift(to, -29);
  let snap = {};
  try { const f = await readFile(env, REPOS.private, 'search/snapshot.json'); if (f) snap = JSON.parse(f); } catch (e) { /* 스냅숏 없음 */ }
  const out = { from, to, setup: { google: !!env.GSC_KEY, bing: !!env.BING_KEY }, engines: {} };
  const run = async (name, fn, ok) => {
    if (ok) { try { out.engines[name] = await fn(env, from, to); return; } catch (e) { out.engines[name] = { error: e.message }; } }
    if (snap[name]) out.engines[name] = Object.assign({ source: 'snapshot' }, snap[name], out.engines[name] && out.engines[name].error ? { error: out.engines[name].error } : {});
  };
  await Promise.all([run('google', google, !!env.GSC_KEY), run('bing', bing, !!env.BING_KEY)]);
  ['naver', 'daum'].forEach(k => { if (snap[k]) out.engines[k] = Object.assign({ source: 'snapshot' }, snap[k]); });
  return json(out);
}
