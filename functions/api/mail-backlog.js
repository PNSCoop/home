/* 관리자: 메일 기능을 켜기 전에 들어온 신청에 확인 메일 보내기
   POST /api/mail-backlog {kind:'apply'|'pool'|'donate', dry?:true}
   → mailed가 true가 아닌 건에 확인 메일을 보내고 mailed=true로 표시 (같은 사람에게 두 번 가지 않음) */
import { json, readFile, CAN, REPOS } from '../_lib.js';
import { updateInbox, sendMail, kstNow } from '../form/_store.js';
import { MAILS } from '../form/_mails.js';

export async function onRequestPost({ request, env, data }) {
  if (!CAN.approve(data.user)) return json({ error: '권한이 없습니다.' }, 403);
  const b = await request.json().catch(() => ({}));
  if (!['apply', 'pool', 'donate', 'partner'].includes(b.kind)) return json({ error: 'kind 값이 필요합니다.' }, 400);
  const t = await readFile(env, REPOS.private, `inbox/${b.kind}.json`);
  const todo = (t ? JSON.parse(t) : []).filter(x => x.mailed !== true && x.email);
  if (b.dry) return json({ count: todo.length, names: todo.map(x => x.name) });
  const sent = [], fail = [];
  for (const x of todo) (await sendMail(env, x.email, ...MAILS[b.kind](x)) ? sent : fail).push(x.id);
  if (sent.length) await updateInbox(env, b.kind, list => { list.forEach(x => { if (sent.includes(x.id)) { x.mailed = true; x.mailedAt = kstNow(); } }); return { list, result: null }; }, [], '확인 메일 보냄 ' + sent.length + '건');
  return json({ sent: sent.length, fail: fail.length });
}
