/* Microsoft 로그인을 마치고 돌아오는 곳: GET /auth/microsoft/callback */
import { staffList, commitFiles, REPOS, makeSession, sessionCookie } from '../../_lib.js';
import { msReady, msRead, msCookie, msClear, msGo, msIdentity, msFind } from '../../_ms.js';
export async function onRequestGet({ request, env }) {
  if (!msReady(request, env)) return msGo('server');
  const q = new URL(request.url).searchParams, f = await msRead(request, env, 'f'), clr = msClear('f');
  if (!f || !q.get('state') || q.get('state') !== f.s) return msGo('expired', [clr]);
  if (q.get('error')) {
    const n = (String(q.get('error_description') || '').match(/AADSTS\d+/) || [''])[0];
    return msGo(n === 'AADSTS65004' || (q.get('error') === 'access_denied' && !n) ? '' : /^AADSTS(65001|90094|90095)$/.test(n) ? 'consent' : /^AADSTS(50020|50105)$/.test(n) ? 'company' : 'server', [clr]);
  }
  try {
    const id = await msIdentity(env, String(q.get('code') || ''), f);
    if (id.error) { console.log('ms-login', id.why); return msGo(id.error, [clr]); }
    const list = (await staffList(env, true)).map(x => ({ ...x })), s = msFind(list, id);
    if (!s) return msGo('new', [clr, await msCookie(env, 'l', { oid: id.oid, upn: id.upn })]);
    if (s.msid !== id.oid || s.ms !== id.upn) { /* 처음이거나 회사 계정 주소가 바뀐 때만 저장 */
      s.msid = id.oid; s.ms = id.upn;
      await commitFiles(env, REPOS.private, [{ path: 'staff.json', text: JSON.stringify(list, null, 1) }], '회사 계정 연결: ' + s.name, { name: s.name, email: s.email });
      await staffList(env, true).catch(() => {});
    }
    return msGo('', [clr, sessionCookie(await makeSession(env, s.email))]);
  } catch (e) { console.log('ms-login', e.message); return msGo('server', [clr]); }
}
