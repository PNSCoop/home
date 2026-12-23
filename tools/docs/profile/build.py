"""사람과세상 기관 소개 인쇄물: 회사소개서(A4) · 브로슈어(A4 8쪽, A3 반접 중철) · 리플릿(A3 4단 병풍 접지)
   내용은 홈페이지에 공개된 사실만 씁니다(기관소개·임팩트·창업지원·성장지원·교육지원 페이지).
   쓰는 법: python3 tools/docs/profile/build.py  → assets/docs/pns-profile-*.pdf
   글꼴: Pretendard OTF(/tmp/pf/package/dist/public/static — npm pack pretendard 후 풀기), 렌더링: Playwright(Chromium)"""
import os, base64, subprocess, json, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FONT = '/tmp/pf/package/dist/public/static/Pretendard-'
OUT = os.path.join(R, 'assets', 'docs')
WORK = '/tmp/pns-profile'
os.makedirs(WORK, exist_ok=True)

NAVY, ORANGE, GREEN, GRAY = '#1F3A5C', '#F8B62B', '#90C31F', '#595757'


def img(path):
    p = os.path.join(R, path)
    ext = 'png' if p.endswith('.png') else 'jpeg'
    return f'data:image/{ext};base64,' + base64.b64encode(open(p, 'rb').read()).decode()


LOGO, LOGO_W = img('assets/ci/pns-horizontal.png'), img('assets/ci/pns-horizontal-white.png')
PH = {k: img(f'assets/photos/{k}.jpg') for k in ['hero', 'community', 'lecture', 'mentor', 'seminar', 'startteam', 'consult', 'team', 'value', 'esgteam', 'partner', 'award', 'bandsse']}


def arches(w=260, op=1.0, c1=ORANGE, c2=GREEN):
    """사람과세상 심볼 모티프(아치 셋 + 점 셋)"""
    return f'''<svg viewBox="0 0 260 230" width="{w}" style="opacity:{op}" aria-hidden="true">
<g fill="none" stroke="{c1}" stroke-width="16" stroke-linecap="round">
<path d="M28 230V128a42 42 0 0 1 84 0v102"/><path d="M88 230V100a42 42 0 0 1 84 0v130"/><path d="M148 230V128a42 42 0 0 1 84 0v102"/></g>
<circle cx="70" cy="60" r="22" fill="{c1}"/><circle cx="130" cy="30" r="25" fill="{c2}"/><circle cx="190" cy="60" r="22" fill="{c1}"/></svg>'''


CSS = f'''
@font-face{{font-family:P;font-weight:400;src:url(file://{FONT}Regular.otf)}}
@font-face{{font-family:P;font-weight:500;src:url(file://{FONT}Medium.otf)}}
@font-face{{font-family:P;font-weight:600;src:url(file://{FONT}SemiBold.otf)}}
@font-face{{font-family:P;font-weight:700;src:url(file://{FONT}Bold.otf)}}
@font-face{{font-family:P;font-weight:800;src:url(file://{FONT}ExtraBold.otf)}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:P,sans-serif;color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact;word-break:keep-all;line-height:1.55}}
.pg{{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;background:#fff}}
.pad{{padding:20mm 18mm 16mm}}
.navy{{background:{NAVY};color:#fff}}
.kick{{font-size:10pt;font-weight:700;color:{ORANGE};letter-spacing:.02em}}
h1{{font-size:28pt;line-height:1.25;font-weight:800;color:{NAVY};margin:2mm 0 5mm;letter-spacing:-.01em}}
.navy h1{{color:#fff}}
h2{{font-size:15.5pt;font-weight:800;color:{NAVY};margin:0 0 2mm}}
h3{{font-size:12pt;font-weight:700;color:{NAVY};margin:0 0 1mm}}
p,li{{font-size:10.5pt;color:#333}}
.lead{{font-size:12pt;color:#444;line-height:1.65}}
.navy p,.navy .lead{{color:#d3dbe5}}
.mute{{color:#6b7178;font-size:8pt}}
.foot{{position:absolute;left:18mm;right:18mm;bottom:9mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#8a9097}}
.foot img{{height:5.2mm}}
.navy .foot{{color:#9fb0c3}}
.g2{{display:grid;grid-template-columns:1fr 1fr;gap:5mm}}
.g3{{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}}
.g4{{display:grid;grid-template-columns:repeat(4,1fr);gap:3.5mm}}
.card{{background:#f4f6f8;border-radius:3.5mm;padding:5mm}}
.card.o{{background:#fef4dc}}.card.g{{background:#eef6dd}}
.num{{font-size:27pt;font-weight:800;color:{NAVY};line-height:1.1;letter-spacing:-.02em}}
.num small{{font-size:11pt;color:{ORANGE};font-weight:800;margin-left:.6mm}}
.navy .num{{color:#fff}}
.lbl{{font-size:9.5pt;color:#555;margin-top:1mm}}.navy .lbl{{color:#c9d3df}}
.per{{font-size:7.8pt;color:#8a9097}}
.photo{{width:100%;object-fit:cover;border-radius:3.5mm;display:block}}
.dot{{display:inline-block;width:2.6mm;height:2.6mm;border-radius:50%;background:{ORANGE};margin-right:1.6mm;vertical-align:.3mm}}
.tbl{{width:100%;border-collapse:collapse;font-size:10pt}}
.tbl th{{text-align:left;width:30mm;color:{NAVY};font-weight:700;padding:2.2mm 0;border-bottom:.3mm solid #dde1e6;vertical-align:top}}
.tbl td{{padding:2.2mm 0;border-bottom:.3mm solid #dde1e6;color:#333}}
.step{{display:flex;gap:3mm;align-items:flex-start;margin-bottom:2.8mm}}
.step>b{{flex:none;width:8mm;height:8mm;border-radius:50%;background:{NAVY};color:#fff;font-size:8.5pt;display:flex;align-items:center;justify-content:center}}
.step:nth-child(3n+1)>b{{background:{ORANGE}}}.step:nth-child(3n+2)>b{{background:{GREEN}}}
.tag{{display:inline-block;font-size:7.5pt;font-weight:700;color:{NAVY};background:#e9eef4;border-radius:2mm;padding:.6mm 2mm;margin:0 1mm 1mm 0}}
.quote{{font-size:13pt;font-weight:700;color:{NAVY};line-height:1.5}}
ul.l{{padding-left:4mm}}ul.l li{{margin-bottom:1mm}}
.ring{{position:relative;width:168mm;height:168mm;margin:4mm auto 0}}
.ring .c{{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64mm;height:64mm;border-radius:50%;background:{NAVY};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6mm}}
.ring .c b{{font-size:12pt;line-height:1.35}}.ring .c span{{font-size:8pt;color:#c9d3df;margin-top:1.5mm}}
.ring .n{{position:absolute;width:46mm;transform:translate(-50%,-50%);text-align:center}}
.ring .n i{{display:inline-flex;width:11mm;height:11mm;border-radius:50%;background:{ORANGE};color:#fff;font-style:normal;font-weight:800;font-size:10pt;align-items:center;justify-content:center;margin-bottom:1mm}}
.ring .n:nth-of-type(even) i{{background:{GREEN}}}
.ring .n b{{display:block;font-size:11pt;color:{NAVY};line-height:1.3}}.ring .n span{{font-size:8.6pt;color:#555;display:block;line-height:1.35;margin-top:.6mm}}
'''

