/* 페이스북 페이지에 글 올리기
   GET  /api/fb-post            연결 상태 {ready, page}
   POST /api/fb-post {board,id,title,text}  페이지 피드에 링크 글 게시
   필요한 설정(Cloudflare pns-home > 설정 > 변수 및 비밀): FB_PAGE_ID(텍스트), FB_PAGE_TOKEN(비밀, 만료 없는 페이지 액세스 토큰) */
import { json } from '../_lib.js';
const G = 'https://graph.facebook.com/v21.0/';
const SITE = 'https://www.pns.or.kr/';

export async function onRequestGet({ env }) {
  if (!env.FB_PAGE_ID || !env.FB_PAGE_TOKEN) return json({ ready: false });
  try {
    const r = await fetch(G + env.FB_PAGE_ID + '?fields=name&access_token=' + encodeURIComponent(env.FB_PAGE_TOKEN));
    const d = await r.json();
    if (d.error) return json({ ready: false, error: d.error.message });
    return json({ ready: true, page: d.name });
  } catch (e) { return json({ ready: false, error: String(e.message || e) }); }
}

export async function onRequestPost({ request, env }) {
  if (!env.FB_PAGE_ID || !env.FB_PAGE_TOKEN) return json({ error: '페이스북이 아직 연결되지 않았습니다.' }, 400);
  const b = await request.json().catch(() => ({}));
  if (!/^(notice|news|data|blog|press)$/.test(b.board || '') || !b.id) return json({ error: '잘못된 요청' }, 400);
  const link = SITE + 'board/view.html?b=' + b.board + '&id=' + encodeURIComponent(b.id);
  const title = String(b.title || '').slice(0, 200), text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const message = title + (text ? '\n\n' + text + (b.text && b.text.length > 400 ? '…' : '') : '') + '\n\n자세히 보기 👉 ' + link;
  const body = new URLSearchParams({ message, link, access_token: env.FB_PAGE_TOKEN });
  const r = await fetch(G + env.FB_PAGE_ID + '/feed', { method: 'POST', body });
  const d = await r.json().catch(() => ({}));
  if (d.error) return json({ error: '페이스북: ' + d.error.message }, 502);
  return json({ ok: true, id: d.id });
}
