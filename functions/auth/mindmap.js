/* 마인드맵 서버가 입장권을 확인하는 곳: POST /auth/mindmap {ticket} → 누구인지와 임직원 이름·이메일
   유효한 입장권(90초)이 있을 때만 답함. 비밀번호와 권한 정보는 내보내지 않음 */
import { readTicket, whoIs, staffList, authJson } from '../_lib.js';
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const list = (await staffList(env, true)).filter(x => x.email && x.name).map(x => ({ e: String(x.email).toLowerCase(), n: x.name }));
  const supers = String(env.SUPER_ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  /* 명단에 적힌 그대로(대소문자 포함)도 후보에 넣음: 입장권은 명단 표기 그대로 만들어짐 */
  const raw = (await staffList(env)).map(x => x.email).filter(Boolean);
  const u = await whoIs(env, await readTicket(env, b.ticket, [...new Set([...raw, ...list.map(x => x.e), ...supers])]));
  if (!u) return authJson({ error: '입장 시간이 지났습니다. 관리자 화면에서 마인드맵을 다시 눌러 주세요.' }, 401);
  const ue = String(u.email).toLowerCase();
  if (!list.some(x => x.e === ue)) list.push({ e: ue, n: u.name });
  return authJson({ user: { e: ue, n: u.name }, staff: list });
}