# ───────────── 내용(홈페이지 공개 자료 기준) ─────────────
ABOUT = '사회적협동조합 사람과세상은 2014년 고용노동부 인가를 받은 사회연대경제 통합지원기관입니다. 사회적기업과 협동조합이 처음 문을 열 때부터 단단히 자리 잡을 때까지, 설립·인증·성장·판로를 한곳에서 돕습니다.'
GREET = '사람과세상은 사회연대경제를 통한 사회적가치 창출과 활성화를 위한 전문가 조직을 지향하며 설립되었습니다. 사회연대경제조직을 지원하는 것은 물론, 다양한 지역자원을 사회연대경제조직과 이어 기반을 만들고, 모델을 발굴하고, 성장을 돕고 있습니다. “더 멋진 세상을 위해” 사회연대경제조직의 동반자로서 한 걸음 더 다가서고, 한 번 더 듣고, 한 번 더 고민하는 전문가 공동체가 되겠습니다.'
FACTS = [('설립', '2014년 12월 · 사회적협동조합 설립 인가 (고용노동부 제46호)'), ('인증', '사회적기업 인증 제2025-035호 (고용노동부, 2025)'),
         ('지정', '지정기부금단체 (기획재정부, 2015)'), ('조직', '직원 16명 · 조합원 28명 · 창업육성본부 · 성장지원본부 · SVI×ESG 센터 · 경영지원팀'),
         ('본사', '경기도 수원시 영통구 동탄지성로 470번길 34, 상가동 2층'), ('운영 센터', '소셜캠퍼스 온 경기남부(성남) · 경기북부(양주) — 사회적기업 성장지원센터')]
STEPS8 = [('사회연대경제 조직 발굴', '지역과 연대한 교육으로 창업할 기업 발굴'), ('인큐베이팅', '창업 멘토링, 전담 매니저'), ('제도 진입', '(예비)사회적기업 인증·지정 교육·컨설팅'),
          ('액셀러레이팅', '사회성과 관리, 심화 경영 컨설팅, 홍보·마케팅'), ('네트워크·자원 연계', '업종·지역 네트워크, 공공구매, CSR·CSV'),
          ('사회적가치 측정', 'SVI 측정, ESG 교육·진단, 경영공시'), ('지역문제 발굴', '모인 기업·사람과 새로운 사회문제 발견'), ('이슈 발신·정책 제안', '정부·지자체에 정책 제안, 새 창업팀 발굴로')]
NUMS = [('361', '팀', '창업 인큐베이팅', '2016~2025'), ('7,416', '시간', '멘토링', '2017~2026'), ('188', '명', '창업기업 고용 창출', '2016~2023'),
        ('21', '곳', '함께한 경기 시·군', '누적'), ('9,794', '명', '교육 참여', '기록된 해 보고서 합계'), ('3.16', '배', '지원금 대비 매출', '2024 성장패키지')]
AWARDS = [('2020', '대통령 표창', '사회연대경제 활성화'), ('2021', '국무총리 표창', '사회적기업의 날'), ('2021', '권역별 통합지원기관 최우수기관', '한국사회적기업진흥원'),
          ('2018', '부총리 겸 기획재정부장관 표창', '협동조합 발전 기여'), ('2018', '고용노동부 장관 표창', '사회적기업 활성화 유공'), ('2022', '경기도지사 표창', '사회연대경제 활성화')]
