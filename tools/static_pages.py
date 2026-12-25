#!/usr/bin/env python3
"""게시글·FAQ를 미리 만든 일반 페이지로 만든다 (Cloudflare 무료 한도를 아끼려고).

- 게시글: data/posts/<게시판>/<id>.json → board/p/<게시판>/<id>.html  (주소: /board/p/<게시판>/<id>)
  영문 인사이트 칼럼: data/en/posts/insight/<id>.json → en/board/p/insight/<id>.html
  제목·설명·공유 미리보기·구조화 데이터·본문이 처음부터 들어 있어, 자바스크립트를 돌리지 않는
  검색로봇(네이버·다음)과 카카오톡·페이스북 미리보기도 그대로 읽는다. 화면에서는 board.js가 다시 그림.
- 새 글 피드: rss.xml (최근 40개)
- FAQ: assets/chatbot-data.js → faq/index.html 의 질문·답 목록과 FAQPage 구조화 데이터
GitHub Actions(static-pages.yml)가 글이 바뀔 때마다 돌린다. 손으로: python3 tools/static_pages.py
"""
import datetime, html, json, os, re, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://www.pns.or.kr'
MEDIA = 'https://pnscoop.github.io/home-media/'
BN = {'notice': '공지사항', 'insight': '인사이트 칼럼', 'news': '사회연대경제 소식', 'data': '자료실', 'blog': '블로그', 'press': '보도자료·뉴스레터'}
BN_EN = {'notice': 'Notices', 'insight': 'Insight Column', 'news': 'SSE News', 'data': 'Resources', 'blog': 'Blog', 'press': 'Press & Newsletters'}
TODAY = datetime.date.today().isoformat()


def plain(s):
    s = re.sub(r'<[^>]+>', ' ', str(s or ''))
    s = html.unescape(s.replace('&nbsp;', ' '))
    return re.sub(r'\s+', ' ', s).strip()


def esc(s):
    return html.escape(str(s), quote=True)


def iso(d):
    return str(d)[:10] if re.match(r'^\d{4}-\d{2}-\d{2}', str(d or '')) else None


def ld(o):
    return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False).replace('<', '\\u003c') + '</script>'


