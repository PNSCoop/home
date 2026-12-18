/* 방문 기록 받기: POST /t  (홈페이지 모든 페이지의 assets/stats.js가 보냄)
   개인정보는 남기지 않습니다: IP·쿠키 저장 없음. 같은 날 같은 기기를 한 명으로 세기 위해
   (IP+브라우저+날짜)를 비밀값과 섞은 짧은 해시만 남기고, 날짜가 바뀌면 이어 볼 수 없습니다.
   저장소: Cloudflare D1 (바인딩 이름 STATS). 연결 전에는 조용히 무시합니다. */
const ALLOW = ['https://www.pns.or.kr', 'https://pns.or.kr', 'https://pnscoop.github.io', 'https://pns-home.pages.dev', 'http://localhost:8811'];
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|kakaotalk-scrap|yeti|daum(oa)?|bingpreview|python|curl|wget|axios|node-fetch/i;

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return ALLOW.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : {};
}
/* 서울은 Cloudflare가 도시를 'Seoul'까지만 알려 주는 일이 많아, 위·경도로 가장 가까운 구청을 골라 구를 추정합니다.
   서울시청 근처 기본 좌표(도시 단위 위치)는 구를 알 수 없는 것으로 봅니다. */
const SEOUL_GU = [['Jongno',37.5735,126.9790],['Jung',37.5641,126.9979],['Yongsan',37.5326,126.9905],['Seongdong',37.5634,127.0369],['Gwangjin',37.5385,127.0823],['Dongdaemun',37.5744,127.0400],['Jungnang',37.6066,127.0927],['Seongbuk',37.5894,127.0167],['Gangbuk',37.6397,127.0256],['Dobong',37.6688,127.0471],['Nowon',37.6542,127.0568],['Eunpyeong',37.6027,126.9291],['Seodaemun',37.5791,126.9368],['Mapo',37.5663,126.9019],['Yangcheon',37.5170,126.8664],['Gangseo',37.5510,126.8495],['Guro',37.4954,126.8874],['Geumcheon',37.4569,126.8955],['Yeongdeungpo',37.5264,126.8962],['Dongjak',37.5124,126.9393],['Gwanak',37.4784,126.9516],['Seocho',37.4837,127.0324],['Gangnam',37.5173,127.0473],['Songpa',37.5145,127.1059],['Gangdong',37.5301,127.1238]];
function seoulGu(cf) {
  const la = +cf.latitude, lo = +cf.longitude;
  if (!la || !lo || (Math.abs(la - 37.5665) < 0.006 && Math.abs(lo - 126.978) < 0.006)) return '';
  let best = '', bd = 1e9;
  for (const [k, a, b] of SEOUL_GU) { const d = (la - a) ** 2 + ((lo - b) * 0.79) ** 2; if (d < bd) { bd = d; best = k; } }
  return Math.sqrt(bd) < 0.05 ? best + '-gu' : '';
}
function cityOf(cf) {
  const c = String(cf.city || ''), r = String(cf.region || '');
  if (/^seoul/i.test(r) && (!c || /^seoul/i.test(c))) return seoulGu(cf) || c;
  return c;
}
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

export const SCHEMA = `CREATE TABLE IF NOT EXISTS hits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL, day TEXT NOT NULL, hour INTEGER, dow INTEGER,
  kind TEXT NOT NULL, path TEXT, title TEXT, ev TEXT, label TEXT,
  ref TEXT, src TEXT, campaign TEXT,
  country TEXT, region TEXT, city TEXT,
  device TEXT, browser TEXT, vid TEXT, newv INTEGER, dur INTEGER, site TEXT
);
CREATE INDEX IF NOT EXISTS hits_day ON hits(day);
CREATE INDEX IF NOT EXISTS hits_kind_day ON hits(kind, day);`;

let ready = false;
export async function ensure(db) {
  if (ready) return;
  for (const q of SCHEMA.split(';').map(x => x.trim()).filter(Boolean)) await db.prepare(q).run();
  ready = true;
}

