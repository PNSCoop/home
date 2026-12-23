"""사람과세상 문서 템플릿 지침서(PDF)"""
import os, base64, io, subprocess, sys
from PIL import Image
sys.path.insert(0, '/home/claude/home/tools/docs/profile')
import build as B  # CSS·글꼴·로고 재사용

PREV = '/home/claude/work/tpl/prev/'
QA = '/tmp/qa3/'
OUT = '/home/claude/work/tpl/out/00_템플릿_지침서.pdf'


def thumb(path, w=420):
    im = Image.open(path).convert('RGB'); im.thumbnail((w, w * 2))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=80)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


HW = [('00_기본양식_세로', '기본 양식 (세로·가로)', '어떤 문서든 시작점. 제목·대제목·□○- 기호·표·요약 상자와 스타일(F6) 「PNS …」가 들어 있습니다.', '새 문서는 이 파일을 복사해 시작합니다. 가로 표가 많으면 「가로」 파일.'),
      ('01_공문(발신)', '공문 (발신)', '기관 밖으로 보내는 공문. 수신·경유·제목·본문·붙임·발신명의·결재·주소 순서.', '그룹웨어 전자결재로 보낼 때는 그룹웨어 양식을 쓰고, 한글로 따로 만들 때 이 양식을 씁니다. 본문 끝 「끝.」.'),
      ('02_품의서', '품의서', '예산을 쓰거나 일을 시작하기 전 결재. 결재란, 품의명, 아래 내용, 예산 산출표.', '예산 세목 이름은 사업 지침(회계처리기준)과 똑같이 씁니다.'),
      ('03_계획안(사업·행사·교육)', '계획안', '사업·행사·교육 계획. 목적→개요→프로그램→일정→예산→홍보→기대효과.', '맨 위 「한눈에」 상자에 2줄 요약을 먼저 씁니다.'),
      ('04_결과보고서', '결과보고서', '행사·교육·사업 결과. 개요→내용→성과(목표·실적·달성률)→의견→예산 집행→사진→개선점.', '숫자는 방명록·만족도 원자료로 확인한 값만, 원자료는 붙임으로.'),
      ('05_안내문(참여자용)', '안내문', '참여자에게 보내는 안내. 일시·장소·대상·신청 상자, 프로그램, 안내 사항, 오시는 길.', '홈페이지 공지와 단체 대화방 안내문으로 그대로 씁니다.'),
      ('06_보도자료', '보도자료', '언론·홈페이지 소식용. 보도 일시·담당 표, 제목·부제, 육하원칙 첫 문단, 인용, 기관 소개, 사진 설명.', '인용은 실제로 한 말을 확인받아 씁니다. 숫자는 결과보고서와 같아야 합니다.'),
      ('07_회의록', '회의록', '내·외부 회의. 회의 정보 표, 안건, 논의, 결정 사항, 후속 조치(할 일·담당·기한).', '결정과 할 일을 따로 적어야 다음 회의에서 확인하기 쉽습니다.'),
      ('08_주간업무보고(가로)', '주간업무보고 (가로)', '본부 주간 보고. 사업별 지난주·이번 주·이슈, 2주 일정, 숫자로 보는 이번 주.', '사업 이름 줄은 본부 사업에 맞게 한 번 고쳐 두고 매주 복사해 씁니다.'),
      ('09_추진일정·시간표(가로)', '추진일정·시간표 (가로)', '연간 추진 일정(월별 막대)과 평가·심사 시간표.', '칸 색칠: 표 칸 선택 › 셀 테두리/배경 › 배경 색.'),
      ('10_방명록·출석부(가로)', '방명록·출석부 (가로)', '교육·행사 참석 확인과 이수 시간 산정.', '맨 아래 개인정보 안내 문구는 지우지 않습니다.'),
      ('11_위촉장·수료증', '위촉장·수료증', '전문멘토·심사위원 위촉, 교육 수료. 쪽 테두리·심볼·발신명의.', '수료증으로 쓸 때 제목과 본문만 바꿉니다. 직인은 결재 후.')]
