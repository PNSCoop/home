/* 글 보기(board/view.html?b=…&id=…)를 링크드인·페이스북·카카오톡에 공유할 때
   글 제목·요약·사진이 미리보기로 나오게 <head>의 제목과 공유 정보를 그 글로 바꿔 줌 */
const SITE = 'https://www.pns.or.kr';
const BN = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', blog: '블로그', press: '보도자료·뉴스레터' };
const plain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

export async function onRequest({ request, next, env }) {
  const res = await next();
  const u = new URL(request.url);
  if (!/\/board\/view(\.html)?$/.test(u.pathname)) return res;
  const b = u.searchParams.get('b'), id = u.searchParams.get('id');
  if (!BN[b] || !/^[\w.-]+$/.test(id || '')) return res;
  let p;
  try {
    const r = await env.ASSETS.fetch(new URL(`/data/posts/${b}/${id}.json`, u.origin));
    if (!r.ok) return res; p = await r.json();
  } catch (e) { return res; }
  const title = plain(p.title) + ' | 사람과세상', desc = plain(p.summary || p.body).slice(0, 150) || BN[b];
  let img = ((p.body || '').match(/<img[^>]+src="([^"]+)"/) || [])[1] || (p.thumb || '');
  if (img && /^media\//.test(img)) img = 'https://pnscoop.github.io/home-media/' + img.slice(6);
  else if (img && !/^https?:/.test(img)) img = SITE + '/' + img.replace(/^(\.\.\/)+|^\//, '');
  if (!img) img = SITE + '/assets/ci/og-image.png';
  const url = `${SITE}/board/view.html?b=${b}&id=${encodeURIComponent(id)}`;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const meta = `<meta property="og:type" content="article"><meta property="og:site_name" content="사회적협동조합 사람과세상">` +
    `<meta property="og:title" content="${esc(plain(p.title))}"><meta property="og:description" content="${esc(desc)}">` +
    `<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` +
    `<link rel="canonical" href="${esc(url)}">`;
  return new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('head', { element(e) { e.append(meta, { html: true }); } })
    .transform(res);
}
