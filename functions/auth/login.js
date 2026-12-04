/* 관리자 로그인: POST /auth/login {email, password} → 쿠키 */
import { staffList, hashPw, makeSession, sessionCookie, authJson } from '../_lib.js';
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  const s = email && (await staffList(env, true)).find(x => x.email === email);
  let ok = false;
  if (s && s.pw && s.pw.s && pw) ok = (await hashPw(pw, s.pw.s)).h === s.pw.h;
  if (!ok) {
    await new Promise(r => setTimeout(r, 900)); /* 마구 넣어 보기 늦추기 */
    return authJson({ error: s && !s.pw ? '아직 비밀번호가 없습니다. 관리자에게 비밀번호 설정 링크를 받아 주세요.' : '이메일 또는 비밀번호가 맞지 않습니다.' }, 401);
  }
  return authJson({ ok: true, name: s.name }, 200, sessionCookie(await makeSession(env, email)));
}
