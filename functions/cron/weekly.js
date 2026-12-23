/* 주간 운영 리포트 보내기 신호: GET /cron/weekly (매주 월요일 아침 GitHub Actions가 부름)
   받는 사람은 정해진 내부 주소뿐이고, 같은 주에는 한 번만 보내므로 누가 불러도 리포트가 밖으로 나가지 않음 */
import { send, recipients, lastWeek } from '../_weekly.js';
export async function onRequest({ request, env }) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (!env.STATS) return new Response('{"ok":false,"why":"no-db"}', { headers: h });
  const db = env.STATS, W = lastWeek();
  if (W.today !== W.thisMon) return new Response(JSON.stringify({ ok: true, skip: 'monday-only' }), { headers: h }); // 월요일에만
  await db.prepare(`CREATE TABLE IF NOT EXISTS sent (k TEXT PRIMARY KEY, at TEXT)`).run();
  const k = 'weekly:' + W.from;
  const ins = await db.prepare(`INSERT OR IGNORE INTO sent (k, at) VALUES (?, datetime('now'))`).bind(k).run();
  if (!ins.meta || !ins.meta.changes) return new Response(JSON.stringify({ ok: true, skip: 'already', week: W.from }), { headers: h });
  const to = await recipients(env);
  let r = { ok: 0, total: 0 };
  try { if (to.length) r = await send(env, new URL(request.url).origin, to); } catch (e) {}
  if (!r.ok) await db.prepare(`DELETE FROM sent WHERE k = ?`).bind(k).run(); // 못 보냈으면 다음에 다시
  return new Response(JSON.stringify({ ok: !!r.ok, sent: r.ok, week: W.from }), { headers: h });
}