HIST = [('2014', '사회적협동조합 설립 인가 (고용노동부 제46호)'), ('2015', '지정기부금단체 지정, 경기도 사회연대경제 혁신모델 창업오디션 주관'), ('2016', '사회적기업가 육성사업 업무협약 (한국사회적기업진흥원)'),
        ('2020', '사회적기업 성장지원센터 ‘소셜캠퍼스 온 경기’ 운영, 대통령 표창'), ('2023', '서로같이 평생교육원 설립, ESG경영평가사 민간자격 등록'), ('2025', '사회적기업 인증 (제2025-035호)'),
        ('2026', '경기지역 사회적기업 창업·경영지원 전문기관 선정, 사회적경제 성장패키지 경기 남부 운영기관 선정')]
CASES = [('주식회사 브라운스킨', '커피박으로 만든 재생가죽', '2022 육성사업 · 2024 성장패키지', '가죽 공방 규모, 지재권 없음', '매출 4,500만 → 2.9억 원(2022→2024) · 지재권 출원 3건 · 사회적기업 인증'),
         ('웨이즈사회적협동조합', '발달장애인과 함께 만드는 간식 브랜드', '2026 창업지원 · 우수 창업팀', '3년간 야시장 판매에 의존, 발달장애인 정규직 0명', '매출 전년 대비 약 2.1배 · 첫 발달장애인 정규직 채용 · 경기형 예비사회적기업(2026)'),
         ('사회적협동조합 내비두', '고립·은둔 청·중장년의 회복과 자립', '2026 창업지원 · 우수 창업팀', '매출 7,279만 원, 고용 2명(2025)', '매출 2억 4,734만 원(2026.10 기준) · 고용 5명(고립·은둔 청년 4명) · 예비사회적기업 지정(2026)')]
PARTNER = ['사회적기업 창업 후원', '사회연대경제 제품 구매·판로', '사회공헌 프로그램 기획', '임직원 참여·프로보노', 'ESG·사회적가치 교육', '성과 측정·보고']
SITES = [('본사 · 수원', '경기도 수원시 영통구 동탄지성로 470번길 34, 상가동 2층', '031-894-5120'),
         ('소셜캠퍼스 온 경기남부', '경기도 성남시 수정구 성남대로 1182 KT모란빌딩 5·6층', '031-721-0719'),
         ('소셜캠퍼스 온 경기북부', '경기도 양주시 덕계로 140 진산메디프라자 4·5층', '031-868-8061')]
NOTE = '숫자는 사업별 최종보고서·연차보고서에서 가져왔으며, 과거 실적을 모으는 중이라 실제보다 낮을 수 있습니다. 기준 기간은 숫자마다 함께 적었습니다.'


def strip(keys, h=52, flow=False):
    pos = 'margin:7mm 18mm 0' if flow else 'position:absolute;left:18mm;right:18mm;bottom:17mm'
    return f'<div style="{pos};display:grid;grid-template-columns:repeat({len(keys)},1fr);gap:4mm">'  + ''.join(
        f'<img class="photo" src="{PH[k]}" style="height:{h}mm">' for k in keys) + '</div>'


def foot(n, dark=False):
    return f'<div class="foot"><span>사회적협동조합 사람과세상 · www.pns.or.kr</span><span>{n:02d}</span></div>' if n else ''


# ───────────── 페이지 ─────────────
def p_cover(kind='기관 소개서'):
    return f'''<section class="pg navy">
<div style="position:absolute;right:-30mm;top:-20mm;opacity:.16">{arches(560, 1, '#FFFFFF', '#FFFFFF')}</div>
<img src="{PH['hero']}" style="position:absolute;left:0;right:0;bottom:0;width:100%;height:118mm;object-fit:cover;opacity:.95">
<div style="position:absolute;left:0;right:0;bottom:118mm;height:30mm;background:linear-gradient(transparent,{NAVY})"></div>
<div class="pad" style="position:relative">
<img src="{LOGO_W}" style="height:13mm">
<p class="kick" style="margin-top:34mm;font-size:12pt">{kind}</p>
<h1 style="font-size:34pt;margin-top:4mm">더 멋진 세상을 위해,<br>사회연대경제 곁에서<br>함께 걷습니다</h1>
<p class="lead" style="max-width:150mm">{ABOUT}</p></div></section>'''


def p_greet(n):
    rows = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in FACTS)
    return f'''<section class="pg"><div class="pad">
<p class="kick">인사말 · 기관 개요</p><h1>한 번 더 듣고,<br>한 번 더 고민합니다</h1>
<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8mm;align-items:start">
<div><p class="lead">{GREET}</p><p style="margin-top:4mm;font-weight:700;color:{NAVY}">사회적협동조합 사람과세상 임직원 일동</p></div>
<img class="photo" src="{PH['team']}" style="height:62mm"></div>
<h2 style="margin-top:9mm">기관 개요</h2><table class="tbl">{rows}</table>
<div class="g3" style="margin-top:8mm">
<div class="card o"><h3>미션</h3><p>사회연대경제의 활성화와 지속가능성을 지원하는 전문가 조직</p></div>
<div class="card"><h3>비전</h3><p>연대와 협동을 통한 사회연대경제 활성화와 사회적가치 창출</p></div>
<div class="card g"><h3>핵심가치</h3><p>공감 · 전문가 · 지속성 — 현장의 목소리에 공감하고, 전문성으로 답하며, 오래 함께합니다.</p></div></div>
</div>{foot(n)}</section>'''


