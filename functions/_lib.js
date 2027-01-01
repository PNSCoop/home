/* 사람과세상 관리자 중계 프로그램 공통 (Cloudflare Pages Functions)
   환경 변수(Cloudflare 설정 화면에서 넣음):
     TEAM_DOMAIN     예: pnscoop.cloudflareaccess.com   (Cloudflare Access 팀 주소)
     ACCESS_AUD      Access 애플리케이션의 AUD 태그
     GH_TOKEN        GitHub 토큰 (home, home-media, home-archive 쓰기 + Actions 쓰기)  ※ 비밀(secret)
     GH_OWNER        PNSCoop
     SUPER_ADMINS    kimsr@pns.or.kr   (쉼표로 여러 명)
     MS_LOGIN_SECRET 관리자 화면 'Microsoft로 로그인'용 클라이언트 암호 값(비밀). 없으면 버튼이 안 보임. functions/_ms.js
     FILES_PROVIDER  webdav(나스, 기본) | onedrive   (첨부 저장소)
     ── onedrive일 때: MS_TENANT, MS_CLIENT_ID, MS_CLIENT_SECRET(비밀), MS_DRIVE_ID, MS_FOLDER
     ── webdav(나스)일 때: DAV_URL(예: https://pns.synology.me:5006/home-files), DAV_USER, DAV_PASS(비밀), FILES_PUBLIC_BASE(예: https://pns.synology.me/home-files)
*/
export const REPOS = { home: 'home', media: 'home-media', private: 'home-archive' };

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

export function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
let certCache = { at: 0, keys: [] };
/* Cloudflare Access가 붙여 주는 로그인 증명(JWT)을 검사하고 이메일을 돌려줌 */
export async function accessEmail(request, env) {
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt || !env.TEAM_DOMAIN) return null;
  const [h, p, s] = jwt.split('.');
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
  if (Date.now() - certCache.at > 3600e3 || !certCache.keys.some(k => k.kid === header.kid)) {
    /* TEAM_DOMAIN에 https:// 나 / 를 붙였거나 앞부분만 넣어도 동작하게 정리 */
    let team = String(env.TEAM_DOMAIN).trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    if (!team.includes('.')) team += '.cloudflareaccess.com';
    /* 로그인 증명에 적힌 발급처(iss)도 후보로: 팀 이름이 같으면 그 주소를 씀 */
    const iss = String(payload.iss || '').replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    const cands = [team];
    if (iss && iss.endsWith('.cloudflareaccess.com') && iss !== team) cands.push(iss);
    let keys = null, why = '';
    for (const host of cands) {
      try {
        const r = await fetch(`https://${host}/cdn-cgi/access/certs`, { headers: { accept: 'application/json' } });
        const t = await r.text();
        try { keys = JSON.parse(t).keys; } catch (e) { keys = null; }
        if (keys) break;
        why += ` [${host} → ${r.status} ${t.replace(/\s+/g, ' ').slice(0, 80)}]`;
      } catch (e) { why += ` [${host} → ${e.message}]`; }
    }
    if (!keys) throw new Error(`로그인 확인 열쇠를 못 받았습니다. 설정값 ${team}, 증명 발급처 ${iss || '없음'}${why}`);
    certCache = { at: Date.now(), keys };
  }
  const jwk = certCache.keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) return null;
  const aud = [].concat(payload.aud || []);
  if (env.ACCESS_AUD && !aud.includes(env.ACCESS_AUD)) return null;
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  /* 이메일이 없는 로그인(예: 이메일 동의 안 한 카카오 계정)은 Cloudflare 사용자 번호로 알아봄 */
  return String(payload.email || '').toLowerCase() || (payload.sub ? 'id:' + payload.sub : null);
}

