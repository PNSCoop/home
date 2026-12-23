/* 글 보기 페이지 공유 미리보기(제목·요약·사진)를 그 글로 바꿔 줌. 한국어(/board/)·영문(/en/board/) 함께 씀 */
const SITE = 'https://www.pns.or.kr';
const BN = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', blog: '블로그', press: '보도자료·뉴스레터' };
const BN_EN = { notice: 'Notices', insight: 'Insight Column', news: 'SSE News', data: 'Resources', blog: 'Blog', press: 'Press & Newsletters' };
const plain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export async function boardOG({ request, next, env }, en) {
  const res = await next();
  const u = new URL(request.url);
  if (/\/board\/(index\.html)?$/.test(u.pathname)) return boardList(res, u, en);
  if (!/\/board\/view(\.html)?$/.test(u.pathname)) return res;
  const b = u.searchParams.get('b'), id = u.searchParams.get('id');
  if (!BN[b] || !/^[\w.-]+$/.test(id || '')) return res;
  let p = null;
  const tries = en && b === 'insight' ? [`/data/en/posts/${b}/${id}.json`, `/data/posts/${b}/${id}.json`] : [`/data/posts/${b}/${id}.json`];
  for (const t of tries) {
    try { const r = await env.ASSETS.fetch(new URL(t, u.origin)); if (r.ok) { p = await r.json(); break; } } catch (e) {}
  }
  if (!p) return new Response(res.body, { status: 404, headers: res.headers });
  const site = en ? 'People & Society Social Cooperative' : '사회적협동조합 사람과세상';
  const title = plain(p.title) + (en ? ' | People & Society' : ' | 사람과세상');
  const desc = plain(p.summary || p.body).slice(0, 150) || (en ? BN_EN[b] : BN[b]);
  let img = p.thumb || ((p.body || '').match(/<img[^>]+src="([^"]+)"/) || [])[1] || '';
  if (img && /^media\//.test(img)) img = 'https://pnscoop.github.io/home-media/' + img.slice(6);
  else if (img && !/^https?:/.test(img)) img = SITE + '/' + img.replace(/^(\.\.\/)+|^\//, '');
  if (!img) img = SITE + '/assets/ci/og-image.png';
  const q = `?b=${b}&id=${encodeURIComponent(id)}`;
  const ko = `${SITE}/board/view${q}`, enu = `${SITE}/en/board/view${q}`;
  const url = en ? enu : ko;
  let meta = `<meta property="og:type" content="article"><meta property="og:site_name" content="${esc(site)}">` +
    `<meta property="og:title" content="${esc(plain(p.title))}"><meta property="og:description" content="${esc(desc)}">` +
    `<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta property="og:locale" content="${en ? 'en_US' : 'ko_KR'}"><meta name="twitter:card" content="summary_large_image">` +
    `<link rel="canonical" href="${esc(url)}">`;
  if (b === 'insight') meta += `<link rel="alternate" hreflang="ko" href="${esc(ko)}"><link rel="alternate" hreflang="en" href="${esc(enu)}"><link rel="alternate" hreflang="x-default" href="${esc(ko)}">`;
  /* 검색엔진이 알아보는 글 정보(구조화 데이터) */
  const iso = d => /^\d{4}-\d{2}-\d{2}/.test(d || '') ? String(d).slice(0, 10) : undefined;
  const ld = { '@context': 'https://schema.org', '@type': b === 'insight' || b === 'blog' ? 'Article' : 'NewsArticle',
    headline: plain(p.title).slice(0, 110), description: desc, image: [img], datePublished: iso(p.date), dateModified: iso(p.updated) || iso(p.date),
    mainEntityOfPage: url, inLanguage: en ? 'en' : 'ko',
    author: b === 'insight' && p.author ? { '@type': 'Person', name: plain(p.author), jobTitle: p.role ? plain(p.role) : undefined } : { '@type': 'Organization', name: site, url: SITE + '/' },
    publisher: { '@type': 'Organization', '@id': SITE + '/#org', name: site, logo: { '@type': 'ImageObject', url: SITE + '/assets/ci/og-image.png' } } };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: en ? 'Home' : '사람과세상', item: SITE + (en ? '/en/' : '/') },
    { '@type': 'ListItem', position: 2, name: en ? BN_EN[b] : BN[b], item: SITE + (en ? '/en' : '') + '/board/?b=' + b },
    { '@type': 'ListItem', position: 3, name: plain(p.title).slice(0, 80), item: url }] };
  meta += '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script><script type="application/ld+json">' + JSON.stringify(crumbs).replace(/</g, '\\u003c') + '</script>';
  /* 자바스크립트를 돌리지 않는 검색로봇(네이버·다음 등)도 본문을 읽도록 글을 미리 넣어 둠. 화면에서는 board.js가 곧바로 다시 그림 */
  const MEDIA = 'https://pnscoop.github.io/home-media/';
  const body = String(p.body || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/ on\w+="[^"]*"/gi, '').replace(/src="media\/([^"]+)"/g, (_, m) => `src="${MEDIA}${m}" loading="lazy"`);
  const pre = `<header class="pv-head"><span class="tag">${esc(plain(p.cat || ''))}</span><h1>${esc(plain(p.title))}</h1><p class="pv-meta"><time datetime="${esc(iso(p.date) || '')}">${esc(String(p.date || '').replace(/-/g, '.'))}</time></p></header><div class="pv-body">${body}</div>`;
  return new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('meta[property^="og:"]', { element(e) { e.remove(); } })
    .on('link[rel="canonical"]', { element(e) { e.remove(); } })
    .on('head', { element(e) { e.append(meta, { html: true }); } })
    .on('article#pv', { element(e) { e.setInnerContent(pre, { html: true }); } })
    .transform(res);
}

