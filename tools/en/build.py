"""한국어 페이지를 번역 사전(ko2en.json)으로 옮겨 /en/ 아래에 영문 페이지를 만든다.
   쓰는 법: python3 tools/en/build.py   (한국어 페이지를 고친 뒤 다시 실행하면 영문도 갱신)
   새 한국어 문구가 생기면 extract.py 로 todo.json 을 만든 뒤 번역을 ko2en.json 에 더한다."""
import json, os, re, sys
from urllib.parse import urljoin, urlsplit
from bs4 import BeautifulSoup, Comment
sys.path.insert(0, os.path.dirname(__file__)); from pages import PAGES, EXTRA
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(D, '..', '..'))
M = json.load(open(os.path.join(D, 'ko2en.json'), encoding='utf-8'))
HAN = re.compile(r'[가-힣]')
ATTRS = ['alt', 'title', 'placeholder', 'aria-label', 'data-done', 'data-done-sub', 'data-fold', 'label']
EN = set('/' + p for p in PAGES) | set('/' + a + b for a, b in EXTRA)
missing = set()
FIX = json.load(open(os.path.join(D, 'fix.json'), encoding='utf-8'))

def tr(s):
    k = s.strip()
    if not k or not HAN.search(k): return s
    if k in M:
        v = M[k]; lead = s[:len(s) - len(s.lstrip())]; tail = s[len(s.rstrip()):]
        return lead + v + tail if v else (' ' if (lead or tail) else '')
    missing.add(k); return s

def absu(page, u):
    if not u or re.match(r'^(https?:|//|mailto:|tel:|#|data:|javascript:)', u): return u
    a = urljoin('/' + page, u)
    p = urlsplit(a)
    path = p.path if p.path.endswith('/') or '.' in p.path.rsplit('/', 1)[-1] else p.path + '/'
    if path in EN: a = '/en' + path + (('?' + p.query) if p.query else '') + (('#' + p.fragment) if p.fragment else '')
    return a

def build(page, fname='index.html'):
    src = open(os.path.join(ROOT, page, fname), encoding='utf-8').read()
    soup = BeautifulSoup(src, 'html.parser')
    soup.html['lang'] = 'en'
    # 챗봇 빼기
    for s in soup.find_all('script', src=re.compile(r'chatbot')): s.decompose()
    for el in soup.select('.js-chat'): el.decompose()
    for t in list(soup.find_all(string=True)):
        if isinstance(t, Comment) or t.parent.name in ('script', 'style'): continue
        if HAN.search(t): t.replace_with(tr(str(t)))
    for el in soup.find_all(True):
        for a in ATTRS:
            v = el.get(a)
            if isinstance(v, str) and HAN.search(v): el[a] = tr(v).strip()
        if el.name == 'meta' and el.get('content') and HAN.search(el['content']): el['content'] = tr(el['content']).strip()
        for a in ('href', 'src', 'action', 'poster'):
            if el.get(a): el[a] = absu(page, el[a])
        if el.get('data-root') is not None: el['data-root'] = '/'
        st = el.get('style')
        if st and 'url(' in st: el['style'] = re.sub(r'url\((?![\'"]?(?:https?:|/|data:))([\'"]?)([^)\'"]+)\1\)', lambda m: 'url(' + absu(page, m.group(2)) + ')', st)
    # 언어 전환: 한국어로
    for a in soup.select('a.lang-link, a[hreflang="en"]'):
        a['href'] = '/' + page + ('' if fname == 'index.html' else fname); a['hreflang'] = 'ko'; a['lang'] = 'ko'; a.string = '한국어'
    head = soup.head
    for l in head.find_all('link', rel='alternate'):
        if l.get('hreflang'): l.decompose()
    for l in head.find_all('link', rel='canonical'): l.decompose()
    if fname == 'index.html':
        head.append(soup.new_tag('link', rel='alternate', hreflang='ko', href='https://www.pns.or.kr/' + page))
        head.append(soup.new_tag('link', rel='alternate', hreflang='en', href='https://www.pns.or.kr/en/' + page))
        head.append(soup.new_tag('link', rel='alternate', hreflang='x-default', href='https://www.pns.or.kr/' + page))
        head.append(soup.new_tag('link', rel='canonical', href='https://www.pns.or.kr/en/' + page))
        for m in head.find_all('meta', property='og:url'): m['content'] = 'https://www.pns.or.kr/en/' + page
    for m in head.find_all('meta', property=re.compile('^og:locale')): m.decompose()
    head.append(soup.new_tag('meta', property='og:locale', content='en_US'))
    head.append(soup.new_tag('meta', property='og:locale:alternate', content='ko_KR'))
    s = soup.new_tag('script'); s.string = "window.PNS_LANG='en';"; head.append(s)
    sc = soup.new_tag('script', src='/assets/i18n-en.js?v=' + VER); s.insert_after(sc)
    html = '<!doctype html>\n' + str(soup).replace('<!DOCTYPE html>', '').lstrip()
    ex = os.path.join(D, 'extra', (page.strip('/').replace('/', '_') or 'home') + '.html')
    if fname == 'index.html' and os.path.exists(ex):
        add = open(ex, encoding='utf-8').read()
        k = html.find('<section class="pband"')
        html = html[:k] + add + html[k:] if k > 0 else html.replace('</main>', add + '</main>', 1)
    for a, b in FIX.get('*', []) + FIX.get(page, []):
        if a not in html: print('  fix not found:', page, a[:60])
        html = html.replace(a, b)
    out = os.path.join(ROOT, 'en', page); os.makedirs(out, exist_ok=True)
    open(os.path.join(out, fname), 'w', encoding='utf-8').write(html)

def runtime():
    global VER
    J = json.load(open(os.path.join(D, 'js2en.json'), encoding='utf-8'))
    DD = dict(M); DD.update(J)
    DD = {k: v for k, v in DD.items() if v is not None}
    tpl = open(os.path.join(D, 'i18n-en.tpl.js'), encoding='utf-8').read()
    js = tpl.replace('__DICT__', json.dumps(DD, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(ROOT, 'assets', 'i18n-en.js'), 'w', encoding='utf-8').write(js)
    import hashlib; VER = hashlib.md5(js.encode()).hexdigest()[:8]

VER = '1'
if __name__ == '__main__':
    runtime()
    for p in PAGES: build(p)
    for p, f in EXTRA: build(p, f)
    import subprocess; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'seo.py')], check=True)
    print('pages', len(PAGES), 'missing', len(missing))
    for m in sorted(missing)[:30]: print(' -', m)