def p_ring(n):
    import math
    nodes = ''
    for i, (t, s) in enumerate(STEPS8):
        a = -math.pi / 2 + i * 2 * math.pi / 8
        x, y = 50 + 39 * math.cos(a), 50 + 39 * math.sin(a)
        nodes += f'<div class="n" style="left:{x:.1f}%;top:{y:.1f}%"><i>{i+1:02d}</i><b>{t}</b><span>{s}</span></div>'
    return f'''<section class="pg"><div class="pad">
<p class="kick">사람과세상이 하는 일</p><h1>성장 단계마다 필요한 지원을<br>한곳에서</h1>
<p class="lead">지역과 연대해 사회연대경제를 꿈꾸는 기업을 찾아 창업을 돕고, 사회적기업 등 제도에 들어서 성장하고 운영되도록 곁에 있습니다. 그 과정에서 생긴 현안은 네트워크와 자원으로 풀고, 기업이 만든 사회적가치는 SVI·ESG로 측정해 보여 줍니다.</p>
<div class="ring"><svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%"><circle cx="50" cy="50" r="39" fill="none" stroke="#e3e7ec" stroke-width=".5" stroke-dasharray="1.2 1.2"/></svg>
<div class="c"><b>사회연대경제를 통한<br>지역사회혁신과<br>지속가능성 제고</b><span>01~08 단계가 한 바퀴 돌아<br>다시 이어집니다</span></div>{nodes}</div>
</div>{foot(n)}</section>'''


def p_startup(n):
    steps = ['모집·선발', '기업 진단', '미션·비전 워크숍', '마인드 리셋 워크숍', '교육·멘토링', '중간 점검 (Cynosure Day)', '성과 발표 (Debut Day)', '사후 관리']
    return f'''<section class="pg"><div class="pad">
<p class="kick">창업지원 · AIM×Startup</p><h1>아이디어가<br>사회적기업이 되기까지</h1>
<p class="lead">혁신적인 아이디어로 사회문제를 해결하려는 예비 사회적기업가가 창업에 필요한 자금, 멘토링, 교육을 한 번에 받을 수 있도록 곁에서 돕습니다.</p>
<div class="g3" style="margin-top:7mm">
<div class="card o"><h3>사회적기업 창업지원사업</h3><p>고용노동부·한국사회적기업진흥원 사업. 경기권역 예비 사회적기업가(팀)를 발굴해 창업 전 과정을 지원합니다.</p></div>
<div class="card"><h3>사회적경제 성장패키지</h3><p>경기도사회적경제원 사업. 창업 이후 성장 단계 기업에 맞춤 교육과 컨설팅을 제공합니다.</p></div>
<div class="card g"><h3>지역 창업지원</h3><p>남양주 사회연대경제 창업지원센터, 포천 씨앗기업 등 시·군과 함께하는 지역 프로그램.</p></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:8mm">
<div><h2>창업 인큐베이팅 8단계</h2>{''.join(f'<div class="step"><b>{i+1}</b><p style="padding-top:1.3mm">{s}</p></div>' for i, s in enumerate(steps))}</div>
<div><img class="photo" src="{PH['startteam']}" style="height:58mm"><div class="g2" style="margin-top:5mm">
<div><div class="num">361<small>팀</small></div><div class="lbl">창업 인큐베이팅</div><div class="per">2016~2025</div></div>
<div><div class="num">8천만<small>원</small></div><div class="lbl">창업팀당 최대 창업자금</div><div class="per">팀 유형별 2천만~8천만 원</div></div></div></div></div>
<h2 style="margin-top:4mm">함께 지원하는 여섯 가지</h2><p>법인 설립·인증 · 담임·전문 멘토링 · 창업 자금 · 교육 · 판로·금융·홍보 자원 연계 · 창업 이후 후속 멘토링</p>
</div>{strip(['mentor', 'consult'], 46)}{foot(n)}</section>'''


def p_growth(n):
    return f'''<section class="pg"><div class="pad">
<p class="kick">성장지원 · 소셜캠퍼스 온 경기</p><h1>창업 다음 단계,<br>흔들리지 않고 자라도록</h1>
<p class="lead">한국사회적기업진흥원 경기권역 사회적기업 창업·경영지원 전문기관으로서, 경기 남부(성남)·북부(양주) 사회적기업 성장지원센터를 거점으로 상담, 교육, 멘토링, 네트워크를 한곳에서 지원합니다.</p>
<img class="photo" src="{PH['seminar']}" style="height:62mm;margin-top:6mm">
<h2 style="margin-top:7mm">2026년, 이렇게 함께했습니다 <span class="per">(11월 말 기준)</span></h2>
<div class="g3" style="margin-top:3mm">
<div class="card"><div class="num">13,598<small>명</small></div><div class="lbl">성장지원센터 이용 · 연간 목표의 120.8%</div></div>
<div class="card"><div class="num">120<small>회</small></div><div class="lbl">기초경영 멘토링 · 47개 기업</div></div>
<div class="card"><div class="num">62<small>곳</small></div><div class="lbl">위기기업 회복 지원 (SOS 인증지킴이)</div></div></div>
<h2 style="margin-top:7mm">성장에 필요한 여섯 가지</h2>
<div class="g3" style="margin-top:2mm">{''.join(f'<div><h3><span class="dot"></span>{a}</h3><p>{b}</p></div>' for a, b in [('상시 상담', '인증·지정과 SVI 측정 상담'), ('역량강화 교육', '경영·회계·사업보고서 실무'), ('전문 멘토링', '분야별 전문·선배 기업가 멘토'), ('네트워크', '우리동네 사회적기업가 만나는 날'), ('자원 연계', '공공·민간 CSR·CSV, 금융'), ('SVI·ESG', '측정 결과를 ESG·보고서로')])}</div>
</div>{strip(['value', 'esgteam', 'partner'], 42)}{foot(n)}</section>'''


