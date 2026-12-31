"""언론보도 썸네일: 남색 카드에 언론사 이름·날짜 (제목 맨 앞 '(언론사)'에서 이름을 읽음).
python3 tools/press_thumbs.py            # 언론보도 글 전체
python3 tools/press_thumbs.py <id> 이름  # 한 글, 이름 직접 지정
"""
import json, re, sys, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; M = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
def F(p, s): return ImageFont.truetype(p, s, index=1)
def make(name, date, out, W=640, H=400):
    logo = Image.open(os.path.join(ROOT, 'assets/ci/pns-horizontal-white.png')).convert('RGBA')
    S = 2; X = 80; im = Image.new('RGB', (W*S, H*S), '#1f3a5c'); d = ImageDraw.Draw(im)
    d.text((W*S-200*S, -30*S), '“', font=F(B, 260*S), fill='#27466d')
    d.rounded_rectangle((X*S, 44*S, (X+124)*S, 90*S), radius=23*S, fill='#2f8f4e')
    d.text(((X+62)*S, 67*S), '언론보도', font=F(B, 22*S), fill='white', anchor='mm')
    size = 80
    while size > 28 and d.textlength(name, font=F(B, size*S)) > (W-2*X)*S: size -= 2
    y = H*S/2-14*S
    d.text((X*S, y), name, font=F(B, size*S), fill='white', anchor='lm')
    d.text((X*S, y+size*S*0.62+22*S), date, font=F(M, 28*S), fill='#b9c7d8', anchor='lt')
    h = 40*S; lg = logo.resize((int(logo.width*h/logo.height), h), Image.LANCZOS)
    d.line((X*S, H*S-86*S, W*S-X*S, H*S-86*S), fill='#3a5679', width=2)
    im.paste(lg, (X*S, H*S-64*S), lg)
    im.resize((W, H), Image.LANCZOS).save(out, quality=88)
def outlet(t):
    m = re.match(r'\s*\(([^)]+)\)', t); return m.group(1).strip() if m else None
def run(only=None, name=None):
    pj = os.path.join(ROOT, 'data/press.json'); D = json.load(open(pj, encoding='utf-8')); done = []
    for p in D['posts']:
        if p.get('c') != '언론보도' or (only and p['id'] != only): continue
        n = name or outlet(p['t'])
        if not n: print('언론사 이름 없음:', p['id'], p['t']); continue
        rel = 'assets/press/%s-c2.jpg' % p['id']
        make(n, p['d'].replace('-', '.'), os.path.join(ROOT, rel))
        p['th'] = '/' + rel; done.append(p['id'])
        f = os.path.join(ROOT, 'data/posts/press/%s.json' % p['id'])
        if os.path.exists(f):
            raw = open(f, encoding='utf-8').read(); q = json.loads(raw); q['thumb'] = '/' + rel
            open(f, 'w', encoding='utf-8').write(json.dumps(q, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
    open(pj, 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, indent=1))
    lj = os.path.join(ROOT, 'data/latest.json')
    if os.path.exists(lj):
        raw = open(lj, encoding='utf-8').read(); L = json.loads(raw); th = {p['id']: p['th'] for p in D['posts'] if p.get('th')}
        def walk(o):
            if isinstance(o, dict):
                if o.get('id') in done and 'th' in o: o['th'] = th[o['id']]
                for v in o.values(): walk(v)
            elif isinstance(o, list):
                for v in o: walk(v)
        walk(L); open(lj, 'w', encoding='utf-8').write(json.dumps(L, ensure_ascii=False, indent=1))
    print('만듦', len(done))
if __name__ == '__main__':
    run(*(sys.argv[1:3])) if len(sys.argv) > 1 else run()
