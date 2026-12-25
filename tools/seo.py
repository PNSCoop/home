"""검색 노출용: 한국어 페이지에 hreflang·canonical 넣기, sitemap.xml·robots.txt 만들기, 기관 정보(JSON-LD) 넣기.
   쓰는 법: python3 tools/seo.py  (tools/en/build.py 다음에 돌린다)"""
import json, os, re, sys, datetime, subprocess
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.join(R, 'tools', 'en')); from pages import PAGES
SITE = 'https://www.pns.or.kr/'
ORG = {"@context": "https://schema.org", "@type": "NGO", "@id": SITE + "#org",
  "name": "사회적협동조합 사람과세상", "alternateName": ["People & Society Social Cooperative", "사람과세상", "PNS"],
  "url": SITE, "logo": SITE + "assets/ci/og-image.png", "email": "pns@pns.or.kr", "telephone": "+82-31-894-5120",
  "address": {"@type": "PostalAddress", "streetAddress": "동탄지성로 470번길 34, 상가동 2층", "addressLocality": "수원시 영통구", "addressRegion": "경기도", "postalCode": "16686", "addressCountry": "KR"},
  "areaServed": "KR", "knowsAbout": ["Social and solidarity economy", "Social enterprise", "Cooperatives", "Social Value Index (SVI)", "ESG", "Startup incubation"],
  "sameAs": ["https://www.youtube.com/channel/UCImvs8jMNp8mggX1YIaOlzw", "https://blog.naver.com/pnscoop", "https://www.facebook.com/pnscoop"]}
ORG_EN = dict(ORG, name="People & Society Social Cooperative", alternateName=["사회적협동조합 사람과세상", "PNS"],
  address={"@type": "PostalAddress", "streetAddress": "2F, Commercial Bldg., 34 Dongtanjiseong-ro 470beon-gil, Yeongtong-gu", "addressLocality": "Suwon-si", "addressRegion": "Gyeonggi-do", "postalCode": "16686", "addressCountry": "KR"})
MARK_S, MARK_E = '<!-- seo -->', '<!-- /seo -->'

def put(path, block):
    s = open(path, encoding='utf-8').read()
    s = re.sub(re.escape(MARK_S) + '.*?' + re.escape(MARK_E) + '\n?', '', s, flags=re.S)
    s = s.replace('</head>', MARK_S + block + MARK_E + '\n</head>', 1)
    open(path, 'w', encoding='utf-8').write(s)

def ld(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + '</script>'

# 공유 미리보기(og:·twitter:) — 그림은 tools/og_cards.py 가 만든 assets/og/<이름>.jpg
from html import unescape, escape
OGV = '1'
def slug(p): return p.strip('/').replace('/', '-') or 'home'
def head_info(path):
    s = open(path, encoding='utf-8').read()
    t = unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1)).strip()
    m = re.search(r'<meta (?:name="description" content="([^"]*)"|content="([^"]*)" name="description")', s)
    return t, unescape((m.group(1) or m.group(2)) if m else '')
def og(p, en):
    path = os.path.join(R, 'en' if en else '', p, 'index.html')
    t, desc = head_info(path)
    name = 'People & Society Social Cooperative' if en else '사회적협동조합 사람과세상'
    short = re.split(r' · | \| ', t)[0].strip() if p else name
    full = short + (' | People & Society' if en else ' | 사람과세상') if p else name
    url = SITE + ('en/' if en else '') + p
    img = SITE + 'assets/og/' + ('en/' if en else '') + slug(p) + '.jpg?v=' + OGV
    e = lambda x: escape(x, quote=True)
    blk = (f'<meta property="og:type" content="website"><meta property="og:site_name" content="{e(name)}"><meta property="og:title" content="{e(full)}">'
           f'<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{img}">'
           f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{e(short)}">'
           f'<meta name="twitter:card" content="summary_large_image">')
    if p:  # 사이트 경로(BreadcrumbList)
        items = [{"@type": "ListItem", "position": 1, "name": "Home" if en else "사람과세상", "item": SITE + ('en/' if en else '')}]
        parts = p.strip('/').split('/')
        for i in range(len(parts)):
            q = '/'.join(parts[:i + 1]) + '/'
            nm = re.split(r' · | \| ', head_info(os.path.join(R, 'en' if en else '', q, 'index.html'))[0])[0].strip()
            items.append({"@type": "ListItem", "position": i + 2, "name": nm, "item": SITE + ('en/' if en else '') + q})
        blk += ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items})
    return blk
OGRE = re.compile(r'<meta (?:property="og:(?:type|site_name|title|description|url|image)[^"]*" content="[^"]*"|content="[^"]*" property="og:(?:type|site_name|title|description|url|image)[^"]*")\s*/?>\n?|<meta (?:name="twitter:card" content="[^"]*"|content="[^"]*" name="twitter:card")\s*/?>\n?')
def strip_og(path):
    s = open(path, encoding='utf-8').read()
    a, b = s.split(MARK_S, 1) if MARK_S in s else (s, '')
    a = OGRE.sub('', a)
    if b:
        b1, b2 = b.split(MARK_E, 1); b2 = OGRE.sub('', b2); s = a + MARK_S + b1 + MARK_E + b2
    else: s = a
    open(path, 'w', encoding='utf-8').write(s)