def p_edu(n):
    return f'''<section class="pg"><div class="pad">
<p class="kick">교육지원 · 사회적가치(SVI×ESG)</p><h1>교육으로 끝나지 않고,<br>다음 단계까지 함께 갑니다</h1>
<p class="lead">지원사업을 직접 운영하는 기관이라 교육이 멘토링·선발·후속지원으로 이어집니다. 지자체·공공기관·기업의 맞춤형 위탁교육도 같은 체계로 설계합니다.</p>
<div class="g4" style="margin-top:6mm">
<div class="card"><div class="num">9,794<small>명</small></div><div class="lbl">교육 참여</div><div class="per">기록된 해 보고서 합계</div></div>
<div class="card"><div class="num">8<small>대상</small></div><div class="lbl">창업 희망자부터 학생까지</div></div>
<div class="card"><div class="num">30<small>개</small></div><div class="lbl">능력단위 (SE-NCS)</div></div>
<div class="card"><div class="num">6<small>가지</small></div><div class="lbl">진단·집합·연수·탐방·멘토링·경진</div></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:7mm">
<div><h2>세 가지 운영 방식</h2>
<div class="step"><b>1</b><p style="padding-top:.6mm"><strong>사업연계 패키지</strong> — 창업지원사업·성장패키지 참여기업에 교육·멘토링·탐방·경진을 1년 단위로</p></div>
<div class="step"><b>2</b><p style="padding-top:.6mm"><strong>맞춤형 위탁과정</strong> — 지자체·공공기관·기업·대학의 목적에 맞춰 대상·목표·성과지표부터 설계</p></div>
<div class="step"><b>3</b><p style="padding-top:.6mm"><strong>표준과정</strong> — 2일 만에 사업계획서를 완성하는 ‘사업계획서 캠프’ 등 공개 과정</p></div></div>
<img class="photo" src="{PH['lecture']}" style="height:60mm"></div>
<div class="card g" style="margin-top:7mm"><h2 style="margin-bottom:1.5mm">사회적가치를 숫자로 설명하는 힘 — SVI×ESG</h2>
<p>사회적가치지표(SVI) 측정 지원, ESG 교육·진단, 경영공시와 지속가능경영보고서 작성을 돕습니다. 서로같이 평생교육원에서 ESG경영평가사 민간자격(제2023-004566호) 과정을 운영합니다.</p></div>
</div>{foot(n)}</section>'''


def p_numbers(n, cases=True):
    nums = ''.join(f'<div><div class="num">{a}<small>{b}</small></div><div class="lbl">{c}</div><div class="per">{d}</div></div>' for a, b, c, d in NUMS)
    cs = ''
    if cases:
        cs = '<h2 style="margin-top:9mm;color:#fff">변화의 이야기</h2><div class="g3" style="margin-top:2mm">' + ''.join(
            f'<div class="card" style="background:rgba(255,255,255,.08)"><h3 style="color:#fff">{a}</h3><p style="color:{ORANGE};font-size:8pt;font-weight:700">{b} · {c}</p>'
            f'<p style="color:#c9d3df;margin-top:2mm;font-size:9.5pt">지원 전: {d}</p><p style="color:#fff;margin-top:1.5mm;font-size:9.5pt;font-weight:600">지원 후: {e}</p></div>' for a, b, c, d, e in CASES) + '</div>'
    return f'''<section class="pg navy"><div class="pad">
<p class="kick">임팩트</p><h1>사람들이 한 일이<br>세상의 변화가 되기까지</h1>
<p class="lead">사람과세상은 사업마다 무엇을 얼마나 했는지(결과)와, 그 결과 기업과 지역이 어떻게 달라졌는지(성과)를 구분해 기록합니다.</p>
<div class="g3" style="margin-top:8mm;row-gap:7mm">{nums}</div>{cs}
<p class="per" style="position:absolute;left:18mm;right:18mm;bottom:17mm;color:#9fb0c3">{NOTE} · 사례는 한국사회적기업진흥원 NEXT SE 2026 우수 창업팀 소개 등 공개 자료 기준</p>
</div>{foot(n)}</section>'''


def p_awards(n):
    aw = ''.join(f'<div class="card"><p class="kick">{y}</p><h3 style="margin-top:1mm">{t}</h3><p class="mute">{s}</p></div>' for y, t, s in AWARDS)
    hs = ''.join(f'<tr><th style="width:18mm;color:{ORANGE}">{y}</th><td>{t}</td></tr>' for y, t in HIST)
    return f'''<section class="pg"><div class="pad">
<p class="kick">수상·인증 · 연혁</p><h1>현장에서 쌓아 온 신뢰</h1>
<div class="g3">{aw}</div>
<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:8mm;margin-top:9mm">
<div><h2>2014년부터 걸어온 길</h2><table class="tbl">{hs}</table></div>
<div><img class="photo" src="{PH['award']}" style="height:70mm"><div class="card o" style="margin-top:5mm"><h3>인증·지정</h3><p>사회적기업 인증 제2025-035호<br>지정기부금단체 (2015)<br>사회적협동조합 인가 제46호 (2014)</p></div></div></div>
</div>{foot(n)}</section>'''


