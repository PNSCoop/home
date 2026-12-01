/* /api/* 요청마다 로그인한 직원인지 확인 */
import { accessEmail, whoIs, json } from '../_lib.js';
export async function onRequest(context) {
  try {
    const email = await accessEmail(context.request, context.env);
    const user = await whoIs(context.env, email);
    if (!user) return json({ error: email ? '관리자 명단에 없는 계정입니다: ' + email : '로그인이 필요합니다.' }, 401);
    context.data.user = user;
    return await context.next();
  } catch (e) {
    return json({ error: '중계 프로그램 오류: ' + e.message }, 500);
  }
}