def page(tpl, b, pid, p, en, has_en):
    site = 'People & Society Social Cooperative' if en else '사회적협동조합 사람과세상'
    t = plain(p.get('title'))
    title = t + (' | People & Society' if en else ' | 사람과세상')
    desc = plain(p.get('summary') or p.get('body'))[:150] or (BN_EN[b] if en else BN[b])
    img = p.get('thumb') or (re.search(r'<img[^>]+src="([^"]+)"', p.get('body') or '') or [None, ''])[1]
    if img and img.startswith('media/'):
        img = MEDIA + img[6:]
    elif img and not re.match(r'^https?:', img):
        img = SITE + '/' + re.sub(r'^(\.\./)+|^/', '', img)
    if not img:
        img = SITE + '/assets/ci/og-image.png'
    ko = f'{SITE}/board/p/{b}/{pid}'
    enu = f'{SITE}/en/board/p/{b}/{pid}'
    url = enu if en else ko
    meta = (f'<meta property="og:type" content="article"><meta property="og:site_name" content="{esc(site)}">'
            f'<meta property="og:title" content="{esc(t)}"><meta property="og:description" content="{esc(desc)}">'
            f'<meta property="og:url" content="{esc(url)}"><meta property="og:image" content="{esc(img)}">'
            f'<meta property="og:locale" content="{"en_US" if en else "ko_KR"}"><meta name="twitter:card" content="summary_large_image">'
            f'<link rel="canonical" href="{esc(url)}">')
    if has_en:
        meta += f'<link rel="alternate" hreflang="ko" href="{ko}"><link rel="alternate" hreflang="en" href="{enu}"><link rel="alternate" hreflang="x-default" href="{ko}">'
    art = {'@context': 'https://schema.org', '@type': 'Article' if b in ('insight', 'blog') else 'NewsArticle',
           'headline': t[:110], 'description': desc, 'image': [img], 'mainEntityOfPage': url, 'inLanguage': 'en' if en else 'ko',
           'author': {'@type': 'Person', 'name': plain(p['author'])} if b == 'insight' and p.get('author') else {'@type': 'Organization', 'name': site, 'url': SITE + '/'},
           'publisher': {'@type': 'Organization', '@id': SITE + '/#org', 'name': site, 'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/ci/og-image.png'}}}
    if iso(p.get('date')):
        art['datePublished'] = iso(p.get('date'))
        art['dateModified'] = iso(p.get('updated')) or iso(p.get('date'))
    if b == 'insight' and p.get('author') and p.get('role'):
        art['author']['jobTitle'] = plain(p['role'])
    crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home' if en else '사람과세상', 'item': SITE + ('/en/' if en else '/')},
        {'@type': 'ListItem', 'position': 2, 'name': BN_EN[b] if en else BN[b], 'item': SITE + ('/en' if en else '') + '/board/?b=' + b},
        {'@type': 'ListItem', 'position': 3, 'name': t[:80], 'item': url}]}
    meta += ld(art) + ld(crumbs)
    body = re.sub(r'<script[\s\S]*?</script>', '', str(p.get('body') or ''), flags=re.I)
    body = re.sub(r' on\w+="[^"]*"', '', body, flags=re.I)
    body = re.sub(r'src="media/([^"]+)"', lambda m: f'src="{MEDIA}{m[1]}" loading="lazy"', body)
    d = str(p.get('date') or '')
    pre = (f'<header class="pv-head"><span class="tag">{esc(plain(p.get("cat")))}</span><h1>{esc(t)}</h1>'
           f'<p class="pv-meta"><time datetime="{esc(iso(d) or "")}">{esc(d.replace("-", "."))}</time></p></header>'
           f'<div class="pv-body">{body}</div>')
    h = tpl
    h = re.sub(r'<title>.*?</title>', lambda m: f'<title>{esc(title)}</title>', h, count=1, flags=re.S)
    h = re.sub(r'<meta[^>]*name="description"[^>]*>', lambda m: f'<meta name="description" content="{esc(desc)}">', h, count=1)
    h = re.sub(r'<meta[^>]*property="og:[^>]*>', '', h)
    h = re.sub(r'<link[^>]*rel="canonical"[^>]*>', '', h)
    h = h.replace('</head>', meta + '</head>', 1)
    h = re.sub(r'<article id="pv">.*?</article>', lambda m: f'<article id="pv" data-b="{b}" data-id="{esc(pid)}">{pre}</article>', h, count=1, flags=re.S)
    return h


def absolutize(h):
    """board/view.html(상대 주소 ../)을 /board/p/<b>/<id> 에서도 쓰도록 절대 주소로"""
    h = re.sub(r'(href|src)="\.\./', r'\1="/', h)
    h = h.replace('href="index.html"', 'href="/board/"')
    h = h.replace('data-root="../"', 'data-root="/"')
    h = h.replace('href="/en/board/view.html"', 'href="/en/board/view.html"')
    return h


def write(path, s, keep):
    keep.add(os.path.normpath(path))
    if os.path.exists(path) and open(path, encoding='utf-8').read() == s:
        return 0
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(s)
    return 1


def boards():
    keep, n, ch = set(), 0, 0
    tko = absolutize(open(os.path.join(R, 'board/view.html'), encoding='utf-8').read())
    ten = open(os.path.join(R, 'en/board/view.html'), encoding='utf-8').read()
    en_ids = {x['id'] for x in json.load(open(os.path.join(R, 'data/en/insight.json'), encoding='utf-8'))['posts']}
    for b in BN:
        for x in json.load(open(os.path.join(R, 'data', b + '.json'), encoding='utf-8'))['posts']:
            pid = x['id']
            if x.get('at') and x['at'] > TODAY or not re.match(r'^[\w.-]+$', pid):
                continue
            f = os.path.join(R, 'data/posts', b, pid + '.json')
            if not os.path.exists(f):
                continue
            p = json.load(open(f, encoding='utf-8'))
            has_en = b == 'insight' and pid in en_ids
            ko_html = page(tko, b, pid, p, False, has_en).replace('href="/en/board/view.html"', f'href="/en/board/{"p/" + b + "/" + pid if has_en else "view.html?b=" + b + "&amp;id=" + pid}"')
            ch += write(os.path.join(R, 'board/p', b, pid + '.html'), ko_html, keep); n += 1
            if has_en:
                pe = json.load(open(os.path.join(R, 'data/en/posts/insight', pid + '.json'), encoding='utf-8'))
                h = page(ten, b, pid, pe, True, True).replace('href="/board/index.html"', 'href="/en/board/?b=insight"')
                h = re.sub(r'(<a class="lang-link"[^>]*href=")[^"]*', lambda m: m[1] + f'/board/p/{b}/{pid}', h)
                ch += write(os.path.join(R, 'en/board/p', b, pid + '.html'), h, keep); n += 1
    gone = 0
    for top in (os.path.join(R, 'board/p'), os.path.join(R, 'en/board/p')):
        for dp, _, fs in os.walk(top):
            for fn in fs:
                fp = os.path.normpath(os.path.join(dp, fn))
                if fp not in keep:
                    os.remove(fp); gone += 1
    print(f'게시글 페이지 {n}개 (바뀜 {ch}, 지움 {gone})')