function source(ref, host) {
  if (!ref) return 'direct';
  let h = '';
  try { h = new URL(ref).hostname.replace(/^www\./, ''); } catch (e) { return 'other'; }
  if (!h || h === host || /(^|\.)pns\.or\.kr$|pnscoop\.github\.io|pns-home\.pages\.dev/.test(h)) return 'internal';
  if (/naver\.com|naver\.me/.test(h)) return /search\.naver/.test(h) ? 'naver-search' : 'naver';
  if (/google\./.test(h)) return 'google';
  if (/daum\.net|kakao\.com/.test(h)) return /kakao/.test(h) ? 'kakao' : 'daum';
  if (/bing\.com/.test(h)) return 'bing';
  if (/facebook\.com|fb\.com/.test(h)) return 'facebook';
  if (/instagram\.com/.test(h)) return 'instagram';
  if (/youtube\.com|youtu\.be/.test(h)) return 'youtube';
  if (/stibee\.com|stib\.ee/.test(h)) return 'newsletter';
  if (/blog\.naver|tistory|brunch/.test(h)) return 'blog';
  return 'other:' + h.slice(0, 40);
}
function device(ua, sw) {
  if (/ipad|tablet/i.test(ua) || (sw >= 700 && sw < 1024 && /android/i.test(ua))) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'mobile';
  return 'pc';
}
function browser(ua) {
  if (/KAKAOTALK/i.test(ua)) return '카카오톡';
  if (/NAVER\(inapp|Whale/i.test(ua)) return /Whale/i.test(ua) ? '웨일' : '네이버앱';
  if (/SamsungBrowser/i.test(ua)) return '삼성인터넷';
  if (/Edg\//.test(ua)) return '엣지';
  if (/Chrome\//.test(ua)) return '크롬';
  if (/Safari\//.test(ua)) return '사파리';
  if (/Firefox\//.test(ua)) return '파이어폭스';
  return '기타';
}

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: { ...cors(request), 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type' } });
}

export async function onRequestPost({ request, env }) {
  const done = () => new Response(null, { status: 204, headers: cors(request) });
  try {
    if (!env.STATS) return done();
    const ua = request.headers.get('User-Agent') || '';
    if (BOT.test(ua)) return done();
    const txt = await request.text();
    if (txt.length > 4000) return done();
    const b = JSON.parse(txt || '{}');
    const kind = ['pv', 'ev', 'leave'].includes(b.k) ? b.k : null;
    if (!kind) return done();
    const now = Date.now(), k = new Date(now + 9 * 3600e3);
    const day = k.toISOString().slice(0, 10), hour = k.getUTCHours(), dow = k.getUTCDay();
    const cf = request.cf || {};
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const salt = env.SESSION_SECRET || env.GH_TOKEN || 'pns';
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([ip, ua, day, salt].join('|')));
    const vid = Array.from(new Uint8Array(h).slice(0, 8), x => x.toString(16).padStart(2, '0')).join('');
    let host = ''; try { host = new URL(request.headers.get('Origin') || 'https://www.pns.or.kr').hostname; } catch (e) {}
    const sw = +b.sw || 0;
    const db = env.STATS;
    await ensure(db);
    await db.prepare(`INSERT INTO hits (ts,day,hour,dow,kind,path,title,ev,label,ref,src,campaign,country,region,city,device,browser,vid,newv,dur,site)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
      now, day, hour, dow, kind, clip(b.p, 200), clip(b.ti, 120), clip(b.e, 40), clip(b.l, 160),
      clip(b.r, 300), kind === 'pv' ? source(b.r, host) : null, clip(b.c, 60),
      clip(cf.country, 4), clip(cf.region, 60), clip(cityOf(cf), 60),
      device(ua, sw), browser(ua), vid, b.n ? 1 : 0, Math.min(+b.d || 0, 3600), clip(host, 40)
    ).run();
    /* 기록은 지우지 않고 계속 보관합니다 */
    return done();
  } catch (e) {
    return done();
  }
}