/* ---------- GitHub ---------- */
export async function gh(env, path, method = 'GET', body) {
  const r = await fetch('https://api.github.com' + path, {
    method,
    headers: { Authorization: 'Bearer ' + env.GH_TOKEN, 'User-Agent': 'pns-admin', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) { const t = await r.text(); const e = new Error(`GitHub ${r.status}: ${t.slice(0, 200)}`); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
export async function readFile(env, repo, path) {
  try {
    const d = await gh(env, `/repos/${env.GH_OWNER}/${repo}/contents/${encodeURI(path)}`);
    const bin = atob(d.content.replace(/\n/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch (e) { if (e.status === 404) return null; throw e; }
}
/* 여러 파일을 한 번의 커밋으로 저장. files: [{path, base64?, text?, delete?}] */
export async function commitFiles(env, repo, files, message, author) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const base = `/repos/${env.GH_OWNER}/${repo}/git`;
      const ref = await gh(env, `${base}/ref/heads/main`);
      const head = await gh(env, `${base}/commits/${ref.object.sha}`);
      const tree = [];
      for (const f of files) {
        if (f.delete) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
        const content = f.base64 != null ? f.base64 : btoa(unescape(encodeURIComponent(f.text)));
        const blob = await gh(env, `${base}/blobs`, 'POST', { content, encoding: 'base64' });
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const t = await gh(env, `${base}/trees`, 'POST', { base_tree: head.tree.sha, tree });
      const c = await gh(env, `${base}/commits`, 'POST', { message, tree: t.sha, parents: [ref.object.sha], author: { name: author.name || author.email, email: author.email, date: new Date().toISOString() } });
      await gh(env, `${base}/refs/heads/main`, 'PATCH', { sha: c.sha });
      return c.sha;
    } catch (e) {
      if (e.status === 422 && attempt < 2) continue; /* 그사이 다른 저장이 끼어들면 다시 시도 */
      throw e;
    }
  }
}

/* ---------- 직원 명단 ---------- */
let staffCache = { at: 0, list: null };
export async function staffList(env, fresh) {
  if (!fresh && staffCache.list && Date.now() - staffCache.at < 60e3) return staffCache.list;
  const t = await readFile(env, REPOS.private, 'staff.json');
  staffCache = { at: Date.now(), list: t ? JSON.parse(t) : [] };
  return staffCache.list;
}
export async function whoIs(env, email) {
  if (!email) return null;
  const supers = String(env.SUPER_ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  const list = await staffList(env);
  const s = list.find(x => x.email === email || (x.kakao && x.kakao === email) || (x.ids || []).includes(email));
  /* 직원 명단에 적힌 권한이 우선. 명단에 없을 때만 환경 변수 SUPER_ADMINS를 슈퍼관리자로 봄 */
  if (s) return { name: s.name, email: s.email, role: s.role || (supers.includes(s.email) ? 'super' : 'writer') };
  if (supers.includes(email)) return { name: email.split('@')[0], email, role: 'super' };
  return null;
}
export const CAN = {
  write: u => !!u,
  approve: u => u && (u.role === 'super' || u.role === 'admin' || u.role === 'approver'),
  staff: u => u && (u.role === 'super' || u.role === 'admin') /* 관리자: 슈퍼관리자와 같은 모든 기능 */
};

/* ---------- 이메일 + 비밀번호 로그인 (직원 명단의 비밀번호, 서명한 쿠키) ---------- */
const enc = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
async function sessKey(env) {
  const seed = await crypto.subtle.digest('SHA-256', enc.encode('pns-session:' + (env.SESSION_SECRET || env.GH_TOKEN || '')));
  return crypto.subtle.importKey('raw', seed, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
export async function sig(env, data) { return hex(await crypto.subtle.sign('HMAC', await sessKey(env), enc.encode(data))); }
export const SESSION_HOURS = 12;
export async function makeSession(env, email) {
  const body = b64u(JSON.stringify({ e: email, x: Date.now() + SESSION_HOURS * 3600e3 }));
  return body + '.' + await sig(env, body);
}
/* 마인드맵·성과관리(나스)로 넘어갈 때 쓰는 90초짜리 입장권. kind가 다르면 서로 바꿔 쓸 수 없음. 누구인지는 뜻 없는 번호로만 적고, 로그인 쿠키와 서명 재료가 달라 서로 바꿔 쓸 수 없음 */
const ticketNo = async (env, who, kind) => (await sig(env, kind + '-no:' + who)).slice(0, 32);
export async function makeTicket(env, who, kind = 'mindmap') {
  const body = b64u(JSON.stringify({ i: await ticketNo(env, who, kind), x: Date.now() + 90e3, j: hex(crypto.getRandomValues(new Uint8Array(8))) }));
  return body + '.' + await sig(env, kind + ':' + body);
}
export async function readTicket(env, t, people, kind = 'mindmap') {
  const [body, s] = String(t || '').split('.');
  if (!body || !s || s !== await sig(env, kind + ':' + body)) return null;
  let p; try { p = JSON.parse(unb64u(body)); } catch (e) { return null; }
  if (!(p.x > Date.now())) return null;
  for (const who of people) if (await ticketNo(env, who, kind) === p.i) return who;
  return null;
}
export function sessionCookie(value, maxAge) {
  return `pns_s=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge == null ? SESSION_HOURS * 3600 : maxAge}`;
}
export async function sessionEmail(request, env) {
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)pns_s=([^;]+)/);
  if (!m) return null;
  const [body, s] = m[1].split('.');
  if (!body || !s || s !== await sig(env, body)) return null;
  try { const p = JSON.parse(unb64u(body)); return p.x > Date.now() ? String(p.e || '').toLowerCase() : null; } catch (e) { return null; }
}
export async function hashPw(pw, saltHex) {
  const salt = saltHex || hex(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return { s: salt, h: hex(bits) };
}
export function pwRule(pw) {
  pw = String(pw || '');
  if (pw.length < 8) return '비밀번호는 8자 이상으로 만들어 주세요.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return '비밀번호에 영문과 숫자를 함께 넣어 주세요.';
  return null;
}
export function authJson(data, status, cookie) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (cookie) h['Set-Cookie'] = cookie;
  return new Response(JSON.stringify(data), { status: status || 200, headers: h });
}
