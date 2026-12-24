/* 직원 명단 읽기 (비공개 저장소). 비밀번호 값은 내보내지 않고 '있음' 여부만 */
import { json, staffList, CAN } from '../_lib.js';
export async function onRequestGet({ env, data }) {
  if (!CAN.staff(data.user)) return json({ error: '슈퍼관리자·관리자만 볼 수 있습니다.' }, 403);
  const list = (await staffList(env, true)).map(x => { const { pw, msid, ...rest } = x; return { ...rest, hasPw: !!(pw && pw.h), hasMs: !!msid }; });
  return json({ staff: list });
}
