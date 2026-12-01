/* 첨부파일 올리기 → 공개 내려받기 주소를 돌려줌
   multipart/form-data: file, folder(글 id) */
import { json } from '../_lib.js';

async function msToken(env) {
  const r = await fetch(`https://login.microsoftonline.com/${env.MS_TENANT}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.MS_CLIENT_ID, client_secret: env.MS_CLIENT_SECRET, scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' })
  });
  const d = await r.json(); if (!d.access_token) throw new Error('Microsoft 로그인 실패: ' + (d.error_description || d.error));
  return d.access_token;
}
async function toOneDrive(env, file, folder) {
  const tok = await msToken(env), H = { Authorization: 'Bearer ' + tok };
  const path = encodeURI(`${env.MS_FOLDER || '홈페이지첨부'}/${folder}/${file.name}`);
  const s = await (await fetch(`https://graph.microsoft.com/v1.0/drives/${env.MS_DRIVE_ID}/root:/${path}:/createUploadSession`, {
    method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'rename' } })
  })).json();
  if (!s.uploadUrl) throw new Error('원드라이브 업로드 준비 실패');
  const buf = new Uint8Array(await file.arrayBuffer()), CH = 320 * 1024 * 30;
  let item;
  for (let i = 0; i < buf.length; i += CH) {
    const part = buf.subarray(i, Math.min(i + CH, buf.length));
    const r = await fetch(s.uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${i}-${i + part.length - 1}/${buf.length}` }, body: part });
    if (!r.ok) throw new Error('원드라이브 업로드 실패 ' + r.status);
    if (r.status === 200 || r.status === 201) item = await r.json();
  }
  const link = await (await fetch(`https://graph.microsoft.com/v1.0/drives/${env.MS_DRIVE_ID}/items/${item.id}/createLink`, {
    method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'view', scope: 'anonymous' })
  })).json();
  if (!link.link) throw new Error('공유 링크를 만들지 못했습니다. 기관의 \'모든 사용자\' 링크 허용 설정을 확인해 주세요.');
  return link.link.webUrl;
}
async function toWebDAV(env, file, folder) {
  const auth = 'Basic ' + btoa(env.DAV_USER + ':' + env.DAV_PASS);
  const base = env.DAV_URL.replace(/\/$/, '');
  await fetch(`${base}/${encodeURIComponent(folder)}`, { method: 'MKCOL', headers: { Authorization: auth } }); /* 이미 있으면 405, 괜찮음 */
  const name = encodeURIComponent(file.name);
  const r = await fetch(`${base}/${encodeURIComponent(folder)}/${name}`, { method: 'PUT', headers: { Authorization: auth }, body: await file.arrayBuffer() });
  if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error('나스 업로드 실패 ' + r.status);
  return `${env.FILES_PUBLIC_BASE.replace(/\/$/, '')}/${encodeURIComponent(folder)}/${name}`;
}
export async function onRequestPost({ request, env }) {
  const fd = await request.formData(), file = fd.get('file');
  const folder = String(fd.get('folder') || 'etc').replace(/[^\w\-]/g, '');
  if (!file || !file.name) return json({ error: '파일이 없습니다.' }, 400);
  if (file.size > 95 * 1024 * 1024) return json({ error: '95MB보다 큰 파일은 올릴 수 없습니다.' }, 413);
  try {
    const p = env.FILES_PROVIDER;
    const url = p === 'onedrive' ? await toOneDrive(env, file, folder) : p === 'webdav' ? await toWebDAV(env, file, folder) : null;
    if (!url) return json({ error: '첨부 저장소(FILES_PROVIDER)가 설정되지 않았습니다.' }, 501);
    return json({ ok: true, url, name: file.name, bytes: file.size });
  } catch (e) { return json({ error: e.message }, 502); }
}
