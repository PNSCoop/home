/* 로그인한 직원이 자기 비밀번호를 정하거나 바꿈: POST /api/password {password, current?} */
import { json, staffList, commitFiles, REPOS, hashPw, pwRule } from '../_lib.js';
export async function onRequestPost({ request, env, data }) {
  const u = data.user, b = await request.json().catch(() => ({}));
  const bad = pwRule(b.password); if (bad) return json({ error: bad }, 400);
  const list = (await staffList(env, true)).map(x => ({ ...x }));
  let s = list.find(x => x.email === u.email);
  if (s && s.pw && !(b.current && (await hashPw(String(b.current), s.pw.s)).h === s.pw.h)) return json({ error: '지금 비밀번호가 맞지 않습니다.' }, 403);
  if (!s) { s = { name: u.name, email: u.email, role: u.role }; list.push(s); } /* 환경 변수로만 등록된 슈퍼관리자 */
  s.pw = await hashPw(String(b.password));
  await commitFiles(env, REPOS.private, [{ path: 'staff.json', text: JSON.stringify(list, null, 1) }], '비밀번호 변경: ' + s.name, { name: s.name, email: s.email });
  await staffList(env, true).catch(() => {});
  return json({ ok: true });
}
