/* 관리자 화면의 Microsoft(회사 계정) 로그인 공통
   Cloudflare 비밀값 MS_LOGIN_SECRET(Entra 앱 '사람과세상 업무시스템'의 클라이언트 암호 '값')이 있을 때만 켜짐.
   아래 두 번호는 비밀이 아님. 첨부 저장소용 MS_CLIENT_ID 등과는 별개 */
import { sig, b64urlToBytes, authJson } from './_lib.js';
const TENANT = 'd68ac32c-fbc6-4c26-9493-1fe091dc3c04', CLIENT = '28205618-f411-40cd-a76a-1058abf561c9';
const HOST = env => String(env.MS_LOGIN_HOST || 'https://login.microsoftonline.com').replace(/\/$/, '');
const BACK = env => String(env.MS_LOGIN_REDIRECT || 'https://www.pns.or.kr/auth/microsoft/callback');
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const enc = new TextEncoder(), dec = new TextDecoder();
/* 등록해 둔 주소(www.pns.or.kr)로 들어왔을 때만 씀 */
export const msReady = (request, env) => !!env.MS_LOGIN_SECRET && new URL(request.url).host === new URL(BACK(env)).host;

/* 10분짜리 서명한 쿠키. kind가 다르면 서로 바꿔 쓸 수 없음 */
export async function msCookie(env, kind, data) {
  const body = b64(enc.encode(JSON.stringify({ ...data, x: Date.now() + 600e3 })));
  return `pns_ms_${kind}=${body}.${await sig(env, 'ms-' + kind + ':' + body)}; Path=/auth/microsoft; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
}
export const msClear = kind => `pns_ms_${kind}=; Path=/auth/microsoft; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
export async function msRead(request, env, kind) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)pns_ms_' + kind + '=([\\w-]+)\\.([0-9a-f]{64})'));
  if (!m || m[2] !== await sig(env, 'ms-' + kind + ':' + m[1])) return null;
  try { const p = JSON.parse(dec.decode(b64urlToBytes(m[1]))); return p.x > Date.now() ? p : null; } catch (e) { return null; }
}
export function msGo(what, cookies = []) {
  const h = new Headers({ Location: '/admin/' + (what ? '#ms=' + what : ''), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  cookies.forEach(c => h.append('Set-Cookie', c));
  return new Response(null, { status: 302, headers: h });
}
export async function msStart(env, pick) {
  const f = { s: rnd(32), n: rnd(32), v: rnd(48) };
  const q = new URLSearchParams({ client_id: CLIENT, response_type: 'code', response_mode: 'query', redirect_uri: BACK(env), scope: 'openid profile email', state: f.s, nonce: f.n, code_challenge: b64(await crypto.subtle.digest('SHA-256', enc.encode(f.v))), code_challenge_method: 'S256', ...(pick ? { prompt: 'select_account' } : {}) });
  return { url: `${HOST(env)}/${TENANT}/oauth2/v2.0/authorize?${q}`, cookie: await msCookie(env, 'f', f) };
}
/* 돌아온 코드를 신분 확인서(ID 토큰)로 바꾸고 검증. 문제가 있으면 { error, why }. 기록에는 비밀값·코드·토큰을 남기지 않음 */
export async function msIdentity(env, code, f) {
  const r = await fetch(`${HOST(env)}/${TENANT}/oauth2/v2.0/token`, { method: 'POST', body: new URLSearchParams({ client_id: CLIENT, client_secret: env.MS_LOGIN_SECRET, grant_type: 'authorization_code', code, redirect_uri: BACK(env), code_verifier: f.v, scope: 'openid profile email' }) });
  const j = await r.json().catch(() => ({}));
  if (!j.id_token) { const n = (String(j.error_description || '').match(/AADSTS\d+/) || [''])[0]; return { error: n === 'AADSTS7000222' || n === 'AADSTS7000215' ? 'key' : 'server', why: 'token ' + r.status + ' ' + n }; }
  const P = String(j.id_token).split('.'); let h, c;
  try { h = JSON.parse(dec.decode(b64urlToBytes(P[0]))); c = JSON.parse(dec.decode(b64urlToBytes(P[1]))); } catch (e) { return { error: 'server', why: 'id_token' }; }
  if (P.length !== 3 || h.alg !== 'RS256' || typeof h.kid !== 'string') return { error: 'server', why: 'alg' };
  const iss = `${HOST(env)}/${TENANT}/v2.0`, k = await fetch(`${HOST(env)}/${TENANT}/discovery/v2.0/keys`).then(x => x.json()).catch(() => ({}));
  const jwk = (k.keys || []).find(x => x.kid === h.kid && x.kty === 'RSA' && (!x.use || x.use === 'sig') && (!x.issuer || x.issuer.replace('{tenantid}', TENANT) === iss));
  if (!jwk) return { error: 'server', why: 'key' };
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(P[2]), enc.encode(P[0] + '.' + P[1]))) return { error: 'server', why: 'signature' };
  if (c.iss !== iss || c.tid !== TENANT) return { error: 'company', why: 'tenant' };
  if (c.aud !== CLIENT || !f.n || c.nonce !== f.n) return { error: 'server', why: 'aud/nonce' };
  const t = Date.now() / 1000; if (!(c.exp > t - 300) || (c.nbf && c.nbf > t + 300)) return { error: 'server', why: 'time' };
  const upn = String(c.preferred_username || '').toLowerCase();
  if ((c.idp && !String(c.idp).includes(TENANT)) || upn.includes('#ext#') || c.acct === 1) return { error: 'company', why: 'guest' };
  if (!/^[0-9a-f-]{36}$/.test(String(c.oid || ''))) return { error: 'server', why: 'oid' };
  return { oid: c.oid, upn };
}
/* 직원 명단에서 찾기: 고유번호 → 적어 둔 회사 계정 → 법인 이메일. 이미 다른 회사 계정이 이어진 직원에게는 붙이지 않음 */
const one = l => l.length === 1 ? l[0] : null, low = v => String(v || '').toLowerCase();
export function msFind(list, id) {
  const a = one(list.filter(x => x.msid && x.msid === id.oid)); if (a) return a;
  return (id.upn && [one(list.filter(x => low(x.ms) === id.upn)), one(list.filter(x => low(x.email) === id.upn))].find(x => x && msFree(list, x, id))) || null;
}
export function msFree(list, s, id) {
  if (list.some(x => x !== s && ((x.msid && x.msid === id.oid) || (id.upn && low(x.ms) === id.upn)))) return false;
  return s.msid ? s.msid === id.oid : !s.ms || low(s.ms) === id.upn;
}
export const msOff = () => authJson({ error: 'Microsoft 로그인이 아직 준비되지 않았습니다.' }, 404);
