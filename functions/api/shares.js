/* 파일 공유 묶음 기록 (비공개 저장소 shares.json)
   GET: 목록 / POST {code,title,link,files:[{name,url,bytes}]}: 추가 / DELETE ?code=: 목록에서 뺌(나스 파일은 관리자 화면이 서명 받아 지움) */
import { json, readFile, commitFiles, REPOS } from '../_lib.js';
async function load(env) { const t = await readFile(env, REPOS.private, 'shares.json'); return t ? JSON.parse(t) : []; }
async function save(env, list, msg, u) { await commitFiles(env, REPOS.private, [{ path: 'shares.json', text: JSON.stringify(list, null, 1) }], msg + ` (${u.name})`, u); }
export async function onRequestGet({ env }) { return json({ shares: await load(env) }); }
export async function onRequestPost({ request, env, data }) {
  const b = await request.json(), list = await load(env);
  if (!/^[A-Za-z0-9]{6,16}$/.test(b.code || '')) return json({ error: '잘못된 공유 코드' }, 400);
  list.unshift({ code: b.code, title: String(b.title || '').slice(0, 200), link: String(b.link || ''), files: (b.files || []).slice(0, 200).map(f => ({ name: String(f.name), url: String(f.url), bytes: +f.bytes || 0 })), by: data.user.name, at: new Date().toISOString() });
  await save(env, list.slice(0, 1000), '파일 공유: ' + (b.title || b.code), data.user);
  return json({ ok: true });
}
export async function onRequestDelete({ request, env, data }) {
  const code = new URL(request.url).searchParams.get('code') || '';
  const list = (await load(env)).filter(x => x.code !== code);
  await save(env, list, '파일 공유 삭제 ' + code, data.user);
  return json({ ok: true });
}
