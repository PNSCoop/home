/* 회사 계정으로 처음 들어온 직원: GET → 어떤 계정인지, POST {email, password} → 쓰던 비밀번호로 한 번 확인하고 연결 */
import { staffList, commitFiles, REPOS, hashPw, makeSession, sessionCookie, authJson } from '../../_lib.js';
import { msReady, msRead, msClear, msFree, msOff } from '../../_ms.js';
export async function onRequestGet({ request, env }) { const l = await msRead(request, env, 'l'); return authJson({ upn: l ? l.upn : '' }); }
export async function onRequestPost({ request, env }) {
  if (!msReady(request, env)) return msOff();
  const id = await msRead(request, env, 'l'); if (!id) return authJson({ error: '시간이 지났습니다. Microsoft로 로그인을 다시 눌러 주세요.' }, 410);
  const b = await request.json().catch(() => ({})), email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  const list = (await staffList(env, true)).map(x => ({ ...x })), s = email && list.find(x => x.email === email);
  if (!(s && s.pw && s.pw.s && pw && (await hashPw(pw, s.pw.s)).h === s.pw.h)) { await new Promise(r => setTimeout(r, 900)); return authJson({ error: '이메일 또는 비밀번호가 맞지 않습니다.' }, 401); }
  if (!msFree(list, s, id)) return authJson({ error: '이 직원이나 회사 계정은 이미 다른 쪽과 연결되어 있습니다. 관리자에게 문의하세요.' }, 409);
  s.msid = id.oid; s.ms = id.upn;
  await commitFiles(env, REPOS.private, [{ path: 'staff.json', text: JSON.stringify(list, null, 1) }], '회사 계정 연결: ' + s.name, { name: s.name, email: s.email });
  await staffList(env, true).catch(() => {});
  const r = authJson({ ok: true, name: s.name }, 200, sessionCookie(await makeSession(env, s.email)));
  r.headers.append('Set-Cookie', msClear('l')); return r;
}
