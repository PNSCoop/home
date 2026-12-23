"""페이지별 공유 미리보기 그림(1200×630) 만들기 → assets/og/<이름>.jpg, assets/og/en/<이름>.jpg
   카카오톡·페이스북·링크드인에 주소를 붙였을 때 보이는 그림. 페이지 이름(작은 글씨)과 첫 제목(h1)을 넣음.
   쓰는 법: python3 tools/og_cards.py  (글꼴: Pretendard OTF가 /tmp/pf/package/dist/public/static/ 에 있어야 함
   — npm pack pretendard 후 풀기). 만든 뒤 tools/seo.py 가 각 페이지에 og:image 로 넣음"""
import os, re, sys, html
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.join(R, 'tools', 'en')); from pages import PAGES
F = '/tmp/pf/package/dist/public/static/Pretendard-'
NAVY, GOLD, GREEN, INK = '#1f3a5c', '#e0a52a', '#8cc63f', '#1f2427'

def slug(p): return p.strip('/').replace('/', '-') or 'home'

def page_text(path, en):
    s = open(path, encoding='utf-8').read()
    t = html.unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1))
    t = re.split(r' · | \| ', t)[0].strip()
    m = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
    h = html.unescape(re.sub(r'<br\s*/?>', '\n', m.group(1))) if m else ''
    h = re.sub(r'<[^>]+>', '', h).strip()
    return t, h

def wrap(d, text, font, w):
    out = []
    for para in text.split('\n'):
        cur = ''
        for word in para.split(' '):
            nx = (cur + ' ' + word).strip()
            if d.textlength(nx, font=font) <= w: cur = nx
            else:
                if cur: out.append(cur)
                cur = word
        if cur: out.append(cur)
    return out

def card(name, head, out, en, S=2):
    W, H = 1200 * S, 630 * S
    im = Image.new('RGB', (W, H), '#ffffff'); d = ImageDraw.Draw(im)
    # 오른쪽 아래 심볼 모티프(아치 셋 + 점 셋), 연하게
    k = 0.56; lw = int(30 * S * k); cx = W - 165 * S; base = H - 22 * S
    soft = {GOLD: '#f6e3b8', GREEN: '#dcefc4'}
    for i, (dx, r) in enumerate([(-170, 150), (0, 170), (170, 150)]):
        x = cx + dx * S * k; rr = r * S * k; top = base - int(560 * S * k) + (0 if i == 1 else int(70 * S * k))
        c = soft[GOLD]
        d.arc([x - rr, top, x + rr, top + 2 * rr], 180, 360, fill=c, width=lw)
        d.line([x - rr + lw / 2, top + rr, x - rr + lw / 2, base], fill=c, width=lw); d.line([x + rr - lw / 2, top + rr, x + rr - lw / 2, base], fill=c, width=lw)
        hr = int((62 if i == 1 else 54) * S * k); hy = top - hr - int(40 * S * k)
        d.ellipse([x - hr, hy - hr, x + hr, hy + hr], fill=soft[GREEN] if i == 1 else c)
    # 아래 띠(초록·노랑)
    d.rectangle([0, H - 16 * S, W * 0.34, H], fill=GREEN); d.rectangle([W * 0.34, H - 16 * S, W, H], fill=GOLD)
    pad = 72 * S
    logo = Image.open(os.path.join(R, 'assets/ci', 'pns-pnsc-hires.png' if en else 'pns-horizontal.png')).convert('RGBA')
    lh = 74 * S; logo = logo.resize((int(logo.width * lh / logo.height), lh), Image.LANCZOS)
    im.paste(logo, (pad, pad - 8 * S), logo)
    f_tag = ImageFont.truetype(F + 'Bold.otf', 28 * S)
    y = pad + 122 * S
    if name:
        tw = d.textlength(name, font=f_tag)
        d.rounded_rectangle([pad, y, pad + tw + 40 * S, y + 52 * S], radius=26 * S, fill=NAVY)
        d.text((pad + 20 * S, y + 26 * S), name, font=f_tag, fill='#ffffff', anchor='lm'); y += 84 * S
    fs = 58
    while True:
        f_h = ImageFont.truetype(F + 'ExtraBold.otf', fs * S); lines = wrap(d, head, f_h, 690 * S)
        if (len(lines) <= 3 and y + len(lines) * fs * 1.3 * S < H - 90 * S) or fs <= 36: break
        fs -= 2
    for ln in lines: d.text((pad, y), ln, font=f_h, fill=INK); y += int(fs * 1.3 * S)
    f_u = ImageFont.truetype(F + 'SemiBold.otf', 24 * S)
    d.text((pad, H - 48 * S), 'www.pns.or.kr' + ('/en' if en else ''), font=f_u, fill='#5b636b', anchor='ls')
    im.resize((1200, 630), Image.LANCZOS).save(out, quality=86, optimize=False)

if __name__ == '__main__':
    for p in PAGES:
        for en in (False, True):
            path = os.path.join(R, 'en' if en else '', p, 'index.html')
            t, h = page_text(path, en)
            name = '' if p == '' else re.split(r':', t)[0].strip()
            if not h or h.strip().lower() == t.strip().lower():
                m = re.search(r'<meta (?:name="description" content="([^"]*)"|content="([^"]*)" name="description")', open(path, encoding='utf-8').read())
                h = html.unescape((m.group(1) or m.group(2)) if m else t); h = re.split(r'(?<=[.])\s', h)[0].rstrip('.')
            out = os.path.join(R, 'assets/og', 'en' if en else '', slug(p) + '.jpg')
            card(name, (h or t).replace('\n', ' ') if en else (h or t), out, en)
            print(out.replace(R + '/', ''), '|', name, '|', h.replace('\n', ' / '))
