/* 글 보기 페이지 공유 미리보기(제목·요약·사진)를 그 글로 바꿔 줌. 한국어(/board/)·영문(/en/board/) 함께 씀 */
const SITE = 'https://www.pns.or.kr';
const BN = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', blog: '블로그', press: '보도자료·뉴스레터' };
const BN_EN = { notice: 'Notices', insight: 'Insight Column', news: 'SSE News', data: 'Resources', blog: 'Blog', press: 'Press & Newsletters' };
const plain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export async function boardOG({ request, next, env }, en) {
  const res = await next();
  const u = new URL(request.url);
  if (!/\/board\/view(\.html)?$/.test(u.pathname)) return res;
  const b = u.searchParams.get('b'), id = u.searchParams.get('id');
  if (!BN[b] || !/^[\w.-]+$/.test(id || '')) return res;
  let p = null;
  const tries = en && b === 'insight' ? [`/data/en/posts/${b}/${id}.json`, `/data/posts/${b}/${id}.json`] : [`/data/posts/${b}/${id}.json`];
  for (const t of tries) {
    try { const r = await env.ASSETS.fetch(new URL(t, u.origin)); if (r.ok) { p = await r.json(); break; } } catch (e) {}
  }
  if (!p) return res;
  const site = en ? 'People & Society Social Cooperative' : '사회적협동조합 사람과세상';
  const title = plain(p.title) + (en ? ' | People & Society' : ' | 사람과세상');
  const desc = plain(p.summary || p.body).slice(0, 150) || (en ? BN_EN[b] : BN[b]);
  let img = p.thumb || ((p.body || '').match(/<img[^>]+src="([^"]+)"/) || [])[1] || '';
  if (img && /^media\//.test(img)) img = 'https://pnscoop.github.io/home-media/' + img.slice(6);
  else if (img && !/^https?:/.test(img)) img = SITE + '/' + img.replace(/^(\.\.\/)+|^\//, '');
  if (!img) img = SITE + '/assets/ci/og-image.png';
  const q = `?b=${b}&id=${encodeURIComponent(id)}`;
  const ko = `${SITE}/board/view.html${q}`, enu = `${SITE}/en/board/view.html${q}`;
  const url = en ? enu : ko;
  let meta = `<meta property="og:type" content="article"><meta property="og:site_name" content="${esc(site)}">` +
    `<meta property="og:title" content="${esc(plain(p.title))}"><meta property="og:description" content="${esc(desc)}">` +
    `<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta property="og:locale" content="${en ? 'en_US' : 'ko_KR'}"><meta name="twitter:card" content="summary_large_image">` +
    `<link rel="canonical" href="${esc(url)}">`;
  if (b === 'insight') meta += `<link rel="alternate" hreflang="ko" href="${esc(ko)}"><link rel="alternate" hreflang="en" href="${esc(enu)}"><link rel="alternate" hreflang="x-default" href="${esc(ko)}">`;
  return new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('meta[property^="og:"]', { element(e) { e.remove(); } })
    .on('link[rel="canonical"]', { element(e) { e.remove(); } })
    .on('head', { element(e) { e.append(meta, { html: true }); } })
    .transform(res);
}
