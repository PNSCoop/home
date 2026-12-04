/* /api/* 요청마다 로그인한 직원인지 확인
   1) 이메일+비밀번호로 로그인해 받은 쿠키  2) (옮겨 가는 동안) Cloudflare Access 로그인 */
import { accessEmail, sessionEmail, whoIs, json } from '../_lib.js';
export async function onRequest(context) {
  try {
    const email = (await sessionEmail(context.request, context.env)) || (await accessEmail(context.request, context.env).catch(() => null));
    const user = await whoIs(context.env, email);
    if (!user) return json({ error: email ? '관리자 명단에 없는 계정입니다: ' + email : '로그인이 필요합니다.', login: true }, 401);
    context.data.user = user;
    context.data.ident = email;
    return await context.next();
  } catch (e) {
    return json({ error: '중계 프로그램 오류: ' + e.message }, 500);
  }
}
