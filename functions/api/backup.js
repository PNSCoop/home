/* 관리자 메뉴 '하드 백업'
   GET → 로그인한 직원에게 입장권(올린 사람 표시값·이메일·이름·슈퍼관리자 여부를 서명, 3시간)과 나스 주소.
   파일은 브라우저가 나스(pns-backup.php)로 바로 보내고 받음. 본인과 슈퍼관리자만 볼 수 있음(나스 프로그램이 확인)
   환경 변수: NAS_SECRET, NAS_ENDPOINT (첨부 올리기와 같은 값) */
import { json } from '../_lib.js';
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = a => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function onRequestGet({ env, data }) {
  if (!env.NAS_SECRET || !env.NAS_ENDPOINT) return json({ error: '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.' }, 501);
  const u = data.user;
  if (u.role === 'guest') return json({ error: '정식 직원만 쓸 수 있는 메뉴입니다.' }, 403);
  const email = String(u.email || '').toLowerCase();
  const o = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pnsbackup|' + email))).slice(0, 16);
  const body = b64(JSON.stringify({ o, e: email, n: u.name || '', a: u.role === 'super' ? 1 : 0, x: Math.floor(Date.now() / 1000) + 10800 }));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NAS_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('backup1|' + body)));
  return json({ ticket: body + '.' + sig, owner: o, super: u.role === 'super', endpoint: String(env.NAS_ENDPOINT).replace(/[^/]*$/, 'pns-backup.php') });
}
