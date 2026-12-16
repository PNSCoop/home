/* 관리자: 입사 지원서·후원 신청 보기/관리 (비공개 저장소 inbox/)
   GET  /api/inbox?kind=apply|donate        목록
   GET  /api/inbox?file=inbox/apply/…        첨부 이력서 내려받기
   POST /api/inbox {kind, id, status?, memo?, del?}  상태·메모 고치기, 지우기 */
import { json, gh, readFile, CAN, REPOS } from '../_lib.js';
import { updateInbox } from '../form/_store.js';

const KINDS = ['apply', 'donate', 'subscribe', 'pool', 'check', 'partner'];
function deny(u) { return !CAN.approve(u); }

export async function onRequestGet({ request, env, data }) {
  if (deny(data.user)) return json({ error: '지원서·후원 신청은 슈퍼관리자·승인 권한자만 볼 수 있습니다.' }, 403);
  const u = new URL(request.url);
  const file = u.searchParams.get('file');
  if (file) {
    if (!/^inbox\/(apply|pool)\/[\w-]+\.(pdf|hwp|hwpx|doc|docx)$/i.test(file)) return json({ error: '잘못된 파일 경로' }, 400);
    const r = await fetch(`https://api.github.com/repos/${env.GH_OWNER}/${REPOS.private}/contents/${file}`, {
      headers: { Authorization: 'Bearer ' + env.GH_TOKEN, 'User-Agent': 'pns-admin', Accept: 'application/vnd.github.raw' }
    });
    if (!r.ok) return json({ error: '파일을 찾지 못했습니다 (' + r.status + ')' }, r.status);
    return new Response(r.body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'content-disposition': 'attachment; filename="' + file.split('/').pop() + '"' } });
  }
  const kind = u.searchParams.get('kind');
  if (!KINDS.includes(kind)) return json({ error: 'kind 값이 필요합니다.' }, 400);
  const t = await readFile(env, REPOS.private, `inbox/${kind}.json`);
  return json({ items: t ? JSON.parse(t) : [] });
}

export async function onRequestPost({ request, env, data }) {
  if (deny(data.user)) return json({ error: '권한이 없습니다.' }, 403);
  const b = await request.json();
  if (!KINDS.includes(b.kind) || !b.id) return json({ error: '잘못된 요청' }, 400);
  const who = data.user.name || data.user.email;
  const res = await updateInbox(env, b.kind, list => {
    const i = list.findIndex(x => x.id === b.id);
    if (i < 0) return { list, result: { error: '없는 접수 건입니다.' } };
    const x = list[i];
    if (b.del) {
      list.splice(i, 1);
      return { list, extra: x.file && x.file.path ? [{ path: x.file.path, delete: true }] : [], result: { ok: true, deleted: true } };
    }
    if (b.status) x.status = String(b.status).slice(0, 20);
    if (b.memo != null) x.memo = String(b.memo).slice(0, 1000);
    x.by = who;
    return { list, result: { ok: true, item: x } };
  }, [], (b.del ? '접수 건 삭제 ' : '접수 건 처리 ') + b.kind + ' ' + b.id);
  return json(res, res && res.error ? 404 : 200);
}
