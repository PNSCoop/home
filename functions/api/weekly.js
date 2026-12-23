/* 관리자: 주간 운영 리포트  GET /api/weekly → 미리보기(받는 사람·제목·본문)  POST /api/weekly → 지금 보내기 */
import { json, CAN } from '../_lib.js';
import { build, send, recipients } from '../_weekly.js';
export async function onRequestGet({ request, env, data }) {
  if (!CAN.approve(data.user)) return json({ error: '승인 권한이 필요합니다.' }, 403);
  const [r, to] = await Promise.all([build(env, new URL(request.url).origin), recipients(env)]);
  return json({ to, subject: r.subject, html: r.html, from: r.from, until: r.to });
}
export async function onRequestPost({ request, env, data }) {
  if (!CAN.approve(data.user)) return json({ error: '승인 권한이 필요합니다.' }, 403);
  const to = await recipients(env);
  if (!to.length) return json({ error: '받는 사람이 정해지지 않았습니다.' }, 400);
  return json(await send(env, new URL(request.url).origin, to));
}
