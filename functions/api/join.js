/* 초대 메일의 연결 링크: 지금 로그인한 계정(카카오 등)을 초대받은 직원에게 연결
   POST /api/join {token} */
import { json, staffList, commitFiles, REPOS } from '../_lib.js';
export async function onRequestPost({ request, env, data }) {
  const ident = data.ident;
  if (!ident) return json({ error: '로그인이 필요합니다.' }, 401);
  const { token } = await request.json().catch(() => ({}));
  if (!token || String(token).length < 20) return json({ error: '초대 링크가 올바르지 않습니다.' }, 400);
  const list = (await staffList(env, true)).map(x => ({ ...x }));
  const s = list.find(x => x.invite === token);
  if (!s) return json({ error: '이미 사용했거나 취소된 초대 링크입니다. 슈퍼관리자에게 다시 요청해 주세요.' }, 404);
  if (s.inviteExp && Date.now() > s.inviteExp) return json({ error: '초대 링크 기간(7일)이 지났습니다. 슈퍼관리자에게 다시 요청해 주세요.' }, 410);
  if (list.some(x => x !== s && (x.email === ident || x.kakao === ident || (x.ids || []).includes(ident)))) return json({ error: '이 로그인 계정은 이미 다른 직원에게 연결되어 있습니다.' }, 409);
  s.ids = Array.from(new Set([].concat(s.ids || [], ident === s.email ? [] : [ident])));
  if (!ident.startsWith('id:') && ident !== s.email && !s.kakao) s.kakao = ident;
  delete s.invite; delete s.inviteExp;
  s.joined = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  await commitFiles(env, REPOS.private, [{ path: 'staff.json', text: JSON.stringify(list, null, 1) }], '직원 로그인 연결: ' + s.name, { name: s.name, email: 'noreply@pns.or.kr' });
  await staffList(env, true).catch(() => {});
  return json({ ok: true, name: s.name });
}
