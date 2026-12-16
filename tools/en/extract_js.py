"""JS·데이터 파일에서 화면에 나오는 한국어 조각을 모아 tools/en/todo_js.json 으로 쓴다 (이미 번역된 것은 뺀다)."""
import json, os, re, sys, glob
from bs4 import BeautifulSoup
sys.path.insert(0, os.path.dirname(__file__)); from pages import PAGES
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(D, '..', '..'))
HAN = re.compile(r'[가-힣]')
EDGE = re.compile(r'^[\s·:→←|()\[\]\-–—,./★•※]+|[\s·:→←|()\[\]\-–—,./★•※]+$')
JS = ['check', 'pool', 'banners', 'home', 'report-home', 'partners', 'impact', 'events', 'faq', 'forms', 'board']
def pieces(s):
    s = re.sub(r'\\n', '\n', s)
    for seg in re.split(r'<[^>]*>|\n', s):
        seg = seg.strip()
        if not HAN.search(seg): continue
        core = EDGE.sub('', seg)
        if core and HAN.search(core): yield core
lit = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"")
def from_js(txt):
    txt = re.sub(r'/\*.*?\*/', '', txt, flags=re.S)
    txt = re.sub(r'(?m)^\s*//.*$', '', txt)
    for m in lit.finditer(txt):
        yield from pieces(m.group(1) or m.group(2) or '')
def walk(o):
    if isinstance(o, str): yield from pieces(o)
    elif isinstance(o, list):
        for x in o: yield from walk(x)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k in ('src', 'doc', 'note', 'inbox', 'files', 'by', 'at', 'id', 'private', 'img', 'link', 'link2', 'logo', 'url', 'y'): continue
            yield from walk(v)
out = ['인증·지정·사업보고서', 'ESG 포럼', 'ESG 강좌', '경영 실무 강좌', '약', '년 · YouTube에서 보기 ↗', 'YouTube 새 창', '인터뷰', '개 더 보기', '창업팀 소개', '사회적기업가 인터뷰', '창업지원']
for j in JS:
    p = os.path.join(R, 'assets', j + '.js')
    if os.path.exists(p): out += list(from_js(open(p, encoding='utf-8').read()))
import subprocess
T = json.loads(subprocess.check_output(['node', '-e', "global.window={};eval(require('fs').readFileSync('" + os.path.join(R, 'assets/teams.js') + "','utf8'));console.log(JSON.stringify(window.TEAMS))"]))
for t in T:
    out += [x for x in [t[2], t[3]] + t[4].split(',') if x and HAN.search(x)]
for p in PAGES:
    soup = BeautifulSoup(open(os.path.join(R, p, 'index.html'), encoding='utf-8').read(), 'html.parser')
    for s in soup.find_all('script'):
        if not s.get('src') and s.string: out += list(from_js(s.string))
for f in ['banners', 'partners']:
    out += list(walk(json.load(open(os.path.join(R, 'data', f + '.json'), encoding='utf-8'))))
IMP = json.load(open(os.path.join(R, 'data', 'impact.json'), encoding='utf-8'))
for m in IMP['metrics']: out += list(pieces(m.get('label', ''))) + list(pieces(m.get('unit', ''))) + list(pieces(m.get('hint', '')))
for r in IMP['reports']:
    out += list(pieces(re.sub(r'\s*\((멘토링|기관)[^)]*\)\s*$', '', r.get('biz', ''))))
    for v in (r.get('st') or {}).values(): out += list(pieces(v))
M = json.load(open(os.path.join(D, 'ko2en.json'), encoding='utf-8'))
J = json.load(open(os.path.join(D, 'js2en.json'), encoding='utf-8')) if os.path.exists(os.path.join(D, 'js2en.json')) else {}
seen = set(); todo = []
for s in out:
    if s in seen or s in M or s in J: continue
    seen.add(s); todo.append(s)
json.dump(todo, open(os.path.join(D, 'todo_js.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(todo))