def p_people(n):
    org = [('창업육성본부', '창업지원팀 · 경기권역 사회적기업 창업지원사업 · 사회적경제 성장패키지 · 창업 아카데미·인큐베이팅', '031-894-5121~2'),
           ('성장지원본부', '사회가치팀 · 성장지원팀 · 경기권역 사회적기업 경영지원 · 성장지원센터(소셜캠퍼스 온) 경기 남·북부 운영', '031-894-5120'),
           ('SVI×ESG 센터', 'ESG 교육·측정·평가 · 지속가능경영보고서 · 사회가치 측정·연구', ''), ('경영지원팀', '회계 · 인사 · 총무 · 경영공시', '')]
    return f'''<section class="pg"><div class="pad">
<p class="kick">조직 · 사람들</p><h1>사회연대경제 현장의<br>전문가 공동체</h1>
<div class="g4" style="margin-top:4mm">
<div class="card o"><div class="num">16<small>명</small></div><div class="lbl">전문인력</div></div>
<div class="card"><div class="num">5<small>명</small></div><div class="lbl">석·박사 (31%)</div></div>
<div class="card"><div class="num">7<small>명</small></div><div class="lbl">경력 10년 이상 (44%)</div></div>
<div class="card g"><div class="num">76<small>명</small></div><div class="lbl">전문멘토 (임팩트 투입)</div></div></div>
<h2 style="margin-top:9mm">조직</h2>
<div style="background:{NAVY};color:#fff;border-radius:3.5mm;padding:4mm 5mm;margin-top:2mm;display:flex;justify-content:space-between"><b>총회 · 이사회 · 이사장</b><span style="font-size:8.5pt;color:#c9d3df">근로자대표 사내이사가 직원들의 목소리를 이사회에 전합니다</span></div>
<div class="g2" style="margin-top:4mm">{''.join(f'<div class="card"><h3>{a}</h3><p>{b}</p>' + (f'<p class="mute" style="margin-top:1mm">☎ {c}</p>' if c else '') + '</div>' for a, b, c in org)}</div>
<h2 style="margin-top:9mm">일하는 방식에서도 사회적 가치를</h2>
<div class="g3" style="margin-top:2mm">
<div><h3><span class="dot"></span>함께 정하는 조직</h3><p>총회·이사회·직원 운영위원회로 이어지는 의사결정 구조</p></div>
<div><h3><span class="dot" style="background:{GREEN}"></span>직원이 행복한 협동조합</h3><p>복리후생을 직원 운영위원회가 직접 정합니다</p></div>
<div><h3><span class="dot" style="background:{NAVY}"></span>지역주민과 함께</h3><p>행복주택 입주민·지역주민을 위한 ESG 특강, 옥상 텃밭</p></div></div>
</div>{foot(n)}</section>'''


def p_contact(n, back=True):
    sites = ''.join(f'<div style="margin-bottom:4mm"><h3 style="color:#fff">{a}</h3><p>{b}</p><p style="color:{ORANGE};font-weight:700">{c}</p></div>' for a, b, c in SITES)
    return f'''<section class="pg navy"><div class="pad">
<div style="position:absolute;right:-25mm;bottom:-10mm;opacity:.14">{arches(520, 1, '#FFFFFF', '#FFFFFF')}</div>
<p class="kick">함께하기</p><h1>지역과 기관, 기업이 함께할 때<br>변화는 더 멀리 갑니다</h1>
<p class="lead">기업의 CSR·ESG 활동이 일회성 행사로 끝나지 않고 지역에 실제 변화로 남도록, 기획부터 성과 측정까지 함께합니다.</p>
<div class="g3" style="margin-top:6mm">{''.join(f'<div class="card" style="background:rgba(255,255,255,.08)"><h3 style="color:#fff">{t}</h3></div>' for t in PARTNER)}</div>
<p style="margin-top:4mm">제휴 문의 → 협력안 제안 → 협약·운영 → 성과 공유 · 홈페이지 사업제휴에서 신청하시면 1주일 안에 연락드립니다.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:10mm"><div>{sites}</div>
<div><h3 style="color:#fff">문의</h3><p style="font-size:20pt;font-weight:800;color:#fff;margin:1mm 0">031-894-5120</p><p>pns@pns.or.kr · www.pns.or.kr</p>
<p style="margin-top:3mm">지정기부금단체 — 후원금은 세액공제를 받을 수 있습니다.</p>
<img src="{LOGO_W}" style="height:14mm;margin-top:12mm"></div></div>
</div></section>'''


def p_brochure_mid(n):
    """브로슈어 7쪽: 성과 + 사례 1 + 수상"""
    nums = ''.join(f'<div><div class="num">{a}<small>{b}</small></div><div class="lbl">{c}</div><div class="per">{d}</div></div>' for a, b, c, d in NUMS)
    a, b, c, d, e = CASES[0]
    aw = ''.join(f'<p><b style="color:{ORANGE}">{y}</b> {t}</p>' for y, t, s in AWARDS[:5])
    return f'''<section class="pg navy"><div class="pad">
<p class="kick">임팩트 · 수상</p><h1>사람들이 한 일이<br>세상의 변화가 되기까지</h1>
<div class="g3" style="margin-top:6mm;row-gap:7mm">{nums}</div>
<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:7mm;margin-top:10mm">
<div class="card" style="background:rgba(255,255,255,.08)"><p class="kick">변화의 이야기</p><h2 style="color:#fff;margin-top:1mm">{a}</h2><p style="color:#c9d3df">{b} · {c}</p>
<p style="color:#c9d3df;margin-top:3mm">지원 전 — {d}</p><p style="color:#fff;font-weight:700;margin-top:1.5mm">지원 후 — {e}</p></div>
<div><h2 style="color:#fff">주요 수상</h2>{aw}</div></div>
<p class="per" style="position:absolute;left:18mm;right:18mm;bottom:17mm;color:#9fb0c3">{NOTE}</p>
</div>{foot(n)}</section>'''


