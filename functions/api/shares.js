/* 파일 공유 기록 (비공개 저장소 shares.json)
   GET: 목록, POST {name,url,rel,bytes}: 추가, DELETE ?rel=: 나스에서 지우고 목록에서 뺌 */
import { json, readFile, commitFiles, REPOS } from '../_lib.js';
import { davDelete } from './upload.js';
async function load(env) { const t = await readFile(env, REPOS.private, 'shares.json'); return t ? JSON.parse(t) : []; }
async function save(env, list, msg, u) { await commitFiles(env, REPOS.private, [{ path: 'shares.json', text: JSON.stringify(list, null, 1) }], msg + ` (${u.name})`, u); }
export async function onRequestGet({ env }) { return json({ shares: await load(env) }); }
export async function onRequestPost({ request, env, data }) {
  const b = await request.json(), list = await load(env);
  list.unshift({ name: String(b.name || ''), url: String(b.url || ''), rel: String(b.rel || ''), bytes: +b.bytes || 0, by: data.user.name, at: new Date().toISOString() });
  await save(env, list.slice(0, 500), '파일 공유: ' + b.name, data.user);
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, data }) {
  const rel = new URL(request.url).searchParams.get('rel') || '';
  if (!/^share\//.test(rel)) return json({ error: '공유 파일만 지울 수 있습니다.' }, 400);
  await davDelete(env, rel);
  const list = (await load(env)).filter(x => x.rel !== rel);
  await save(env, list, '파일 공유 삭제', data.user);
  return json({ ok: true });
}
