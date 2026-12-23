"""HWPX 미리보기(근사): 우리가 만든 템플릿을 HTML로 그려 PNG로 찍는다. 한글과 똑같지는 않다."""
import zipfile, re, sys, base64, os, html
from lxml import etree

NS = {'hp': 'http://www.hancom.co.kr/hwpml/2011/paragraph', 'hh': 'http://www.hancom.co.kr/hwpml/2011/head',
      'hc': 'http://www.hancom.co.kr/hwpml/2011/core', 'hs': 'http://www.hancom.co.kr/hwpml/2011/section',
      'opf': 'http://www.idpf.org/2007/opf/'}
U = 283.465  # hwpunit/mm


def q(t):
    ns, n = t.split(':'); return '{%s}%s' % (NS[ns], n)


def load(path):
    z = zipfile.ZipFile(path)
    head = etree.fromstring(z.read('Contents/header.xml'))
    sec = etree.fromstring(z.read('Contents/section0.xml'))
    hpf = etree.fromstring(z.read('Contents/content.hpf'))
    bins = {}
    for it in hpf.iter('{http://www.idpf.org/2007/opf/}item'):
        href = it.get('href')
        if href and href.startswith('BinData/'):
            bins[it.get('id')] = 'data:image/png;base64,' + base64.b64encode(z.read(href)).decode()
    fonts = {}
    for ff in head.iter(q('hh:fontface')):
        if ff.get('lang') == 'HANGUL':
            for f in ff.iter(q('hh:font')): fonts[f.get('id')] = f.get('face')
    cp = {}
    for c in head.iter(q('hh:charPr')):
        fr = c.find(q('hh:fontRef'))
        cp[c.get('id')] = dict(size=int(c.get('height', 1000)) / 100, color=c.get('textColor', '#000'),
                               bold=c.find(q('hh:bold')) is not None, font=fonts.get(fr.get('hangul') if fr is not None else '0', ''))
    pp = {}
    for p in head.iter(q('hh:paraPr')):
        al = p.find(q('hh:align')); ls = p.find('.//' + q('hh:lineSpacing')); mg = p.find('.//' + q('hh:margin'))
        m = {}
        if mg is not None:
            for k in ('left', 'intent', 'prev', 'next'):
                e = mg.find(q('hc:' + k)); m[k] = int(e.get('value', 0)) if e is not None else 0
        pp[p.get('id')] = dict(align=(al.get('horizontal') if al is not None else 'LEFT'), ls=int(ls.get('value', 160)) if ls is not None else 160, m=m)
    bf = {}
    for b in head.iter(q('hh:borderFill')):
        fill = b.find('.//' + q('hc:winBrush'))
        sides = {}
        for s in ('top', 'bottom', 'left', 'right'):
            e = b.find(q('hh:' + s + 'Border'))
            if e is not None: sides[s] = (e.get('type'), e.get('width', '0.1 mm'), e.get('color', '#000'))
        bf[b.get('id')] = dict(fill=fill.get('faceColor') if fill is not None else None, sides=sides)
    return z, head, sec, bins, cp, pp, bf


def render(path):
    z, head, sec, bins, cp, pp, bf = load(path)
    pg = sec.find('.//' + q('hp:pagePr')); mg = pg.find(q('hp:margin'))
    W, H = int(pg.get('width')) / U, int(pg.get('height')) / U
    if pg.get('landscape') == 'NARROWLY': W, H = H, W
    ml, mr, mt, mb = [int(mg.get(k)) / U for k in ('left', 'right', 'top', 'bottom')]

    def para(p):
        pr = pp.get(p.get('paraPrIDRef'), dict(align='LEFT', ls=160, m={}))
        al = {'JUSTIFY': 'justify', 'CENTER': 'center', 'RIGHT': 'right'}.get(pr['align'], 'left')
        m = pr['m']
        st = f"text-align:{al};line-height:{pr['ls']/100*1.0:.2f};margin:{m.get('prev',0)/U:.1f}mm 0 {m.get('next',0)/U:.1f}mm {m.get('left',0)/U:.1f}mm;text-indent:{m.get('intent',0)/U:.1f}mm;min-height:1em"
        out = []
        for r in p.findall(q('hp:run')):
            c = cp.get(r.get('charPrIDRef'), {})
            cs = f"font-size:{c.get('size',10)}pt;color:{c.get('color','#000')};font-weight:{700 if c.get('bold') else 400}"
            for ch in r:
                if ch.tag == q('hp:t'):
                    out.append(f'<span style="{cs}">{html.escape(ch.text or "")}</span>')
                elif ch.tag == q('hp:tbl'):
                    out.append(table(ch))
                elif ch.tag == q('hp:pic'):
                    img = ch.find('.//' + q('hc:img')); sz = ch.find(q('hp:sz'))
                    w = int(sz.get('width')) / U if sz is not None else 30
                    src = bins.get(img.get('binaryItemIDRef')) if img is not None else ''
                    out.append(f'<img src="{src}" style="width:{w:.1f}mm;vertical-align:middle">')
        return f'<div style="{st}">{"".join(out) or "&nbsp;"}</div>'

    def table(t):
        rows = []
        for tr in t.findall(q('hp:tr')):
            cells = []
            for tc in tr.findall(q('hp:tc')):
                sp = tc.find(q('hp:cellSpan')); sz = tc.find(q('hp:cellSz'))
                b = bf.get(tc.get('borderFillIDRef'), {})
                css = [f"width:{int(sz.get('width'))/U:.1f}mm", f"height:{int(sz.get('height'))/U:.1f}mm"]
                if b.get('fill') and b['fill'] not in ('none',): css.append(f"background:{b['fill']}")
                for s, (ty, wd, col) in b.get('sides', {}).items():
                    css.append(f"border-{s}:{'0' if ty == 'NONE' else wd.replace(' ', '')} solid {col}")
                inner = ''.join(para(p) for p in tc.iter(q('hp:p')) if p.getparent().tag == q('hp:subList'))
                va = tc.find(q('hp:subList')).get('vertAlign', 'CENTER').lower()
                cells.append(f'<td colspan="{sp.get("colSpan")}" rowspan="{sp.get("rowSpan")}" style="{";".join(css)};padding:1mm 2mm;vertical-align:{"middle" if va=="center" else va}">{inner}</td>')
            rows.append('<tr>' + ''.join(cells) + '</tr>')
        return '<table style="border-collapse:collapse;table-layout:fixed;margin:0 auto">' + ''.join(rows) + '</table>'

    body = ''.join(para(p) for p in sec.findall(q('hp:p')))
    return f'''<!doctype html><meta charset="utf-8"><style>@page{{size:{W:.1f}mm {H:.1f}mm;margin:0}}body{{margin:0;font-family:'Malgun Gothic','Pretendard','Noto Sans KR',sans-serif}}
.pg{{width:{W:.1f}mm;padding:{mt:.1f}mm {mr:.1f}mm {mb:.1f}mm {ml:.1f}mm;box-sizing:border-box;background:#fff}}td div{{margin:0!important;text-indent:0!important}}</style><div class="pg">{body}</div>'''


if __name__ == '__main__':
    for f in sys.argv[1:]:
        open(os.path.splitext(f)[0] + '.preview.html', 'w').write(render(f))