PP = [('p2-01', '발표 (가로 16:9)', '사업 발표·보고회·제안 PT. 레이아웃 6종(표지·간지·제목만·제목과 내용·사진 4장·마무리)과 예시 16장.', '홈 › 새 슬라이드에서 「PNS …」 레이아웃을 고릅니다. 예시 슬라이드는 복사해서 고쳐 씁니다.'),
      ('p1-1', '문서형 (세로 A4)', '보고서 표지·요약본·사업 소개 한 장·제안서 요약. 표지·간지·본문·한눈에 보기.', '긴 보고서는 한글로, 보여 주는 요약본은 이 양식으로.'),
      ('p3-1', 'A3 포스터·배너', '행사 포스터(어두운 바탕)와 교육장 일정 배너(밝은 바탕).', 'A3 용지에 크기 조정 없이 인쇄. QR은 신청 링크 QR 그림으로 바꿉니다.'),
      ('p4-1', 'A4 안내판·명패', '방향 화살표 안내(오른쪽·왼쪽), 테이블 명패(반 접기), 강의장 안내(와이파이·일정·문의).', '명패는 점선을 따라 접습니다. 위쪽 이름은 일부러 거꾸로입니다.'),
      ('p5-1', '명찰 (A4 8칸)', '90×55mm 명찰 8칸. 명찰 케이스(일반 규격)에 맞습니다.', '칸마다 이름을 바꾸고 테두리 선을 따라 자릅니다.')]


def page(inner, n):
    return f'<section class="pg"><div class="pad">{inner}</div>{B.foot(n)}</section>'