def html(pages, size='A4'):
    return f'<!doctype html><meta charset="utf-8"><style>@page{{size:{size};margin:0}}{CSS}</style>' + ''.join(pages)


# ───────────── 리플릿(A3 가로, 4단 병풍 접지) ─────────────
LCSS = '''.lf{width:420mm;height:297mm;display:grid;grid-template-columns:repeat(4,105mm);page-break-after:always;position:relative}
.pn{position:relative;padding:18mm 11mm 14mm;overflow:hidden}.pn h1{font-size:22pt;margin-bottom:6mm}.pn h2{font-size:13.5pt}.pn h3{font-size:12pt}.pn .lead{font-size:11pt;line-height:1.7}.pn p{font-size:10.3pt;line-height:1.65}
.pn .num{font-size:25pt}.pn .num small{font-size:11pt}.pn .lbl{font-size:9.5pt}.pn .per{font-size:8pt}.pn .step{margin-bottom:4.2mm}.pn .tbl{font-size:9.5pt}.pn .tbl th,.pn .tbl td{padding:2.8mm 0}.fold{position:absolute;top:0;width:0;height:4mm;border-left:.2mm solid #bbb}.fold.b{top:auto;bottom:0}'''


def leaflet():
    folds = ''.join(f'<i class="fold" style="left:{x}mm"></i><i class="fold b" style="left:{x}mm"></i>' for x in (105, 210, 315))
    a1 = f'''<div class="pn navy"><img src="{LOGO_W}" style="height:10mm"><div style="position:absolute;right:-18mm;top:40mm;opacity:.15">{arches(300, 1, '#fff', '#fff')}</div>
<p class="kick" style="margin-top:30mm">사회연대경제 통합지원기관</p><h1 style="font-size:24pt;color:#fff">더 멋진 세상을 위해,<br>사회연대경제 곁에서<br>함께 걷습니다</h1>
<img src="{PH['hero']}" style="position:absolute;left:0;bottom:0;width:105mm;height:125mm;object-fit:cover"></div>'''
    a2 = f'''<div class="pn"><p class="kick">사람과세상은</p><h1>한 번 더 듣고,<br>한 번 더 고민합니다</h1><p class="lead">{ABOUT}</p>
<table class="tbl" style="margin-top:5mm;font-size:8pt">{''.join(f'<tr><th style="width:17mm">{a}</th><td>{b}</td></tr>' for a, b in FACTS[:4])}</table>
<div class="card o" style="margin-top:6mm;padding:5mm"><h3>미션</h3><p>사회연대경제의 활성화와 지속가능성을 지원하는 전문가 조직</p></div>
<img class="photo" src="{PH['team']}" style="height:52mm;margin-top:6mm"></div>'''
    a3 = f'''<div class="pn"><p class="kick">하는 일</p><h1>성장 단계마다<br>필요한 지원을 한곳에서</h1>
{''.join(f'<div class="step" style="margin-bottom:2.2mm"><b>{i+1}</b><p style="padding-top:.2mm"><strong style="color:{NAVY}">{t}</strong><br>{s}</p></div>' for i, (t, s) in enumerate(STEPS8))}<img class="photo" src="{PH['lecture']}" style="position:absolute;left:11mm;right:11mm;width:83mm;bottom:14mm;height:62mm"></div>'''
    a4 = f'''<div class="pn" style="background:#f4f6f8"><p class="kick">임팩트</p><h1>숫자로 보는<br>사람과세상</h1>
<div class="g2" style="row-gap:11mm;margin-top:8mm">{''.join(f'<div><div class="num">{a}<small>{b}</small></div><div class="lbl">{c}</div><div class="per">{d}</div></div>' for a, b, c, d in NUMS)}</div>
<p class="per" style="margin-top:6mm">{NOTE}</p><img class="photo" src="{PH['award']}" style="position:absolute;left:11mm;right:11mm;width:83mm;bottom:14mm;height:62mm"></div>'''
    b1 = f'''<div class="pn navy"><p class="kick">함께하기</p><h2 style="color:#fff;font-size:15pt;margin-top:2mm">문의 031-894-5120</h2><p>pns@pns.or.kr · www.pns.or.kr</p>
{''.join(f'<div style="margin-top:8mm"><h3 style="color:#fff">{a}</h3><p>{b}</p><p style="color:{ORANGE};font-weight:700">{c}</p></div>' for a, b, c in SITES)}
<p style="margin-top:6mm">지정기부금단체 — 후원금은 세액공제를 받을 수 있습니다.</p>
<div style="position:absolute;right:-14mm;bottom:22mm;opacity:.15">{arches(280, 1, '#fff', '#fff')}</div><img src="{LOGO_W}" style="height:12mm;position:absolute;left:11mm;bottom:14mm"></div>'''
    b2 = f'''<div class="pn"><p class="kick">창업지원 · AIM×Startup</p><h1>아이디어가<br>사회적기업이 되기까지</h1>
<p class="lead">예비 사회적기업가가 창업에 필요한 자금, 멘토링, 교육을 한 번에 받도록 돕습니다.</p>
<img class="photo" src="{PH['startteam']}" style="height:62mm;margin:5mm 0">
<p><span class="dot"></span>사회적기업 창업지원사업 (고용노동부·한국사회적기업진흥원)</p><p><span class="dot" style="background:{GREEN}"></span>사회적경제 성장패키지 (경기도사회적경제원)</p><p><span class="dot" style="background:{NAVY}"></span>남양주·포천 등 지역 창업지원</p>
<div class="g2" style="margin-top:5mm"><div><div class="num">361<small>팀</small></div><div class="per">창업 인큐베이팅 2016~2025</div></div><div><div class="num">8천만<small>원</small></div><div class="per">창업팀당 최대 창업자금</div></div></div><img class="photo" src="{PH['mentor']}" style="position:absolute;left:11mm;right:11mm;width:83mm;bottom:14mm;height:48mm"></div>'''
    b3 = f'''<div class="pn"><p class="kick">성장지원 · 소셜캠퍼스 온 경기</p><h1>창업 다음 단계,<br>흔들리지 않고 자라도록</h1>
<p class="lead">경기 남부(성남)·북부(양주) 사회적기업 성장지원센터를 거점으로 상담·교육·멘토링·네트워크를 지원합니다.</p>
<img class="photo" src="{PH['seminar']}" style="height:62mm;margin:5mm 0">
<p>상시 상담 · 역량강화 교육 · 전문 멘토링 · 네트워크 · 자원 연계 · SVI·ESG</p>
<div class="g2" style="margin-top:5mm"><div><div class="num">13,598<small>명</small></div><div class="per">센터 이용 (2026.11 기준)</div></div><div><div class="num">62<small>곳</small></div><div class="per">위기기업 회복 지원 (2026)</div></div></div><img class="photo" src="{PH['value']}" style="position:absolute;left:11mm;right:11mm;width:83mm;bottom:14mm;height:48mm"></div>'''
    b4 = f'''<div class="pn" style="background:#fef4dc"><p class="kick">교육 · 사회적가치 · 제휴</p><h1>교육으로 끝나지 않고<br>다음 단계까지</h1>
<p class="lead">사업연계 패키지, 맞춤형 위탁과정, 사업계획서 캠프 같은 표준과정을 운영하고, SVI 측정·ESG 교육·지속가능경영보고서 작성을 돕습니다.</p>
<div class="g2" style="margin-top:4mm"><div><div class="num">9,794<small>명</small></div><div class="per">교육 참여 (보고서 합계)</div></div><div><div class="num">8<small>대상</small></div><div class="per">창업 희망자부터 학생까지</div></div></div>
<h2 style="margin-top:7mm">기업·기관과 함께</h2><p>{' · '.join(PARTNER)}</p><p style="margin-top:2mm">홈페이지 사업제휴에서 신청하시면 1주일 안에 연락드립니다.</p>
<h2 style="margin-top:6mm">주요 수상</h2><p>2020 대통령 표창 · 2021 국무총리 표창 · 2021 권역별 통합지원기관 최우수</p><img class="photo" src="{PH['esgteam']}" style="position:absolute;left:11mm;right:11mm;width:83mm;bottom:14mm;height:48mm"></div>'''
    return f'<!doctype html><meta charset="utf-8"><style>@page{{size:420mm 297mm;margin:0}}{CSS}{LCSS}</style><div class="lf">{a1}{a2}{a3}{a4}{folds}</div><div class="lf">{b1}{b2}{b3}{b4}{folds}</div>'