/* 게시판 목록(?b=…&p=…&c=…): 검색로봇이 모든 목록을 같은 제목·설명으로 보지 않도록 게시판·쪽마다 다르게.
   검색 결과 목록(?q=)은 색인하지 않음 */
const BD = { notice: '사람과세상의 사업 공고·모집·행사 안내를 모았습니다.', insight: '사회연대경제 현장에서 쓴 사람과세상의 인사이트 칼럼입니다.', news: '사회적기업·협동조합 등 사회연대경제 분야의 공고·모집·지원사업 소식을 모았습니다.', data: '사회적기업·협동조합 운영에 필요한 서식·안내서·보고서를 모았습니다.', blog: '사회적기업·창업팀 인터뷰와 현장 이야기를 담은 블로그입니다.', press: '사람과세상 보도자료와 뉴스레터를 모았습니다.' };
const BD_EN = { notice: 'Announcements, calls and events from People & Society.', insight: 'Insight columns from the field of the social and solidarity economy.', news: 'Calls, programs and news from Korea’s social and solidarity economy.', data: 'Forms, guides and reports for social enterprises and cooperatives.', blog: 'Interviews and field stories from social enterprises and startup teams.', press: 'Press releases and newsletters from People & Society.' };
function boardList(res, u, en) {
  const b = u.searchParams.get('b'), q = u.searchParams.get('q'), c = plain(u.searchParams.get('c') || '').slice(0, 30);
  const pg = Math.max(1, parseInt(u.searchParams.get('p') || '1', 10) || 1);
  if (!BN[b] && !q) return res;
  const name = BN[b] ? (en ? BN_EN[b] : BN[b]) : (en ? 'Search' : '검색');
  const title = name + (c ? ' · ' + c : '') + (pg > 1 ? (en ? ` (page ${pg})` : ` (${pg}쪽)`) : '') + (en ? ' | People & Society' : ' | 사람과세상');
  const desc = (BN[b] ? (en ? BN_EN[b] : BN[b]) + ' — ' + (en ? BD_EN[b] : BD[b]) : '') + (pg > 1 ? (en ? ` Page ${pg}.` : ` ${pg}쪽 목록입니다.`) : '');
  const canon = SITE + (en ? '/en' : '') + '/board/?b=' + b + (c ? '&c=' + encodeURIComponent(c) : '') + (pg > 1 ? '&p=' + pg : '');
  let rw = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[property="og:title"]', { element(e) { e.setAttribute('content', title); } });
  if (q) rw = rw.on('head', { element(e) { e.append('<meta name="robots" content="noindex, follow">', { html: true }); } });
  else rw = rw.on('meta[name="description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('meta[property="og:description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('link[rel="canonical"]', { element(e) { e.setAttribute('href', canon); } })
    .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', canon); } });
  return rw.transform(res);
}