def build():
    css = B.CSS + '''.tp{display:grid;grid-template-columns:44mm 1fr;gap:6mm;padding:3.5mm 0;border-bottom:.3mm solid #e3e7ec;align-items:start}
.tp img{width:44mm;height:50mm;object-fit:cover;object-position:top;border:.3mm solid #dde1e6;border-radius:2mm;background:#fff}.tp h3{margin-bottom:1mm}.tp p{font-size:9.5pt}.tp .tip{color:#2f6fd6;font-size:9pt;margin-top:1mm}
.rule td,.rule th{font-size:9.3pt}.sw{display:inline-block;width:9mm;height:9mm;border-radius:2mm;vertical-align:middle;margin-right:2mm;border:.3mm solid #ddd}
code{font-family:P;background:#f4f6f8;border-radius:1mm;padding:0 1.2mm;font-size:9pt;color:#1F3A5C}'''
    P = []
    P.append(f'''<section class="pg navy"><div class="pad"><img src="{B.LOGO_W}" style="height:13mm">
<div style="position:absolute;right:-30mm;bottom:-10mm;opacity:.15">{B.arches(560, 1, '#fff', '#fff')}</div>
<p class="kick" style="margin-top:60mm;font-size:12pt">2027 문서 템플릿 세트</p><h1 style="font-size:36pt">사람과세상<br>문서 템플릿 지침서</h1>
<p class="lead" style="max-width:150mm">공문·품의서·계획안·결과보고서부터 발표 자료, 교육 인쇄물, 기관 소개 자료까지. 같은 색과 로고, 같은 순서로 쓰면 누가 만들어도 사람과세상 문서처럼 보입니다.</p>
<p style="position:absolute;left:18mm;bottom:20mm;color:#9fb0c3;font-size:9pt">2026. 12. · 사회적협동조합 사람과세상</p></div></section>''')
    P.append(page(f'''<p class="kick">들어 있는 것</p><h1>폴더 구성과 쓰는 순서</h1>
<table class="tbl rule"><tr><th>00 지침서</th><td>이 문서. 처음 한 번 읽고, 헷갈릴 때 다시 봅니다.</td></tr>
<tr><th>01 한글(HWPX)</th><td>기본 양식(세로·가로) · 공문 · 품의서 · 계획안 · 결과보고서 · 안내문 · 보도자료 · 회의록 · 주간업무보고 · 추진일정·시간표 · 방명록 · 위촉장·수료증 (13종)</td></tr>
<tr><th>02 파워포인트</th><td>발표(가로 16:9) · 문서형(세로 A4)</td></tr>
<tr><th>03 교육·행사 인쇄물</th><td>A3 포스터·배너 · A4 안내판·명패 · 명찰(A4 8칸)</td></tr>
<tr><th>04 기관 홍보물</th><td>기관 소개서(A4) · 브로슈어(A4 8쪽, 인쇄용 A3) · 리플릿(A3 4단) — PDF. 홈페이지 기관소개 › 소개 자료에서도 받을 수 있습니다.</td></tr></table>
<h2 style="margin-top:9mm">쓰는 순서</h2>
{''.join(f'<div class="step"><b>{i+1}</b><p style="padding-top:1.2mm">{t}</p></div>' for i, t in enumerate([
        '템플릿 파일을 <b>복사</b>해서 내 작업 폴더에 붙여 넣습니다. 원본 템플릿 폴더의 파일은 고치지 않습니다.',
        '파일 이름을 규칙대로 바꿉니다: <code>YYMMDD_문서종류_제목_작성자</code> (예: 270115_계획안_창업팀 킥오프 워크숍_김OO)',
        '<span style="color:#2f6fd6">파란 글씨</span>는 작성 방법입니다. 읽고 내용을 채운 뒤 지웁니다.',
        '○○○, YYYY. MM. DD. 같은 자리 표시를 모두 바꿨는지 <b>찾기(Ctrl+F)로 「○○」「YYYY」</b>를 찾아 확인합니다.',
        '숫자·날짜·이름은 원자료와 한 번 더 맞춰 보고, 결재·발송합니다.'])) }
<div class="card o" style="margin-top:7mm"><h3>왜 템플릿을 같이 쓰나요</h3><p>외부 기관과 참여기업이 받는 문서가 늘 같은 모양이면, 우리 기관을 기억하고 믿기 쉬워집니다. 그리고 매번 모양을 고민하지 않아도 되어 내용에 시간을 더 쓸 수 있습니다.</p></div>''', 2))
    P.append(page(f'''<p class="kick">브랜드 기본</p><h1>로고 · 색 · 글꼴</h1>
<div class="g2"><div><h2>로고</h2><img src="{B.LOGO}" style="height:15mm;margin:2mm 0 3mm"><ul class="l">
<li>밝은 바탕에는 기본 로고, 어두운 바탕(네이비·사진 위)에는 흰 글자 로고를 씁니다.</li><li>로고 둘레에 심볼 높이의 1/2 이상 빈 공간을 둡니다.</li>
<li>가로 25mm(화면 100px)보다 작게 쓰지 않습니다.</li><li>늘리거나 눌러 비율을 바꾸지 않고, 색을 바꾸거나 그림자·테두리를 넣지 않습니다.</li>
<li>영문 자료에는 영문 로고(PNS)를 씁니다. 원본: 홈페이지 기관소개 › CI.</li></ul></div>
<div><h2>색</h2>{''.join(f'<p style="margin-bottom:2.5mm"><span class="sw" style="background:{c}"></span><b>{n}</b> {c} · {u}</p>' for n, c, u in [('PNS 네이비', '#1F3A5C', '제목, 표 머리, 어두운 바탕'), ('PNS 오렌지', '#F8B62B', '강조(한 쪽에 한두 군데), 번호'), ('PNS 그린', '#90C31F', '보조 강조, 완료·성과'), ('PNS 그레이', '#595757', '보조 글자'), ('연한 오렌지', '#FEF4DC', '요약·강조 상자 바탕'), ('연한 남색', '#E9EEF4', '표 머리 줄 바탕')])}
<p class="mute">파워포인트는 테마 색에 들어 있어 색 고르기 맨 위 줄에서 고릅니다.</p></div></div>
<h2 style="margin-top:7mm">글꼴</h2><table class="tbl rule"><tr><th>한글·파워포인트</th><td><b>맑은 고딕</b> — 모든 업무용 PC에 있어 받는 쪽에서도 모양이 깨지지 않습니다.</td></tr>
<tr><th>크기(한글)</th><td>문서 제목 20pt · 대제목 14pt · 중제목 12pt · 본문 11pt · 표 10pt · 주석 9.5pt · 줄 간격 160%</td></tr>
<tr><th>크기(발표)</th><td>슬라이드 제목 28pt · 본문 16pt 이상 · 큰 숫자 54pt · 캡션 12pt (14pt보다 작은 본문은 뒤에서 안 보입니다)</td></tr>
<tr><th>홍보물</th><td>Pretendard (기관 소개서·리플릿·브로슈어에 사용). 없으면 맑은 고딕.</td></tr></table>''', 3))
    P.append(page(f'''<p class="kick">작성 규칙</p><h1>모두가 같은 방식으로</h1>
<table class="tbl rule">
<tr><th>개조식 기호</th><td><b>1.</b> 대제목 → <b>가.</b> 중제목 → <b>□</b> 항목 → <b>○</b> 세부 → <b>-</b> 하위 → <b>※</b> 주석. 한글 스타일(F6)의 「PNS …」를 고르면 들여쓰기가 맞춰집니다.</td></tr>
<tr><th>날짜·시간</th><td><code>2027. 1. 15.(금) 14:00~16:00</code> · 기간은 <code>1. 15. ~ 2. 28.</code> · 연도가 바뀌면 연도를 씁니다.</td></tr>
<tr><th>금액·숫자</th><td>천 단위 쉼표, 단위는 원: <code>1,250,000원</code>. 표의 금액은 오른쪽 맞춤. 퍼센트는 정수 또는 소수 첫째 자리.</td></tr>
<tr><th>숫자의 근거</th><td>결과보고서·보도자료·발표 자료의 숫자는 방명록, 만족도 원자료, 사업 시스템 등 원자료로 확인한 값만 씁니다. 추정치는 「약」을 붙이고 기준일을 적습니다.</td></tr>
<tr><th>문서번호</th><td>공문 <code>PNS-공문-YYYYMMDD-0000</code>, 품의 <code>PNS-품의-YYYYMMDD-0000</code> (그룹웨어 번호를 그대로 씁니다).</td></tr>
<tr><th>기관 이름</th><td>처음 한 번 「사회적협동조합 사람과세상」, 이후 「사람과세상」. 공문 제목 앞에는 <code>[(사협)사람과세상]</code>.</td></tr>
<tr><th>용어</th><td>「사회연대경제」를 씁니다(사업명·기관명 같은 고유명사는 원래 이름대로).</td></tr>
<tr><th>개인정보</th><td>방명록·신청서의 개인정보는 사업 목적에만 쓰고 보관 기한 후 파기합니다. 얼굴이 크게 나온 사진은 공개 전에 동의를 확인합니다. 주민번호·계좌번호는 공유 폴더에 두지 않습니다.</td></tr>
<tr><th>파일 이름</th><td><code>YYMMDD_문서종류_제목_작성자</code> · 고친 판은 <code>_v2</code> · 최종본은 <code>_최종</code> (「최종_진짜최종」 금지)</td></tr>
<tr><th>보관 위치</th><td>본부 폴더 › 사업 › 단계 폴더(예: 06. 의무교육). 템플릿 원본은 공용폴더 › 문서 템플릿에만 둡니다.</td></tr></table>''', 4))
    for k in range(3):
        rows = ''.join(f'<div class="tp"><img src="{thumb(PREV + f + ".png")}"><div><h3>{t}</h3><p>{w}</p><p class="tip">{h}</p></div></div>' for f, t, w, h in HW[k * 4:k * 4 + 4])
        P.append(page(f'<p class="kick">한글(HWPX) 템플릿 {k+1}/3</p><h1 style="font-size:22pt">언제, 어떻게 쓰나요</h1>{rows}', 5 + k))
    rows = ''.join(f'<div class="tp"><img src="{thumb(QA + f + ".jpg")}" style="height:auto;max-height:52mm;object-fit:contain"><div><h3>{t}</h3><p>{w}</p><p class="tip">{h}</p></div></div>' for f, t, w, h in PP)
    P.append(page(f'<p class="kick">파워포인트 · 교육·행사 인쇄물</p><h1 style="font-size:22pt">언제, 어떻게 쓰나요</h1>{rows}', 8))
    P.append(page(f'''<p class="kick">사용 팁</p><h1>한글 · 파워포인트 · 인쇄</h1>
<div class="g2"><div><h2>한글</h2><ul class="l">
<li><b>스타일(F6)</b>: 「PNS 1. 대제목」「PNS □ 항목」 등을 고르면 글꼴·크기·들여쓰기가 한 번에 맞습니다.</li>
<li><b>표 늘리기</b>: 마지막 줄에서 Ctrl+Enter(줄 추가). 머리 줄은 「제목 줄 반복」이 켜져 있어 다음 쪽에도 나옵니다.</li>
<li><b>사진 넣기</b>: 표 칸 안을 누르고 그림 넣기 › 「글자처럼 취급」.</li>
<li><b>PDF로 보내기</b>: 파일 › PDF로 저장. 외부 기관에는 HWPX 대신 PDF로 보내는 것을 기본으로 합니다.</li>
<li>HWPX는 한글 2014 이상에서 열립니다. 예전 한글이면 HWP로 다른 이름 저장.</li></ul></div>
<div><h2>파워포인트</h2><ul class="l">
<li><b>새 슬라이드</b>: 홈 › 새 슬라이드 › 「PNS 표지 / 간지 / 제목만 / 제목과 내용 / 사진 4장 / 마무리」.</li>
<li>슬라이드 제목은 <b>한 문장 메시지</b>로(예: 「참여기업 매출이 2배가 됐습니다」).</li>
<li>사진 칸의 그림 아이콘을 누르면 칸에 맞게 사진이 들어갑니다.</li>
<li>색·아이콘·도형은 「색상·도형·아이콘」 슬라이드에서 복사해 씁니다.</li>
<li>차트 숫자: 차트 오른쪽 클릭 › 데이터 편집.</li></ul></div></div>
<h2 style="margin-top:7mm">인쇄</h2><table class="tbl rule">
<tr><th>A3 포스터</th><td>파일 › 인쇄 › 용지 A3 · 「크기 조정 없음」 · 컬러. 게시판·출입문에 붙이는 크기입니다.</td></tr>
<tr><th>명패</th><td>A4 가로 인쇄 → 점선을 따라 반으로 접어 세웁니다(두꺼운 종이 권장).</td></tr>
<tr><th>명찰</th><td>A4 세로 인쇄(배율 100%) → 회색 선을 따라 잘라 90×55mm 명찰 케이스에.</td></tr>
<tr><th>리플릿</th><td>A3 가로 양면 · <b>짧은 쪽으로 넘기기</b> → 표지가 맨 앞에 오도록 병풍(지그재그)으로 세 번 접기.</td></tr>
<tr><th>브로슈어</th><td>인쇄용(A3) PDF를 양면 · 짧은 쪽 넘기기로 2장 인쇄 → 겹쳐서 반으로 접고 가운데를 스테이플러(중철)로.</td></tr></table>
<div class="card o" style="margin-top:7mm"><h3>템플릿을 고치거나 새로 만들고 싶을 때</h3><p>원본을 직접 고치지 말고 경영지원팀에 알려 주세요. 기관 소개 자료의 숫자(임팩트)는 홈페이지 임팩트 페이지가 바뀔 때 함께 새로 만듭니다.</p></div>''', 9))
    h = f'<!doctype html><meta charset="utf-8"><style>@page{{size:A4;margin:0}}{css}</style>' + ''.join(P)
    pdf = B.render('guide', h)
    import shutil; shutil.copy(pdf, OUT); print(OUT)


if __name__ == '__main__':
    build()
