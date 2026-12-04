/* /api/* 요청마다 로그인한 직원인지 확인
   단, /api/join 은 아직 명단에 연결되지 않은 로그인도 받습니다(초대 메일의 연결 링크). */
import { accessEmail, whoIs, json } from '../_lib.js';
export async function onRequest(context) {
  try {
    const email = await accessEmail(context.request, context.env);
    const user = await whoIs(context.env, email);
    if (!user) {
      if (email && new URL(context.request.url).pathname.replace(/\/$/, '').endsWith('/api/join')) { context.data.ident = email; return await context.next(); }
      return json({ error: email ? '관리자 명단에 없는 계정입니다' + (email.startsWith('id:') ? '. 슈퍼관리자에게 초대 메일을 받아 링크로 연결해 주세요.' : ': ' + email) : '로그인이 필요합니다.', ident: email || null }, 401);
    }
    context.data.user = user;
    context.data.ident = email;
    return await context.next();
  } catch (e) {
    return json({ error: '중계 프로그램 오류: ' + e.message }, 500);
  }
}
