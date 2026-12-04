/* 직원 명단 읽기 (비공개 저장소) */
import { json, staffList, CAN } from '../_lib.js';
export async function onRequestGet({ env, data }) {
  if (!CAN.staff(data.user)) return json({ error: '슈퍼관리자·관리자만 볼 수 있습니다.' }, 403);
  return json({ staff: await staffList(env, true) });
}
