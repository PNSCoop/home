"""한국어 페이지에서 번역할 문자열을 뽑아 tools/en/todo.json 에 넣는다 (이미 번역된 것은 제외)."""
import json, re, os, sys
from bs4 import BeautifulSoup, NavigableString, Comment
sys.path.insert(0, os.path.dirname(__file__)); from pages import PAGES
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
HAN = re.compile(r'[가-힣]')
ATTRS = ['alt', 'title', 'placeholder', 'aria-label', 'data-done', 'data-done-sub', 'data-fold', 'data-track', 'label']
def strings(html):
    soup = BeautifulSoup(html, 'html.parser'); out = []
    for t in soup.find_all(string=True):
        if isinstance(t, Comment) or t.parent.name in ('script', 'style'): continue
        s = t.strip()
        if s and HAN.search(s): out.append(s)
    for el in soup.find_all(True):
        for a in ATTRS:
            v = el.get(a)
            if isinstance(v, str) and HAN.search(v): out.append(v.strip())
        if el.name == 'meta' and el.get('content') and HAN.search(el['content']): out.append(el['content'].strip())
    return out
if __name__ == '__main__':
    mp = os.path.join(os.path.dirname(__file__), 'ko2en.json')
    M = json.load(open(mp)) if os.path.exists(mp) else {}
    todo, seen = [], set()
    for p in PAGES:
        for s in strings(open(os.path.join(ROOT, p, 'index.html'), encoding='utf-8').read()):
            if s not in M and s not in seen: seen.add(s); todo.append(s)
    json.dump(todo, open(os.path.join(os.path.dirname(__file__), 'todo.json'), 'w'), ensure_ascii=False, indent=0)
    print(len(todo), sum(len(s) for s in todo))
