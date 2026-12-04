/* 비밀번호 설정 링크: POST /auth/setpw {token, password}
   관리자가 직원·권한 화면에서 만든 1회용 링크(7일)로 비밀번호를 정하고 바로 로그인 */
import { staffList, commitFiles, REPOS, hashPw, pwRule, makeSession, sessionCookie, authJson } from '../_lib.js';
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const token = String(b.token || ''), pw = String(b.password || '');
  if (token.length < 20) return authJson({ error: '링크가 올바르지 않습니다.' }, 400);
  const bad = pwRule(pw); if (bad) return authJson({ error: bad }, 400);
  const list = (await staffList(env, true)).map(x => ({ ...x }));
  const s = list.find(x => x.invite === token);
  if (!s) return authJson({ error: '이미 사용했거나 취소된 링크입니다. 관리자에게 다시 요청해 주세요.' }, 404);
  if (s.inviteExp && Date.now() > s.inviteExp) return authJson({ error: '링크 기간(7일)이 지났습니다. 관리자에게 다시 요청해 주세요.' }, 410);
  s.pw = await hashPw(pw);
  delete s.invite; delete s.inviteExp;
  s.joined = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  await commitFiles(env, REPOS.private, [{ path: 'staff.json', text: JSON.stringify(list, null, 1) }], '비밀번호 설정: ' + s.name, { name: s.name, email: s.email });
  await staffList(env, true).catch(() => {});
  return authJson({ ok: true, name: s.name }, 200, sessionCookie(await makeSession(env, s.email)));
}
