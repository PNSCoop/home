/* 새 글 소식 피드(RSS)  https://www.pns.or.kr/rss.xml
   공지사항·사회연대경제 소식·자료실·블로그·보도자료의 최근 글 40개. 링크드인 자동 게시 도구 등이 이 주소를 읽어 감 */
const SITE = 'https://www.pns.or.kr';
const BN = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', blog: '블로그', press: '보도자료·뉴스레터' };
const x = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function onRequestGet({ request, env }) {
  const o = new URL(request.url).origin, items = [];
  for (const b of Object.keys(BN)) {
    try {
      const r = await env.ASSETS.fetch(new URL(`/data/${b}.json`, o));
      if (!r.ok) continue;
      const d = await r.json();
      (d.posts || []).filter(p => !p.approx).forEach(p => items.push({ b, id: p.id, t: p.t, d: p.d, c: p.c, s: p.s }));
    } catch (e) {}
  }
  items.sort((a, z) => (z.d || '').localeCompare(a.d || ''));
  const body = items.slice(0, 40).map(p => {
    const link = `${SITE}/board/view.html?b=${p.b}&amp;id=${encodeURIComponent(p.id)}`;
    return `<item><title>${x(p.t)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid>${p.s ? `<description>${x(p.s)}</description>` : ''}<category>${x(BN[p.b] + (p.c ? ' · ' + p.c : ''))}</category><pubDate>${new Date((p.d || '2026-01-01') + 'T09:00:00+09:00').toUTCString()}</pubDate></item>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>사회적협동조합 사람과세상 새 글</title><link>${SITE}/</link><description>사회연대경제 창업·성장 지원 소식</description><language>ko</language>${body}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
