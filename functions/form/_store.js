/* 홈페이지 공개 신청서(입사 지원·후원 신청) 저장 도우미
   - 로그인 없이 받는 주소(/form/*)라 /api 로그인 검사를 거치지 않습니다.
   - 개인정보는 공개 저장소·나스가 아니라 비공개 저장소(home-archive)의 inbox/ 에만 둡니다. */
import { gh, REPOS } from '../_lib.js';

const ALLOW = ['https://www.pns.or.kr', 'https://pnscoop.github.io', 'https://pns-home.pages.dev', 'http://localhost:8811'];
export function cors(request) {
  const o = request.headers.get('Origin') || '';
  const ok = ALLOW.includes(o) || /^https:\/\/[a-z0-9-]+\.pns-home\.pages\.dev$/.test(o);
  return ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' } : {};
}
export function reply(request, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors(request) } });
}
export function clean(v, max = 200) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
}
export function newId() {
  const d = new Date(Date.now() + 9 * 3600e3).toISOString().replace(/[-:T]/g, '').slice(0, 14); /* 한국 시각 */
  return d + '-' + Math.random().toString(36).slice(2, 7);
}
export function kstNow() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '); }

function bytesToB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
export { bytesToB64 };

/* 목록 파일(inbox/<kind>.json)에 한 건을 더하거나 고치고, 딸린 파일도 같은 커밋으로 저장.
   다른 저장과 겹치면 처음부터 다시 읽어 다시 시도합니다(덮어쓰기 방지). */
export async function updateInbox(env, kind, mutate, extra = [], message = 'inbox') {
  const repo = REPOS.private, base = `/repos/${env.GH_OWNER}/${repo}/git`, path = `inbox/${kind}.json`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const ref = await gh(env, `${base}/ref/heads/main`);
    const head = await gh(env, `${base}/commits/${ref.object.sha}`);
    let list = [];
    try {
      const d = await gh(env, `/repos/${env.GH_OWNER}/${repo}/contents/${path}?ref=${ref.object.sha}`);
      const bin = atob(d.content.replace(/\n/g, ''));
      list = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    } catch (e) { if (e.status !== 404) throw e; }
    const out = mutate(list);
    const files = [{ path, text: JSON.stringify(out.list, null, 1) }].concat(extra, out.extra || []);
    const tree = [];
    for (const f of files) {
      if (f.delete) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
      const content = f.base64 != null ? f.base64 : btoa(unescape(encodeURIComponent(f.text)));
      const blob = await gh(env, `${base}/blobs`, 'POST', { content, encoding: 'base64' });
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const t = await gh(env, `${base}/trees`, 'POST', { base_tree: head.tree.sha, tree });
    const c = await gh(env, `${base}/commits`, 'POST', { message, tree: t.sha, parents: [ref.object.sha], author: { name: 'homepage-form', email: 'noreply@pns.or.kr', date: new Date().toISOString() } });
    try { await gh(env, `${base}/refs/heads/main`, 'PATCH', { sha: c.sha, force: false }); return out.result; }
    catch (e) { if (e.status === 422 && attempt < 3) continue; throw e; }
  }
}

/* 신청 확인 메일. 실패해도 접수는 그대로 진행.
   1순위: MAIL_HOOK(관리 계정 pnscoop.admin@gmail.com에 설치한 Apps Script 웹앱 주소) + MAIL_HOOK_KEY(비밀) → 그 Gmail 계정으로 발송
   2순위: RESEND_API_KEY + MAIL_FROM → Resend로 발송 */
export async function sendMail(env, to, subject, text, html) {
  if (!to) return false;
  const en = /^[\x00-\x7F■·]*$/.test(subject);
  const sign = en ? '\n\nPeople & Society Social Cooperative\n+82-31-894-5120 · https://www.pns.or.kr/en/' : '\n\n사회적협동조합 사람과세상 드림\n대표전화 031-894-5120 · https://www.pns.or.kr';
  subject = (en ? '[People & Society] ' : '[사람과세상] ') + subject; text = (text || '') + sign;
  try {
    if (env.MAIL_HOOK && env.MAIL_HOOK_KEY) {
      const m = await fetch(env.MAIL_HOOK, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'follow',
        body: JSON.stringify({ key: env.MAIL_HOOK_KEY, to, subject, text, html: html || '' }) });
      const j = await m.json().catch(() => ({}));
      return !!j.ok;
    }
    if (env.RESEND_API_KEY && env.MAIL_FROM) {
      const m = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify(Object.assign({ from: env.MAIL_FROM, to: [to], subject, text }, html ? { html } : {}))
      });
      return m.ok;
    }
  } catch (e) {}
  return false;
}
