/* 관리자 메뉴 '마인드맵': 로그인한 직원에게 입장권을 붙여 나스의 마인드맵으로 보냄
   주소는 공개 저장소에 적지 않고 비공개 저장소의 mindmap.json {"url": "https://…/"} 에서 읽음 */
import { readFile, REPOS, makeTicket } from '../_lib.js';
export async function onRequestGet({ env, data }) {
  const t = await readFile(env, REPOS.private, 'mindmap.json');
  const base = t ? String(JSON.parse(t).url || '') : '';
  if (!/^https:\/\//.test(base)) return new Response('마인드맵 주소가 아직 설정되지 않았습니다.', { status: 501, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const ticket = await makeTicket(env, data.user.email); /* 이메일은 들어가지 않음. # 뒤에 붙여 서버 기록에도 남지 않게 함 */
  return new Response(null, { status: 302, headers: { Location: base + '#sso=' + ticket, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}
