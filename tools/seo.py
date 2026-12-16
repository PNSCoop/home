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

for p in PAGES:
    ko = SITE + p; en = SITE + 'en/' + p
    blk = (f'<link rel="canonical" href="{ko}"><link rel="alternate" hreflang="ko" href="{ko}">'
           f'<link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="x-default" href="{ko}">'
           '<meta property="og:locale" content="ko_KR"><meta property="og:locale:alternate" content="en_US">')
    if p in ('', 'about/'): blk += ld(ORG)
    put(os.path.join(R, p, 'index.html'), blk)
    if p in ('', 'about/'): put(os.path.join(R, 'en', p, 'index.html'), ld(ORG_EN))
    if p == 'sse/':
        from html import unescape
        h = open(os.path.join(R, 'en', p, 'index.html'), encoding='utf-8').read()
        qa = re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', h, flags=re.S)
        strip = lambda x: unescape(re.sub(r'<[^>]+>', '', x)).strip()
        faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]}
        if qa: put(os.path.join(R, 'en', p, 'index.html'), ld(faq))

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
    q = 'board/view.html?b=insight&amp;id=' + x['id']
    alts = [('ko', SITE + q)] + ([('en', SITE + 'en/' + q)] if x['id'] in en_ids else [])
    urls.append((SITE + q, x['d'], alts))
    if x['id'] in en_ids: urls.append((SITE + 'en/' + q, x['d'], alts))
xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
for loc, lm, alts in urls:
    xml.append(f'<url><loc>{loc}</loc><lastmod>{lm}</lastmod>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{a}"/>' for h, a in alts) + '</url>')
xml.append('</urlset>')
open(os.path.join(R, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(xml) + '\n')
open(os.path.join(R, 'robots.txt'), 'w').write('# 다음 웹마스터도구 소유 확인 (지우지 말 것)\n#DaumWebMasterTool:c8941df29ac83d11ee8e67dd8a9620186fff38dcb7405cd77d36144e4d2cee01:q1NETlRFWibVKaVco+1Bow==\n\nUser-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /form/\nAllow: /\n\nSitemap: https://www.pns.or.kr/sitemap.xml\n')
print('pages', len(PAGES), 'urls', len(urls))
