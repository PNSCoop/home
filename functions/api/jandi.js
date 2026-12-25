/* 관리자 메뉴 '잔디 보관함'
   GET  → 로그인한 직원에게 15분짜리 입장권(잔디 멤버 번호를 서명)과 나스 주소. 글·첨부는 브라우저가 나스(pns-jandi.php)에서 바로 받음
   POST {map:{"법인 이메일": 잔디 멤버 번호}} → 직원 연결 저장(슈퍼관리자). 비공개 저장소 jandi-map.json
   환경 변수: NAS_SECRET, NAS_ENDPOINT (첨부 올리기와 같은 값) */
import { json, readFile, commitFiles, staffList, REPOS } from '../_lib.js';
const FILE = 'jandi-map.json', isSuper = u => u.role === 'super', low = v => String(v || '').toLowerCase();
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function load(env) { const t = await readFile(env, REPOS.private, FILE); return t ? JSON.parse(t) : {}; }
async function ticket(env, m, a) {
  const body = b64(JSON.stringify({ m, a: a ? 1 : 0, x: Math.floor(Date.now() / 1000) + 900 }));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NAS_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('jandi1|' + body));
  return body + '.' + [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function onRequestGet({ env, data }) {
  if (!env.NAS_SECRET || !env.NAS_ENDPOINT) return json({ error: '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.' }, 501);
  const map = await load(env), sup = isSuper(data.user), me = Number(map[low(data.user.email)]) || 0;
  if (!me && !sup) return json({ member: 0 });
  return json({ member: me, super: sup, ticket: await ticket(env, me, sup), endpoint: String(env.NAS_ENDPOINT).replace(/[^/]*$/, 'pns-jandi.php'), ...(sup ? { map } : {}) });
}
export async function onRequestPost({ request, env, data }) {
  if (!isSuper(data.user)) return json({ error: '슈퍼관리자만 바꿀 수 있습니다.' }, 403);
  const b = await request.json().catch(() => ({})), staff = new Set((await staffList(env, true)).map(x => low(x.email))), map = {}, used = new Set();
  for (const [k, v] of Object.entries(b.map && typeof b.map === 'object' ? b.map : {})) {
    const e = low(k), id = Number(v); if (!id) continue;
    if (!staff.has(e) || !Number.isSafeInteger(id) || id < 0) return json({ error: '직원 명단에 없는 계정이거나 잘못된 번호입니다.' }, 400);
    if (used.has(id)) return json({ error: '한 잔디 멤버를 두 직원에게 이을 수 없습니다.' }, 400);
    used.add(id); map[e] = id;
  }
  await commitFiles(env, REPOS.private, [{ path: FILE, text: JSON.stringify(map, null, 1) }], `잔디 보관함 직원 연결 (${data.user.name})`, data.user);
  return json({ ok: true, map });
}
