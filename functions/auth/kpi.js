/* 홈페이지 로그인으로 성과관리(KPI, 나스) 들어가기
   GET         관리자 메뉴 'KPI 관리': 로그인한 직원에게 90초짜리 입장권을 붙여 성과관리로 보냄. 로그인 전이면 관리자 화면으로
   GET ?check  켜져 있는지 (성과관리 서버가 버튼을 보일지 정할 때)
   POST {ticket}  성과관리 서버가 입장권을 확인하는 곳 → 누구인지(이메일·이름)만 답함. 비밀번호와 권한은 내보내지 않음 */
import { sessionEmail, accessEmail, staffList, whoIs, makeTicket, readTicket, authJson } from '../_lib.js';
const KPI = 'https://lgnas-ksr.duckdns.org:8821/admin/kpi/';
const go = to => new Response(null, { status: 302, headers: { Location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
export async function onRequestGet({ request, env }) {
  if (new URL(request.url).searchParams.has('check')) return authJson({ ok: true });
  const email = (await sessionEmail(request, env)) || (await accessEmail(request, env).catch(() => null)), u = await whoIs(env, email);
  if (!u) return go('/admin/');
  if (u.role === 'guest') return go(KPI + '#home=guest');
  return go(KPI + '#home=' + await makeTicket(env, u.email, 'kpi')); /* # 뒤라서 서버 기록에 남지 않음 */
}
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({})), raw = (await staffList(env, true)).map(x => x.email).filter(Boolean);
  const supers = String(env.SUPER_ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  const u = await whoIs(env, await readTicket(env, b.ticket, [...new Set([...raw, ...supers])], 'kpi'));
  if (!u || u.role === 'guest') return authJson({ error: '입장 시간이 지났습니다. 관리자 화면에서 KPI 관리를 다시 눌러 주세요.' }, 401);
  return authJson({ user: { e: String(u.email).toLowerCase(), n: u.name } });
}