def faq():
    out = subprocess.run(['node', '-e', "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.PNS_CHAT_DATA))",
                          os.path.join(R, 'assets/chatbot-data.js')], capture_output=True, text=True, check=True).stdout
    D = json.loads(out)
    items = [x for x in D['items'] if x.get('cat') != 'etc' and x.get('q') and x.get('a')]
    lst = ''
    for c in D['cats']:
        if c['id'] == 'etc':
            continue
        L = [x for x in items if x['cat'] == c['id']]
        if L:
            lst += f'<h2>{esc(c["label"])}</h2>' + ''.join(f'<details><summary>{esc(x["q"])}</summary><p>{esc(x["a"]).replace(chr(10), "<br>")}</p></details>' for x in L)
    fq = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': x['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': x['a']}} for x in items]}
    p = os.path.join(R, 'faq/index.html')
    h = open(p, encoding='utf-8').read()
    h = re.sub(r'(<div class="faq-list" id="faq-list">).*?(</div>\s*\n)', lambda m: m[1] + lst + m[2], h, count=1, flags=re.S)
    h = re.sub(r'<!-- faqld -->.*?<!-- /faqld -->', '', h, flags=re.S)
    h = h.replace('</head>', '<!-- faqld -->' + ld(fq) + '<!-- /faqld --></head>', 1)
    open(p, 'w', encoding='utf-8').write(h)
    print(f'FAQ {len(items)}개')


def rss():
    """새 글 소식 피드 rss.xml (최근 40개). 링크드인 자동 게시 도구 등이 읽어 감"""
    items = []
    for b in BN:
        for x in json.load(open(os.path.join(R, 'data', b + '.json'), encoding='utf-8'))['posts']:
            if x.get('approx') or (x.get('at') and x['at'] > TODAY):
                continue
            items.append((x.get('d') or '', b, x))
    items.sort(key=lambda t: t[0], reverse=True)
    out = []
    for d, b, x in items[:40]:
        link = f"{SITE}/board/p/{b}/{x['id']}"
        dt = datetime.datetime.strptime((d or '2026-01-01')[:10], '%Y-%m-%d').replace(hour=0)
        pub = dt.strftime('%a, %d %b %Y 00:00:00 GMT')
        cat = BN[b] + (' · ' + x['c'] if x.get('c') else '')
        out.append(f'<item><title>{html.escape(x.get("t") or "", quote=False)}</title><link>{link}</link><guid isPermaLink="true">{link}</guid>'
                   + (f'<description>{html.escape(x["s"], quote=False)}</description>' if x.get('s') else '')
                   + f'<category>{html.escape(cat, quote=False)}</category><pubDate>{pub}</pubDate></item>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>사회적협동조합 사람과세상 새 글</title>'
           f'<link>{SITE}/</link><description>사회연대경제 창업·성장 지원 소식</description><language>ko</language>' + ''.join(out) + '</channel></rss>')
    open(os.path.join(R, 'rss.xml'), 'w', encoding='utf-8').write(xml)
    print(f'RSS {len(out)}개')


if __name__ == '__main__':
    boards()
    faq()
    rss()