for p in PAGES:
    ko = SITE + p; en = SITE + 'en/' + p
    for x in (os.path.join(R, p, 'index.html'), os.path.join(R, 'en', p, 'index.html')): strip_og(x)
    blk = (f'<link rel="canonical" href="{ko}"><link rel="alternate" hreflang="ko" href="{ko}">'
           f'<link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="x-default" href="{ko}">'
           '<meta property="og:locale" content="ko_KR"><meta property="og:locale:alternate" content="en_US">')
    if p in ('', 'about/'): blk += ld(ORG)
    put(os.path.join(R, p, 'index.html'), blk + og(p, False))
    put(os.path.join(R, 'en', p, 'index.html'), (ld(ORG_EN) if p in ('', 'about/') else '') + og(p, True))
    if p == 'sse/':
        from html import unescape
        h = open(os.path.join(R, 'en', p, 'index.html'), encoding='utf-8').read()
        qa = re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', h, flags=re.S)
        strip = lambda x: unescape(re.sub(r'<[^>]+>', '', x)).strip()
        faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]}
        if qa: put(os.path.join(R, 'en', p, 'index.html'), ld(faq) + og(p, True))

# sitemap
def lastmod(path):
    try: return subprocess.check_output(['git', '-C', R, 'log', '-1', '--format=%cs', '--', path]).decode().strip() or None
    except Exception: return None
today = datetime.date.today().isoformat()
urls = []
for p in PAGES:
    lm = lastmod(os.path.join(p, 'index.html')) or today
    for loc in (SITE + p, SITE + 'en/' + p):
        urls.append((loc, lm, [('ko', SITE + p), ('en', SITE + 'en/' + p), ('x-default', SITE + p)]))
ins = json.load(open(os.path.join(R, 'data', 'insight.json'), encoding='utf-8'))['posts']
en_ids = {x['id'] for x in json.load(open(os.path.join(R, 'data', 'en', 'insight.json'), encoding='utf-8'))['posts']}
for x in ins:
    q = 'board/p/insight/' + x['id']
    alts = [('ko', SITE + q), ('en', SITE + 'en/' + q), ('x-default', SITE + q)] if x['id'] in en_ids else []
    urls.append((SITE + q, x['d'], alts))
    if x['id'] in en_ids: urls.append((SITE + 'en/' + q, x['d'], alts))
# 다른 게시판 글(한국어만) — 옛 글도 검색으로 많이 들어오므로 모두 넣음
for b in ('notice', 'news', 'data', 'blog', 'press'):
    for x in json.load(open(os.path.join(R, 'data', b + '.json'), encoding='utf-8'))['posts']:
        if x.get('at') and x['at'] > today: continue
        q = 'board/p/' + b + '/' + x['id']
        d = x.get('d') or today
        urls.append((SITE + q, d if re.match(r'^\d{4}-\d{2}-\d{2}$', d) else today, []))
xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
for loc, lm, alts in urls:
    xml.append(f'<url><loc>{loc}</loc><lastmod>{lm}</lastmod>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{a}"/>' for h, a in alts) + '</url>')
xml.append('</urlset>')
open(os.path.join(R, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(xml) + '\n')
ROBOTS = ("# 다음 웹마스터도구 소유 확인 (지우지 말 것)\n#DaumWebMasterTool:c8941df29ac83d11ee8e67dd8a9620186fff38dcb7405cd77d36144e4d2cee01:q1NETlRFWibVKaVco+1Bow==\n\n"
          "# AI 학습·데이터 수집·해외 검색 로봇은 막음 (2026-12-25, Cloudflare 무료 한도 아끼기). 구글·네이버·다음·빙 검색은 그대로\n"
          + "".join("User-agent: %s\n" % b for b in ['GPTBot', 'CCBot', 'ClaudeBot', 'anthropic-ai', 'Claude-Web', 'Bytespider', 'Amazonbot', 'Applebot-Extended', 'Google-Extended', 'meta-externalagent', 'FacebookBot', 'PerplexityBot', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'Timpibot', 'cohere-ai', 'DataForSeoBot', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot', 'BLEXBot', 'Baiduspider', 'YandexBot', 'Sogou']) + "Disallow: /\n\n"
          "User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /form/\nDisallow: /auth/\nDisallow: /t\n"
          "# 옛 홈페이지 주소(옮긴 글은 새 주소로 사이트맵에 있음)\nDisallow: /default/\nDisallow: /chtml/\nDisallow: /bizdemo76095/\n"
          "Crawl-delay: 5\nAllow: /\n\nSitemap: https://www.pns.or.kr/sitemap.xml\n")
open(os.path.join(R, 'robots.txt'), 'w').write(ROBOTS)
print('pages', len(PAGES), 'urls', len(urls))