def render(name, h, w='210mm', ht='297mm'):
    hp = f'{WORK}/{name}.html'; open(hp, 'w').write(h)
    js = f'''const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://{hp}');await p.waitForTimeout(800);await p.pdf({{path:'{WORK}/{name}.pdf',width:'{w}',height:'{ht}',printBackground:true,preferCSSPageSize:true}});await b.close()}})();'''
    jp = f'{WORK}/{name}.js'; open(jp, 'w').write(js)
    subprocess.run(['node', jp], check=True, cwd='/tmp/claude-0/-home-claude/fab08dff-0490-5cb6-b44c-0cb6a00f61cd/scratchpad')
    return f'{WORK}/{name}.pdf'


def impose_booklet(src, dst):
    """A4 8쪽 → A3 가로 4면(반 접어 가운데 스테이플). 양면 인쇄: 짧은 쪽으로 넘기기"""
    from pypdf import PdfReader, PdfWriter, Transformation, PageObject
    r = PdfReader(src); n = len(r.pages); assert n % 4 == 0
    W, H = 595.28, 841.89
    order = []
    lo, hi = 0, n - 1
    while lo < hi:
        order.append((hi, lo)); order.append((lo + 1, hi - 1)); lo += 2; hi -= 2
    w = PdfWriter()
    for L, Rr in order:
        pg = PageObject.create_blank_page(width=W * 2, height=H)
        pg.merge_transformed_page(r.pages[L], Transformation())
        pg.merge_transformed_page(r.pages[Rr], Transformation().translate(W, 0))
        w.add_page(pg)
    w.write(dst)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    prof = [p_cover('기관 소개서'), p_greet(2), p_ring(3), p_startup(4), p_growth(5), p_edu(6), p_numbers(7), p_awards(8), p_people(9), p_contact(0)]
    a = render('profile', html(prof))
    bro = [p_cover('브로슈어'), p_greet(2), p_ring(3), p_startup(4), p_growth(5), p_edu(6), p_brochure_mid(7), p_contact(0)]
    b = render('brochure', html(bro))
    l = render('leaflet', leaflet(), '420mm', '297mm')
    import shutil
    shutil.copy(a, f'{OUT}/pns-profile-2026.pdf')
    shutil.copy(b, f'{OUT}/pns-brochure-2026.pdf')
    impose_booklet(b, f'{OUT}/pns-brochure-2026-print-a3.pdf')
    shutil.copy(l, f'{OUT}/pns-leaflet-2026-a3.pdf')
    for f in sorted(os.listdir(OUT)):
        if f.startswith('pns-'): print(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB')
