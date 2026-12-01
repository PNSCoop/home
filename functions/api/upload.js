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
async function toOneDrive(env, file, folder) { /* 예비: FILES_PROVIDER=onedrive 일 때 */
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
async function davMkdirs(env, auth, parts) {
  let p = env.DAV_URL.replace(/\/$/, '');
  for (const seg of parts) { p += '/' + encodeURIComponent(seg); await fetch(p, { method: 'MKCOL', headers: { Authorization: auth } }); } /* 이미 있으면 405, 괜찮음 */
}
export async function toWebDAV(env, file, dirParts, fileName) {
  const auth = 'Basic ' + btoa(env.DAV_USER + ':' + env.DAV_PASS);
  await davMkdirs(env, auth, dirParts);
  const rel = dirParts.concat(fileName).map(encodeURIComponent).join('/');
  const r = await fetch(`${env.DAV_URL.replace(/\/$/, '')}/${rel}`, { method: 'PUT', headers: { Authorization: auth }, body: await file.arrayBuffer() });
  if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error('나스 업로드 실패 ' + r.status);
  return { url: `${env.FILES_PUBLIC_BASE.replace(/\/$/, '')}/${rel}`, rel };
}
export async function davDelete(env, rel) {
  const auth = 'Basic ' + btoa(env.DAV_USER + ':' + env.DAV_PASS);
  const r = await fetch(`${env.DAV_URL.replace(/\/$/, '')}/${rel}`, { method: 'DELETE', headers: { Authorization: auth } });
  if (!r.ok && r.status !== 404) throw new Error('나스에서 지우지 못했습니다 ' + r.status);
}
/* kind=post: 글 첨부 → 첨부파일/new/<글 id>/<파일명>
   kind=share: 파일 공유 → 첨부파일/share/<연-월>/<짧은 코드>_<파일명> */
export async function onRequestPost({ request, env }) {
  const fd = await request.formData(), file = fd.get('file');
  const kind = fd.get('kind') === 'share' ? 'share' : 'post';
  const folder = String(fd.get('folder') || 'etc').replace(/[^\w\-]/g, '');
  if (!file || !file.name) return json({ error: '파일이 없습니다.' }, 400);
  if (file.size > 95 * 1024 * 1024) return json({ error: '95MB보다 큰 파일은 올릴 수 없습니다.' }, 413);
  const safe = file.name.replace(/[\\/:*?"<>|#%]/g, '_').slice(-120);
  const ym = new Date().toISOString().slice(0, 7);
  const dir = kind === 'share' ? ['share', ym] : ['new', folder];
  const name = kind === 'share' ? Date.now().toString(36) + '_' + safe : safe;
  try {
    const p = env.FILES_PROVIDER || 'webdav';
    if (p === 'onedrive') return json({ ok: true, url: await toOneDrive(env, file, dir.join('/')), name: file.name, bytes: file.size });
    if (!env.DAV_URL) return json({ error: '나스 연결(DAV_URL 등)이 아직 설정되지 않았습니다.' }, 501);
    const r = await toWebDAV(env, file, dir, name);
    return json({ ok: true, url: r.url, rel: r.rel, name: file.name, bytes: file.size });
  } catch (e) { return json({ error: e.message }, 502); }
}
