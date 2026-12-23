"""사람과세상 HWPX 템플릿 도구 (python-hwpx 7.x)
   색: 오렌지 #F8B62B · 그린 #90C31F · 그레이 #595757 · 네이비 #1F3A5C
   글꼴: 맑은 고딕(제목·본문) — 모든 업무용 PC에 있는 글꼴"""
from hwpx.document import HwpxDocument

ORANGE, GREEN, GRAY, NAVY = '#F8B62B', '#90C31F', '#595757', '#1F3A5C'
INK, MUTE, LINE = '#222222', '#6B7178', '#BFC4CA'
TINT_O, TINT_N, TINT_G = '#FEF4DC', '#E9EEF4', '#F1F8E3'
FONT = '맑은 고딕'
LOGO = '/home/claude/home/assets/ci/pns-horizontal.png'
SYMBOL = '/home/claude/home/assets/ci/pns-symbol.png'
MM = 283.465  # HWPUNIT per mm


def mm(x):
    return int(round(x * MM))


class Doc:
    def __init__(self, landscape=False, margins=(20, 20, 15, 15)):
        self.d = HwpxDocument.new()
        self.land = landscape
        l, r, t, b = margins
        self.d.page.setup(paper_size='A4', orientation='landscape' if landscape else 'portrait',
                          margin_left_mm=l, margin_right_mm=r, margin_top_mm=t, margin_bottom_mm=b,
                          header_margin_mm=8, footer_margin_mm=8)
        self.width_mm = (297 if landscape else 210) - l - r
        S = self.d.styles
        self.S = S
        self.c = {}
        self.p = {}
        # 글자 모양
        def run(key, **k):
            self.c[key] = S.ensure_run(font=FONT, **k)
        run('body', size=11, color=INK)
        run('body_b', size=11, color=INK, bold=True)
        run('small', size=9, color=MUTE)
        run('small_b', size=9, color=NAVY, bold=True)
        run('title', size=20, color=NAVY, bold=True)
        run('subtitle', size=11, color=MUTE)
        run('h1', size=14, color=NAVY, bold=True)
        run('h1_num', size=14, color=ORANGE, bold=True)
        run('h2', size=12, color=INK, bold=True)
        run('mark_o', size=11, color=ORANGE, bold=True)
        run('mark_g', size=11, color=GREEN, bold=True)
        run('th', size=10, color=NAVY, bold=True)
        run('td', size=10, color=INK)
        run('td_b', size=10, color=INK, bold=True)
        run('note', size=9.5, color=MUTE)
        run('hint', size=10, color='#2F6FD6')  # 파란 안내 글씨: 작성 후 지우기
        run('org', size=11, color=GRAY, bold=True)
        run('big', size=28, color=NAVY, bold=True)
        run('huge', size=36, color=NAVY, bold=True)
        run('white_b', size=11, color='#FFFFFF', bold=True)
        # 문단 모양
        def para(key, **k):
            self.p[key] = S.ensure_paragraph_format(**k)
        para('body', alignment='JUSTIFY', line_spacing=160, margins={'prev': 0, 'next': mm(1)})
        para('left', alignment='LEFT', line_spacing=150)
        para('center', alignment='CENTER', line_spacing=150)
        para('right', alignment='RIGHT', line_spacing=150)
        para('title', alignment='LEFT', line_spacing=130, margins={'next': mm(1)})
        para('ctitle', alignment='CENTER', line_spacing=130, margins={'next': mm(2)})
        para('h1', alignment='LEFT', line_spacing=150, margins={'prev': mm(5), 'next': mm(2)}, break_setting={'keep_with_next': True})
        para('h2', alignment='LEFT', line_spacing=150, margins={'prev': mm(2.5), 'next': mm(1)}, break_setting={'keep_with_next': True})
        para('b1', alignment='JUSTIFY', line_spacing=160, margins={'left': mm(4), 'intent': -mm(4), 'next': mm(0.8)})
        para('b2', alignment='JUSTIFY', line_spacing=160, margins={'left': mm(9), 'intent': -mm(4), 'next': mm(0.6)})
        para('b3', alignment='JUSTIFY', line_spacing=160, margins={'left': mm(13), 'intent': -mm(3), 'next': mm(0.4)})
        para('note', alignment='LEFT', line_spacing=140, margins={'left': mm(4), 'next': mm(0.5)})
        para('cell', alignment='CENTER', line_spacing=130)
        para('cell_l', alignment='LEFT', line_spacing=140)
        para('cell_r', alignment='RIGHT', line_spacing=130)
        para('gap', alignment='LEFT', line_spacing=100)
        # 스타일(한글에서 F6 스타일 목록으로 고를 수 있게)
        st = [('PNS 문서 제목', 'title', 'title'), ('PNS 1. 대제목', 'h1', 'h1'), ('PNS 가. 중제목', 'h2', 'h2'),
              ('PNS 본문', 'body', 'body'), ('PNS □ 항목', 'b1', 'body'), ('PNS ○ 세부', 'b2', 'body'),
              ('PNS - 하위', 'b3', 'body'), ('PNS ※ 주석', 'note', 'note'), ('PNS 표 글자', 'cell', 'td')]
        self.style = {}
        for name, pk, ck in st:
            self.style[name] = S.ensure_style(name, style_type='PARA', para_pr_id_ref=self.p[pk], char_pr_id_ref=self.c[ck])
        self._first = True
        self._logo_id = None

    # ── 기본 문단 ──
    def para(self, parts, pk='body', style=None):
        """parts: 문자열 또는 [(text, char_key), ...]"""
        if isinstance(parts, str):
            parts = [(parts, 'body')]
        if self._first:
            # 새 문서의 첫 빈 문단 재사용
            ps = self.d.paragraphs
            p = ps[0] if ps else self.d.add_paragraph('', include_run=False)
            p.para_pr_id_ref = self.p[pk]
            for r in list(p.runs):
                try: r.remove()
                except Exception: pass
            self._first = False
        else:
            p = self.d.add_paragraph('', para_pr_id_ref=self.p[pk], include_run=False)
        if style:
            try:
                p.style_id_ref = self.style[style]
            except Exception:
                pass
        for t, ck in parts:
            p.add_run(t, char_pr_id_ref=self.c[ck])
        return p

    def gap(self, n=1):
        for _ in range(n):
            self.para([('', 'small')], 'gap')

    def title(self, text, sub=None, center=False):
        self.para([(text, 'title')], 'ctitle' if center else 'title', 'PNS 문서 제목')
        if sub:
            self.para([(sub, 'subtitle')], 'center' if center else 'left')

    def h1(self, num, text):
        return self.para([(f'{num} ', 'h1_num'), (text, 'h1')], 'h1', 'PNS 1. 대제목')

    def h2(self, text):
        return self.para([(text, 'h2')], 'h2', 'PNS 가. 중제목')

    def b1(self, text, mark='□'):
        if isinstance(text, list):
            return self.para([(mark + ' ', 'body')] + text, 'b1', 'PNS □ 항목')
        return self.para([(mark + ' ', 'body'), (text, 'body')], 'b1', 'PNS □ 항목')

    def b2(self, text, mark='○'):
        if isinstance(text, list):
            return self.para([(mark + ' ', 'body')] + text, 'b2', 'PNS ○ 세부')
        return self.para([(mark + ' ', 'body'), (text, 'body')], 'b2', 'PNS ○ 세부')

    def b3(self, text, mark='-'):
        return self.para([(mark + ' ', 'body'), (text, 'body')], 'b3', 'PNS - 하위')

    def note(self, text):
        return self.para([('※ ' + text, 'note')], 'note', 'PNS ※ 주석')

    def hint(self, text):
        """파란 안내 글씨(작성 방법) — 작성 후 지움"""
        return self.para([(text, 'hint')], 'left')

    # ── 그림 ──
    def logo(self, width_mm=42, align='LEFT', path=LOGO):
        data = open(path, 'rb').read()
        from PIL import Image
        w, h = Image.open(path).size
        if self._first:
            self._first = False
            p = self.d.paragraphs[0]
            p.para_pr_id_ref = self.p['left' if align == 'LEFT' else ('right' if align == 'RIGHT' else 'center')]
            self.d.add_picture(data, 'png', width_mm=width_mm, height_mm=width_mm * h / w, alignment=align)
            return
        self.d.add_picture(data, 'png', width_mm=width_mm, height_mm=width_mm * h / w, alignment=align)

    def cell_picture(self, cell, path, width_mm, align='CENTER'):
        from PIL import Image
        w, h = Image.open(path).size
        item = self.d.media.add_image(open(path, 'rb').read(), 'png')
        p = cell.paragraphs[0]
        p.para_pr_id_ref = self.p['center' if align == 'CENTER' else 'left']
        p.add_picture(item, width=mm(width_mm), height=mm(width_mm * h / w), treat_as_char=True)

    # ── 표 ──
    def table(self, rows, widths, header=True, head_fill=TINT_N, align=None, heights=None, border=LINE,
              bold_first_col=False, first_col_fill=None, merges=(), body_ck='td', head_ck='th'):
        nr, nc = len(rows), len(widths)
        if self._first:
            self.para([('', 'small')], 'gap')
        t = self.d.add_table(nr, nc, width=mm(self.width_mm), treat_as_char=True)
        t.set_column_widths(widths)
        t.set_borders(color=border, border_width_mm=0.12)
        for r, row in enumerate(rows):
            for c in range(nc):
                v = row[c] if c < len(row) else ''
                if v is None:
                    continue
                cell = t.cell(r, c)
                is_h = header and r == 0
                ck = head_ck if is_h else ('td_b' if (bold_first_col and c == 0) else body_ck)
                a = 'cell' if (is_h or (align and align[c] == 'C')) else ('cell_r' if (align and align[c] == 'R') else 'cell_l')
                lines = str(v).split('\n')
                # 첫 문단 재사용
                ps = cell.paragraphs
                p0 = ps[0]
                p0.para_pr_id_ref = self.p[a]
                for r_ in list(p0.runs):
                    try: r_.remove()
                    except Exception: pass
                p0.add_run(lines[0], char_pr_id_ref=self.c[ck])
                for ln in lines[1:]:
                    p = cell.add_paragraph('', para_pr_id_ref=self.p[a])
                    p.add_run(ln, char_pr_id_ref=self.c[ck])
                try:
                    cell.vertical_alignment = 'CENTER'
                except Exception:
                    pass
                cell.set_margins(left=mm(2), right=mm(2), top=mm(1.2), bottom=mm(1.2))
                if is_h and head_fill:
                    t.set_cell_shading(r, c, head_fill)
                elif first_col_fill and c == 0:
                    t.set_cell_shading(r, c, first_col_fill)
        if heights:
            for r, h in enumerate(heights):
                if h:
                    t.set_row_height(r, mm(h))
        for m in merges:
            t.merge_cells(*m)
        if header:
            try:
                t.set_header_rows(1)
            except Exception:
                pass
        self.para([('', 'small')], 'gap')
        return t

    def box(self, lines, fill=TINT_O, border=ORANGE, ck='body'):
        """색 상자(1칸 표): 요약·안내 강조"""
        t = self.d.add_table(1, 1, width=mm(self.width_mm), treat_as_char=True)
        t.set_borders(color=border, border_width_mm=0.3)
        t.set_cell_shading(0, 0, fill)
        cell = t.cell(0, 0)
        cell.set_margins(left=mm(4), right=mm(4), top=mm(2.5), bottom=mm(2.5))
        first = True
        for ln in lines:
            parts = ln if isinstance(ln, list) else [(ln, ck)]
            if first:
                p = cell.paragraphs[0]; first = False
                p.para_pr_id_ref = self.p['cell_l']
                for r_ in list(p.runs):
                    try: r_.remove()
                    except Exception: pass
            else:
                p = cell.add_paragraph('', para_pr_id_ref=self.p['cell_l'])
            for tx, k in parts:
                p.add_run(tx, char_pr_id_ref=self.c[k])
        self.para([('', 'small')], 'gap')
        return t

    def rule(self, color=NAVY, w=0.5):
        """가로 줄(빈 1칸 표의 위쪽 선)"""
        t = self.d.add_table(1, 1, width=mm(self.width_mm), treat_as_char=True)
        t.set_borders(color='#FFFFFF', border_width_mm=0.1)
        t.set_borders(sides=['top'], color=color, border_width_mm=w, inner=False)
        t.set_row_height(0, mm(1))
        return t

    def header_footer(self, header_text='사회적협동조합 사람과세상', footer=True):
        self.d.page.set_header(content=[{'align': 'RIGHT', 'children': [{'type': 'run', 'text': header_text}]}])
        if footer:
            self.d.page.set_footer(content=[{'align': 'CENTER', 'children': [
                {'type': 'run', 'text': '- '}, {'type': 'page_number', 'page_number': 'page'}, {'type': 'run', 'text': ' -'}]}])

    def page_break(self):
        p = self.d.add_paragraph('', para_pr_id_ref=self.p['gap'])
        try:
            p.page_break_before = True
        except Exception:
            pass
        self._last_break = p
        return p

    def save(self, path):
        self.d.save(path)
        return path
