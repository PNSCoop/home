"""사람과세상 한글(HWPX) 템플릿 세트 만들기"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from hwpxkit import *

OUT = '/home/claude/work/tpl/out/01_한글(HWPX)'
os.makedirs(OUT, exist_ok=True)
ADDR = '(16686) 경기도 수원시 영통구 동탄지성로 470번길 34, 상가동 2층'
CONTACT = 'Tel 031-894-5120  ·  Fax 031-894-5123  ·  pns@pns.or.kr  ·  www.pns.or.kr'


def meta_line(D, items):
    D.para([(' · '.join(items), 'small')], 'left')


def doc_head(D, title, sub, doc_kind):
    """로고 + 문서 종류 + 제목 + 줄"""
    D.logo(36)
    D.para([(doc_kind, 'small_b')], 'left')
    D.title(title, sub)
    D.rule(NAVY, 0.6)


# ───────────────── 00 기본(세로·가로) ─────────────────
def base(landscape):
    D = Doc(landscape=landscape)
    doc_head(D, '문서 제목을 적어 주세요', 'YYYY. MM. DD. · 부서명 · 작성자', '사람과세상 기본 양식')
    D.hint('파란 글씨는 작성 방법입니다. 다 쓴 뒤 지워 주세요. 스타일(F6) 목록에서 「PNS …」를 고르면 같은 모양으로 씁니다.')
    D.box([[('요약  ', 'mark_o'), ('이 문서에서 말하려는 내용을 2~3줄로 먼저 적습니다. 읽는 사람이 이 상자만 보고도 결론을 알 수 있게 씁니다.', 'body')]])
    D.h1('1.', '대제목 (PNS 1. 대제목)')
    D.b1('항목 문장 (PNS □ 항목) — 한 문장에 한 가지 내용을 씁니다.')
    D.b2('세부 내용 (PNS ○ 세부)')
    D.b3('하위 내용 (PNS - 하위)')
    D.note('주석·출처 (PNS ※ 주석)')
    D.h2('가. 중제목 (PNS 가. 중제목)')
    D.b1('표는 아래 모양을 복사해 씁니다. 머리 줄은 연한 남색, 글자는 10pt입니다.')
    D.table([['구분', '내용', '일정', '담당', '비고'],
             ['항목 1', '내용을 적습니다', 'MM. DD.', '○○○', ''],
             ['항목 2', '', '', '', ''],
             ['합계', '', '', '', '']],
            [14, 44, 14, 14, 14] if not landscape else [12, 50, 13, 12, 13], align='CLCCC', bold_first_col=True)
    D.h1('2.', '두 번째 대제목')
    D.b1('강조할 낱말은 ', ) if False else D.b1([('강조할 낱말은 ', 'body'), ('굵게', 'body_b'), (' 하거나 ', 'body'), ('오렌지색', 'mark_o'), ('으로 표시합니다(한 문단에 한두 군데만).', 'body')])
    D.header_footer()
    return D.save(f'{OUT}/00_기본양식_{"가로" if landscape else "세로"}.hwpx')


# ───────────────── 01 공문 ─────────────────
def gongmun():
    D = Doc(margins=(20, 20, 15, 12))
    D.para([('', 'small')], 'gap')
    t = D.d.add_table(1, 2, width=mm(D.width_mm), treat_as_char=True)
    t.set_column_widths([22, 78])
    t.set_borders(color='#FFFFFF', border_width_mm=0.1)
    D.cell_picture(t.cell(0, 0), SYMBOL, 22)
    p = t.cell(0, 1).paragraphs[0]
    p.para_pr_id_ref = D.p['left']
    p.add_run('사회적협동조합  사람과세상', char_pr_id_ref=D.c['big'])
    for c in (0, 1):
        try: t.cell(0, c).vertical_alignment = 'CENTER'
        except Exception: pass
    D.rule(ORANGE, 0.7)
    D.gap()
    D.para([('수신  ', 'body_b'), ('○○○○○○장 (○○○○과장)', 'body')], 'left')
    D.para([('(경유)  ', 'body_b'), ('', 'body')], 'left')
    D.para([('제목  ', 'body_b'), ('[(사협)사람과세상] ○○○○ ○○○○의 건', 'body_b')], 'left')
    D.rule(NAVY, 0.5)
    D.para('1. 귀 기관의 무궁한 발전을 기원합니다.', 'b1')
    D.para('2. 관련: ○○○○과-0000(YYYY. MM. DD.) 「○○○○ 안내」', 'b1')
    D.para('3. 위 호와 관련하여, 붙임과 같이 ○○○○을(를) 제출하오니 검토하여 주시기 바랍니다.', 'b1')
    D.para('  가. 사 업 명: ○○○○○○', 'b2')
    D.para('  나. 기     간: YYYY. MM. DD. ~ YYYY. MM. DD.', 'b2')
    D.para('  다. 문 의 처: 사회적협동조합 사람과세상 ○○본부 ○○○ 매니저(031-894-5120, ○○○@pns.or.kr)', 'b2')
    D.gap()
    D.para([('붙임  ', 'body_b'), ('1. ○○○○○○ 1부.', 'body')], 'left')
    D.para([('        2. ○○○○○○ 1부.  끝.', 'body')], 'left')
    D.hint('본문 끝에는 「끝.」을 붙입니다. 붙임이 없으면 본문 마지막 문장 뒤에 두 칸 띄우고 「끝.」')
    D.gap(2)
    D.para([('사회적협동조합  사람과세상  이사장', 'big')], 'center')
    D.hint('직인은 결재 후 그룹웨어 또는 인감 이미지로 넣습니다(이 양식에는 넣지 않았습니다).')
    D.gap()
    D.table([['문서번호', 'PNS-공문-YYYYMMDD-0000', '시행일', 'YYYY. MM. DD.'],
             ['기안부서', '○○본부 ○○팀', '기안자', '○○○'],
             ['결    재', '팀장 ○○○        본부장 ○○○        이사장 ○○○', None, None]],
            [16, 40, 14, 30], header=False, bold_first_col=True, first_col_fill=TINT_N, merges=[(2, 1, 2, 3)])
    D.rule(ORANGE, 0.7)
    D.para([(ADDR, 'small')], 'left')
    D.para([(CONTACT, 'small')], 'left')
    D.hint('소셜캠퍼스 온 경기북부에서 보낼 때 주소: (11444) 경기도 양주시 덕계로 140, 709호 / 경기남부: 경기도 성남시 수정구 성남대로 1182 KT모란빌딩 5층')
    return D.save(f'{OUT}/01_공문(발신).hwpx')


# ───────────────── 02 품의서 ─────────────────
def pumui():
    D = Doc()
    D.logo(34)
    D.title('품 의 서', center=True)
    D.table([['결재', '담당', '팀장', '본부장', '이사장'], ['', '', '', '', ''], ['', 'MM. DD.', 'MM. DD.', 'MM. DD.', 'MM. DD.']],
            [12, 22, 22, 22, 22], align='CCCCC', heights=[None, 16, None], merges=[(0, 0, 2, 0)], head_fill=TINT_N)
    D.table([['문서번호', 'PNS-품의-YYYYMMDD-0000', '기안일', 'YYYY. MM. DD.'],
             ['소속', '○○본부 ○○팀', '기안자 · 직위', '○○○ · ○○매니저'],
             ['품의명', '[사업명] ○○○○ 운영의 건', None, None],
             ['보존 연한', '5년', '보안 등급', '일반']],
            [16, 34, 16, 34], header=False, bold_first_col=True, first_col_fill=TINT_N, merges=[(2, 1, 2, 3)])
    D.h1('1.', '품의 내용')
    D.para('○○○○ 사업과 관련하여 아래와 같이 ○○○○을(를) 추진하고자 하오니 재가하여 주시기 바랍니다.', 'body')
    D.para([('- 아  래 -', 'body')], 'center')
    D.b1('과 업 명: YYYY년 ○○○○ 사업 ○○○○ 운영')
    D.b1('일시·장소: YYYY. MM. DD.(요일) HH:MM ~ HH:MM / ○○○○')
    D.b1('대상·인원: ○○○○ ○○명')
    D.b1('예산(안)')
    D.table([['구분', '세목', '산출 내역', '금액(원)'],
             ['사업운영비', '대관료', '000,000원 × 0일', '0'],
             ['', '급량비', '00,000원 × 00명 × 0회', '0'],
             ['', '인쇄비', '0,000원 × 00부', '0'],
             ['합계', '', '', '0']],
            [18, 18, 44, 20], align='CCLR', merges=[(1, 0, 3, 0), (4, 0, 4, 2)])
    D.note('금액은 부가세 포함 기준입니다. 예산 과목은 사업 지침(회계처리기준)의 세목 이름을 그대로 씁니다.')
    D.b1('집행 방법: 법인카드 / 계좌이체(세금계산서) / 기타')
    D.h1('2.', '붙임')
    D.para('1. 견적서 1부.  2. ○○○○ 계획(안) 1부.  끝.', 'b1')
    D.header_footer()
    return D.save(f'{OUT}/02_품의서.hwpx')


# ───────────────── 03 계획안 ─────────────────
def plan():
    D = Doc()
    doc_head(D, 'YYYY년 ○○○○ 운영 계획(안)', 'YYYY. MM. DD. · ○○본부 ○○팀 · 작성자 ○○○', '사업·행사·교육 계획')
    D.box([[('한눈에  ', 'mark_o'), ('무엇을(행사명), 언제·어디서, 누구와(대상·인원), 왜(목적) 하는지 2줄로 적습니다.', 'body')]])
    D.h1('1.', '추진 배경 및 목적')
    D.b1('추진 배경: ○○○○ 사업 지침에 따른 ○○○○ / 참여기업의 ○○○○ 요구')
    D.b1('목적')
    D.b2('○○○○ 역량 강화를 통한 ○○○○')
    D.b2('참여기업 간 네트워크 형성 및 협업 기회 마련')
    D.h1('2.', '개요')
    D.table([['구분', '내용'],
             ['행 사 명', 'YYYY년 ○○○○ ○○○○'],
             ['일    시', 'YYYY. MM. DD.(요일) HH:MM ~ HH:MM'],
             ['장    소', '○○○○ (주소)'],
             ['대    상', '○○○○ 참여기업 ○○개소 ○○명'],
             ['주요 내용', '특강, 워크숍, 네트워킹 등'],
             ['주최·주관', '주최 ○○○○ / 주관 사회적협동조합 사람과세상']],
            [20, 80], align='CL', bold_first_col=True, first_col_fill=TINT_N)
    D.h1('3.', '세부 프로그램')
    D.table([['시간', '프로그램', '내용', '진행'],
             ['13:30~14:00', '접수', '방명록 작성, 자료 배부', '운영진'],
             ['14:00~14:10', '여는 말', '인사, 일정 안내', '○○○ 본부장'],
             ['14:10~15:30', '특강', '주제: ○○○○', '○○○ 강사'],
             ['15:30~16:30', '워크숍', '조별 실습', '담임멘토'],
             ['16:30~17:00', '마무리', '만족도 조사, 단체 사진', '운영진']],
            [18, 18, 44, 20], align='CCLC')
    D.h1('4.', '추진 일정')
    D.table([['단계', '내용', '일정', '담당'],
             ['준비', '장소 섭외, 강사 섭외, 품의', '~ MM. DD.', '○○○'],
             ['모집', '안내 공문·홍보, 참가 신청 접수', 'MM. DD. ~ MM. DD.', '○○○'],
             ['운영', '행사 진행, 사진·방명록', 'MM. DD.', '전원'],
             ['정리', '결과보고서, 정산', '~ MM. DD.', '○○○']],
            [14, 46, 22, 18], align='CLCC')
    D.h1('5.', '소요 예산(안)')
    D.table([['구분', '산출 내역', '금액(원)', '비고'],
             ['강사비', '000,000원 × 0시간', '0', '원천징수'],
             ['대관료', '', '0', ''],
             ['식·음료비', '00,000원 × 00명', '0', ''],
             ['합계', '', '0', '']],
            [18, 46, 18, 18], align='CLRC')
    D.h1('6.', '홍보 및 모집')
    D.b1('홈페이지 공지·모집 알림 메일, 페이스북, 참여기업 단체 대화방 안내')
    D.b1('신청: 온라인 신청서(QR) / 마감 MM. DD.(요일)')
    D.h1('7.', '기대 효과')
    D.b1('○○○○')
    D.h1('8.', '붙임')
    D.para('1. 세부 일정표 1부.  2. 안내문 1부.  끝.', 'b1')
    D.header_footer()
    return D.save(f'{OUT}/03_계획안(사업·행사·교육).hwpx')


# ───────────────── 04 결과보고서 ─────────────────
def report():
    D = Doc()
    doc_head(D, 'YYYY년 ○○○○ 결과보고', 'YYYY. MM. DD. · ○○본부 ○○팀 · 작성자 ○○○', '결과보고서')
    D.box([[('결과 요약  ', 'mark_o'), ('목표 ○○명 중 ○○명 참여(○○%), 만족도 ○.○/5. 핵심 성과와 다음에 바꿀 점을 2줄로 적습니다.', 'body')]])
    D.h1('1.', '추진 개요')
    D.table([['구분', '내용'], ['행 사 명', ''], ['일    시', ''], ['장    소', ''], ['참 석 자', '총 ○○명 (참여기업 ○○명, 운영진 ○명)']],
            [20, 80], align='CL', bold_first_col=True, first_col_fill=TINT_N)
    D.h1('2.', '주요 추진 내용')
    D.b1('○○○○ 특강: 주제·강사·핵심 내용')
    D.b1('○○○○ 워크숍: 진행 방식과 결과물')
    D.h1('3.', '성과')
    D.table([['지표', '목표', '실적', '달성률', '비고'],
             ['참여 인원(명)', '0', '0', '0%', ''],
             ['교육 시간(시간)', '0', '0', '0%', ''],
             ['만족도(5점)', '4.0', '0.0', '-', '응답 ○○명']],
            [30, 15, 15, 15, 25], align='LCCCL')
    D.note('숫자는 방명록·만족도 조사 원자료로 확인한 값만 씁니다. 원자료는 붙임으로 첨부합니다.')
    D.h1('4.', '참여자 의견')
    D.b1('좋았던 점: “○○○○” (응답 ○건)')
    D.b1('개선할 점: “○○○○” (응답 ○건)')
    D.h1('5.', '예산 집행')
    D.table([['구분', '예산(원)', '집행(원)', '집행률', '비고'],
             ['강사비', '0', '0', '0%', ''],
             ['합계', '0', '0', '0%', '']],
            [24, 19, 19, 14, 24], align='CRRCL')
    D.h1('6.', '현장 사진')
    D.table([['(사진 1)', '(사진 2)'], ['사진 설명', '사진 설명'], ['(사진 3)', '(사진 4)'], ['사진 설명', '사진 설명']],
            [50, 50], header=False, align='CC', heights=[55, None, 55, None])
    D.note('사진은 칸에 맞춰 넣고(그림 › 글자처럼 취급), 얼굴이 크게 나온 사진은 공개 전 당사자 동의를 확인합니다.')
    D.h1('7.', '개선 사항 및 향후 계획')
    D.b1('○○○○')
    D.h1('8.', '붙임')
    D.para('1. 방명록 1부.  2. 만족도 조사 결과 1부.  끝.', 'b1')
    D.header_footer()
    return D.save(f'{OUT}/04_결과보고서.hwpx')


# ───────────────── 05 안내문 ─────────────────
def notice():
    D = Doc()
    D.logo(38, 'CENTER')
    D.para([('YYYY년 ○○○○ 사업', 'subtitle')], 'center')
    D.title('○○○○ 교육 안내', center=True)
    D.box([[('일시  ', 'mark_o'), ('YYYY. MM. DD.(요일) HH:MM ~ HH:MM', 'body_b')],
           [('장소  ', 'mark_o'), ('○○○○ ○층 ○○실 (주소)', 'body')],
           [('대상  ', 'mark_o'), ('○○○○ 참여기업 대표·실무자', 'body')],
           [('신청  ', 'mark_o'), ('MM. DD.(요일)까지 온라인 신청 (QR 또는 링크)', 'body')]])
    D.h1('1.', '프로그램')
    D.table([['시간', '내용', '강사·진행'], ['HH:MM~HH:MM', '', ''], ['HH:MM~HH:MM', '', ''], ['HH:MM~HH:MM', '', '']],
            [22, 53, 25], align='CLC')
    D.h1('2.', '안내 사항')
    D.b1('준비물: 노트북(실습), 개인 텀블러', '○')
    D.b1('주차: 건물 주차 ○시간 무료 / 대중교통 이용 권장', '○')
    D.b1('수료 기준: 전체 시간의 80% 이상 참석 (방명록 기준)', '○')
    D.h1('3.', '오시는 길')
    D.table([['(약도 또는 지도 그림)']], [100], header=False, align='C', heights=[60])
    D.para([('문의  ', 'small_b'), ('사회적협동조합 사람과세상 ○○○ 매니저 · 031-894-5120 · ○○○@pns.or.kr', 'small')], 'center')
    return D.save(f'{OUT}/05_안내문(참여자용).hwpx')


# ───────────────── 06 보도자료 ─────────────────
def press():
    D = Doc()
    D.logo(36)
    D.table([['보 도 자 료', None, None, None],
             ['보도 일시', 'YYYY. MM. DD.(요일) 즉시 보도', '매수', '본문 0매 · 사진 0매'],
             ['담당 부서', '○○본부 ○○팀', '담당자', '○○○ 매니저 (031-894-5120, ○○○@pns.or.kr)']],
            [16, 34, 12, 38], header=False, merges=[(0, 0, 0, 3)], align='CLCL', first_col_fill=TINT_N, bold_first_col=True)
    D.gap()
    D.para([('사회적협동조합 사람과세상, ○○○○ 성료', 'title')], 'ctitle')
    D.para([('- 부제: 핵심 숫자나 의미를 한 줄로 (예: 창업기업 20곳 참여, 협업 3건 성사) -', 'subtitle')], 'center')
    D.gap()
    D.para('[수원=YYYY. MM. DD.] 사회적협동조합 사람과세상(이사장 주태규)은 MM월 DD일 ○○○○에서 「○○○○」를 열었다고 밝혔다.', 'body')
    D.hint('첫 문단: 누가·언제·어디서·무엇을·왜 (육하원칙)를 한 문단에.')
    D.para('이번 행사는 ○○○○ 사업의 하나로, ○○○○ 참여기업 ○○곳 ○○명이 참석해 ○○○○ 했다.', 'body')
    D.para('행사에서는 ○○○○ … (세부 내용·프로그램)', 'body')
    D.para('사람과세상 ○○○ 본부장은 “○○○○”라고 말했다.', 'body')
    D.hint('인용은 실제로 한 말을, 말한 사람의 확인을 받아 씁니다. 숫자는 결과보고서와 같아야 합니다.')
    D.para('한편 사회적협동조합 사람과세상은 2014년 고용노동부 인가를 받은 사회연대경제 통합지원기관으로, 사회적기업·협동조합의 창업과 성장, 사회적가치 측정을 지원하고 있다.', 'body')
    D.para([('# # #', 'body_b')], 'center')
    D.table([['(사진 1)'], ['[사진 1] 사진 설명 — 누가, 무엇을 하는 장면인지']], [100], header=False, align='C', heights=[70, None])
    return D.save(f'{OUT}/06_보도자료.hwpx')


# ───────────────── 07 회의록 ─────────────────
def minutes():
    D = Doc()
    doc_head(D, '○○○○ 회의록', '', '회의록')
    D.table([['회 의 명', '', '일    시', 'YYYY. MM. DD.(요일) HH:MM~HH:MM'],
             ['장    소', '', '작 성 자', ''],
             ['참 석 자', '(내부) ○○○, ○○○ / (외부) ○○기관 ○○○ 과장', None, None]],
            [14, 36, 14, 36], header=False, bold_first_col=True, first_col_fill=TINT_N, merges=[(2, 1, 2, 3)])
    D.h1('1.', '안건')
    D.b1('안건 1: ○○○○')
    D.b1('안건 2: ○○○○')
    D.h1('2.', '논의 내용')
    D.h2('안건 1. ○○○○')
    D.b2('(발언자) 논의된 내용 요지')
    D.h2('안건 2. ○○○○')
    D.b2('')
    D.h1('3.', '결정 사항')
    D.b1('○○○○ 하기로 함')
    D.h1('4.', '후속 조치')
    D.table([['할 일', '담당', '기한', '상태'], ['', '', 'MM. DD.', '예정'], ['', '', '', '']], [52, 16, 16, 16], align='LCCC')
    D.b1('다음 회의: YYYY. MM. DD.(요일) HH:MM, 장소')
    D.header_footer()
    return D.save(f'{OUT}/07_회의록.hwpx')


# ───────────────── 08 주간업무보고(가로) ─────────────────
def weekly():
    D = Doc(landscape=True, margins=(15, 15, 13, 13))
    D.logo(30)
    D.title('주간 업무 보고 (YYYY. MM. DD. ~ MM. DD.)', '○○본부 · 작성 YYYY. MM. DD.')
    D.rule(NAVY, 0.6)
    D.table([['사업·업무', '지난주 한 일', '이번 주 할 일', '이슈·협조 요청', '담당'],
             ['경기권역 창업지원사업', '·\n·', '·\n·', '', '○○○'],
             ['성장패키지', '·', '·', '', '○○○'],
             ['용역·기타', '·', '·', '', '○○○'],
             ['경영지원·공통', '·', '·', '', '○○○']],
            [16, 27, 27, 20, 10], align='CLLLC', heights=[None, 22, 22, 22, 22], bold_first_col=True)
    D.h1('■', '주요 일정 (2주)')
    D.table([['날짜', '일정', '장소', '참석'], ['MM. DD.(월)', '', '', ''], ['MM. DD.(화)', '', '', ''], ['MM. DD.(수)', '', '', '']],
            [15, 45, 25, 15], align='CLLC')
    D.h1('■', '숫자로 보는 이번 주')
    D.table([['신규 접수', '상담·멘토링', '교육·행사', '발송 공문', '홈페이지 게시'], ['0건', '0회', '0회', '0건', '0건']],
            [20, 20, 20, 20, 20], align='CCCCC')
    D.header_footer()
    return D.save(f'{OUT}/08_주간업무보고(가로).hwpx')


# ───────────────── 09 일정표·시간표(가로) ─────────────────
def schedule():
    D = Doc(landscape=True, margins=(15, 15, 13, 13))
    D.logo(30)
    D.title('YYYY년 ○○○○ 추진 일정', '○○본부 · YYYY. MM. DD. 기준')
    D.rule(NAVY, 0.6)
    months = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월']
    rows = [['구분', '세부 내용'] + months]
    for a, b in [('모집·선발', '공고, 서류·대면 심사'), ('협약', '협약 체결, 사전진단'), ('멘토링', '담임·전문 멘토링'),
                 ('교육', '의무교육, 워크숍'), ('평가', '중간·최종 평가'), ('정산·보고', '회계 정산, 결과보고')]:
        rows.append([a, b] + [''] * 12)
    t = D.table(rows, [11, 21] + [5.6] * 12, align='CL' + 'C' * 12, bold_first_col=True)
    for r, cols in [(1, (0, 2)), (2, (2, 3)), (3, (3, 10)), (4, (2, 9)), (5, (6, 10)), (6, (10, 11))]:
        for c in range(cols[0], cols[1] + 1):
            t.set_cell_shading(r, 2 + c, ORANGE if r % 2 else '#FBD98A')
    D.note('칸 색칠: 표 칸 선택 › 셀 테두리/배경(C) › 배경 색. 진행 중인 달은 오렌지, 준비 기간은 연한 오렌지로 칠합니다.')
    D.h1('■', '시간표 (예: 평가·심사)')
    D.table([['순서', '시간', '팀(기업)명', '발표', '질의', '심사위원'],
             ['1', 'HH:MM~HH:MM', '', '5분', '4분', ''], ['2', '', '', '', '', ''], ['3', '', '', '', '', '']],
            [8, 18, 30, 10, 10, 24], align='CCLCCC')
    return D.save(f'{OUT}/09_추진일정·시간표(가로).hwpx')


# ───────────────── 10 방명록·출석부(가로) ─────────────────
def attendance():
    D = Doc(landscape=True, margins=(15, 15, 13, 13))
    D.logo(30)
    D.title('방 명 록', 'YYYY년 ○○○○ · YYYY. MM. DD.(요일) · ○○○○', center=True)
    rows = [['번호', '소속(기업명)', '직위', '성명', '연락처', '서명', '비고']]
    rows += [[str(i), '', '', '', '', '', ''] for i in range(1, 16)]
    D.table(rows, [7, 26, 12, 14, 18, 14, 9], align='CLCCCCC', heights=[None] + [10] * 15)
    D.note('수집한 개인정보는 교육 이수 확인과 사업 실적 보고에만 쓰며, 사업 종료 후 관련 지침에 따라 보관·파기합니다.')
    return D.save(f'{OUT}/10_방명록·출석부(가로).hwpx')


# ───────────────── 11 위촉장·수료증 ─────────────────
def certificate():
    D = Doc(margins=(25, 25, 25, 20))
    bf = D.S.ensure_border_fill(border_color=NAVY, border_width_mm=1)
    D.d.page.set_page_border(border_fill_id_ref=bf, text_border='PAPER', offset_left=mm(12), offset_right=mm(12), offset_top=mm(12), offset_bottom=mm(12))
    D.para([('제YYYY-000호', 'body')], 'left')
    D.gap(2)
    D.logo(30, 'CENTER', SYMBOL)
    D.gap()
    D.para([('위  촉  장', 'huge')], 'center')
    D.hint('수료증으로 쓸 때: 제목을 「수 료 증」으로, 본문을 수료 문구로 바꿉니다.')
    D.gap(2)
    D.table([['소    속', '○○○○○○'], ['성    명', '○ ○ ○'], ['기    간', 'YYYY. MM. DD. ~ YYYY. MM. DD.']], [30, 70], header=False, align='CL',
            border='#FFFFFF', body_ck='body_b')
    D.gap(2)
    D.para([('위 사람을 사회적협동조합 사람과세상의', 'h2')], 'center')
    D.para([('○○○○ 사업 ○○(전문멘토·심사위원 등)으로 위촉합니다.', 'h2')], 'center')
    D.gap(4)
    D.para([('YYYY년  MM월  DD일', 'h2')], 'center')
    D.gap(3)
    D.para([('사회적협동조합  사람과세상  이사장', 'big')], 'center')
    D.gap(2)
    D.logo(42, 'CENTER')
    return D.save(f'{OUT}/11_위촉장·수료증.hwpx')


if __name__ == '__main__':
    out = [base(False), base(True), gongmun(), pumui(), plan(), report(), notice(), press(), minutes(), weekly(), schedule(), attendance(), certificate()]
    from hwpx.document import HwpxDocument
    for f in out:
        r = HwpxDocument.open(f).validate()
        print('OK ' if r.ok else 'BAD', os.path.basename(f), '' if r.ok else r)
