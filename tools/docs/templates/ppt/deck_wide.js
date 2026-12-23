// 사람과세상 발표 템플릿 (가로 16:9)
const pptxgen = require('pptxgenjs');
const path = require('path');
const { applyTheme } = require('/root/.claude/skills/synced/8855d936-5f79-49c7-920a-7cbddf3d175d_4d96eaa3-1247-49c2-9c08-0bad8a2ecb96/pptx/scripts/apply_theme.js');
const { THEME, HEX, CI, icon } = require('./pns_common');
const fa = require('react-icons/fa');
const OUT = process.argv[2] || '/home/claude/work/tpl/out/02_파워포인트(PPTX)/사람과세상_발표_가로(16x9).pptx';

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.author = '사회적협동조합 사람과세상';
  pres.company = '사회적협동조합 사람과세상';
  pres.title = '사람과세상 발표 템플릿';
  const C = pres.SchemeColor;
  const W = 13.333, H = 7.5;

  // ── 레이아웃 ──
  pres.defineSlideMaster({
    title: 'PNS 표지', background: { color: HEX.navy },
    objects: [
      { image: { path: CI + 'pns-horizontal-white.png', x: 0.7, y: 6.35, w: 2.2, h: 0.68 } },
      { ellipse: { x: 9.7, y: -1.6, w: 5.6, h: 5.6, fill: { color: HEX.orange, transparency: 82 }, line: { type: 'none' } } },
      { ellipse: { x: 11.2, y: 3.9, w: 2.6, h: 2.6, fill: { color: HEX.green, transparency: 75 }, line: { type: 'none' } } },
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.7, y: 1.55, w: 9.5, h: 0.5, fontSize: 16, color: HEX.orange, bold: true, margin: 0 }, text: '사업명 · 행사명' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.1, w: 10.2, h: 1.9, fontSize: 40, bold: true, color: 'FFFFFF', valign: 'top', margin: 0, align: 'left' }, text: '발표 제목을 적어 주세요' } },
      { placeholder: { options: { name: 'sub', type: 'body', x: 0.7, y: 4.25, w: 9.5, h: 0.9, fontSize: 16, color: 'C9D3DF', margin: 0 }, text: 'YYYY. MM. DD. · 발표자 ○○○ 본부장' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'PNS 간지', background: { color: HEX.navy },
    objects: [
      { ellipse: { x: 0.7, y: 2.15, w: 0.28, h: 0.28, fill: { color: HEX.green }, line: { type: 'none' } } },
      { placeholder: { options: { name: 'num', type: 'body', x: 0.7, y: 2.55, w: 3, h: 1.2, fontSize: 60, bold: true, color: HEX.orange, margin: 0 }, text: '01' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 3.75, w: 11.5, h: 1.0, fontSize: 36, bold: true, color: 'FFFFFF', margin: 0, align: 'left' }, text: '장 제목' } },
      { placeholder: { options: { name: 'sub', type: 'body', x: 0.7, y: 4.8, w: 11.5, h: 0.6, fontSize: 16, color: 'C9D3DF', margin: 0 }, text: '이 장에서 말할 내용 한 줄' } },
      { image: { path: CI + 'pns-horizontal-white.png', x: 11.0, y: 6.75, w: 1.7, h: 0.52 } },
    ],
  });
  const contentObjs = [
    { image: { path: CI + 'pns-horizontal.png', x: 11.45, y: 0.4, w: 1.4, h: 0.43 } },
    { text: { text: '사회적협동조합 사람과세상', options: { x: 0.6, y: 7.0, w: 5, h: 0.3, fontSize: 10, color: HEX.mute, margin: 0 } } },
  ];
  pres.defineSlideMaster({
    title: 'PNS 제목만', background: { color: 'FFFFFF' }, slideNumber: { x: 12.3, y: 6.98, w: 0.5, h: 0.3, fontSize: 10, color: HEX.mute, align: 'right' },
    objects: contentObjs.concat([
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.38, w: 9, h: 0.35, fontSize: 13, bold: true, color: HEX.orange, margin: 0 }, text: '장 이름' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.72, w: 10.6, h: 0.75, fontSize: 28, bold: true, color: HEX.navy, margin: 0, valign: 'top', align: 'left' }, text: '슬라이드 제목은 한 문장의 메시지로' } },
    ]),
  });
  pres.defineSlideMaster({
    title: 'PNS 제목과 내용', background: { color: 'FFFFFF' }, slideNumber: { x: 12.3, y: 6.98, w: 0.5, h: 0.3, fontSize: 10, color: HEX.mute, align: 'right' },
    objects: contentObjs.concat([
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.38, w: 9, h: 0.35, fontSize: 13, bold: true, color: HEX.orange, margin: 0 }, text: '장 이름' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.72, w: 10.6, h: 0.75, fontSize: 28, bold: true, color: HEX.navy, margin: 0, valign: 'top', align: 'left' }, text: '슬라이드 제목' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.6, y: 1.8, w: 7.2, h: 4.9, fontSize: 16, color: HEX.ink, valign: 'top', margin: 0 }, text: '내용을 적어 주세요' } },
      { placeholder: { options: { name: 'pic', type: 'pic', x: 8.3, y: 1.8, w: 4.45, h: 4.9 }, text: '사진' } },
    ]),
  });
  pres.defineSlideMaster({
    title: 'PNS 사진 4장', background: { color: 'FFFFFF' }, slideNumber: { x: 12.3, y: 6.98, w: 0.5, h: 0.3, fontSize: 10, color: HEX.mute, align: 'right' },
    objects: contentObjs.concat([
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.38, w: 9, h: 0.35, fontSize: 13, bold: true, color: HEX.orange, margin: 0 }, text: '장 이름' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.72, w: 10.6, h: 0.75, fontSize: 28, bold: true, color: HEX.navy, margin: 0, valign: 'top', align: 'left' }, text: '현장 사진' } },
      { placeholder: { options: { name: 'p1', type: 'pic', x: 0.6, y: 1.8, w: 5.95, h: 2.25 }, text: '사진' } },
      { placeholder: { options: { name: 'p2', type: 'pic', x: 6.8, y: 1.8, w: 5.95, h: 2.25 }, text: '사진' } },
      { placeholder: { options: { name: 'p3', type: 'pic', x: 0.6, y: 4.35, w: 5.95, h: 2.25 }, text: '사진' } },
      { placeholder: { options: { name: 'p4', type: 'pic', x: 6.8, y: 4.35, w: 5.95, h: 2.25 }, text: '사진' } },
    ]),
  });
  pres.defineSlideMaster({
    title: 'PNS 마무리', background: { color: HEX.navy },
    objects: [
      { image: { path: CI + 'pns-horizontal-white.png', x: 5.27, y: 1.7, w: 2.8, h: 0.86 } },
      { placeholder: { options: { name: 'title', type: 'title', x: 1.5, y: 2.95, w: 10.33, h: 1.0, fontSize: 36, bold: true, color: 'FFFFFF', align: 'center', margin: 0 }, text: '감사합니다' } },
      { placeholder: { options: { name: 'sub', type: 'body', x: 1.5, y: 4.1, w: 10.33, h: 1.2, fontSize: 15, color: 'C9D3DF', align: 'center', margin: 0 }, text: '문의 ○○○ 매니저 · 031-894-5120 · ○○○@pns.or.kr' } },
      { text: { text: 'www.pns.or.kr', options: { x: 1.5, y: 6.6, w: 10.33, h: 0.35, fontSize: 12, color: HEX.orange, align: 'center', margin: 0 } } },
    ],
  });

  const ic = {};
  for (const [k, comp, col] of [['users', fa.FaUsers, '#FFFFFF'], ['seed', fa.FaSeedling, '#FFFFFF'], ['chart', fa.FaChartLine, '#FFFFFF'], ['hand', fa.FaHandshake, '#FFFFFF'],
    ['bulb', fa.FaLightbulb, '#FFFFFF'], ['check', fa.FaCheck, '#FFFFFF'], ['school', fa.FaChalkboardTeacher, '#FFFFFF'], ['map', fa.FaMapMarkerAlt, '#FFFFFF'],
    ['quote', fa.FaQuoteLeft, '#F8B62B'], ['arrow', fa.FaArrowRight, '#1F3A5C'], ['cal', fa.FaRegCalendarAlt, '#FFFFFF'], ['coins', fa.FaCoins, '#FFFFFF']]) ic[k] = await icon(comp, col);

  const circleIcon = (s, x, y, d, img, fill) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: 'none' }, objectName: 'icon circle' });
    s.addImage({ data: img, x: x + d * 0.27, y: y + d * 0.27, w: d * 0.46, h: d * 0.46, objectName: 'icon' });
  };
  const sec = t => pres.addSection({ title: t });

  // 1 표지
  sec('표지·목차');
  let s = pres.addSlide({ masterName: 'PNS 표지', sectionTitle: '표지·목차' });
  s.addText('YYYY년 ○○○○ 사업', { placeholder: 'kicker' });
  s.addText('발표 제목을 두 줄 이내로 적어 주세요', { placeholder: 'title' });
  s.addText('YYYY. MM. DD.  |  ○○본부 ○○○', { placeholder: 'sub' });
  s.addNotes('표지: 위 작은 글씨에 사업명, 큰 글씨에 발표 제목, 아래에 날짜·발표자를 적습니다. 공동 운영기관 로고는 오른쪽 아래 빈 곳에 넣습니다.');

  // 2 목차
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '표지·목차' });
  s.addText('CONTENTS', { placeholder: 'kicker' });
  s.addText('목차', { placeholder: 'title' });
  const toc = [['01', '사업 개요', '목적 · 추진 체계'], ['02', '주요 추진 실적', '정량 · 정성 성과'], ['03', '우수 사례', '참여기업 변화 이야기'], ['04', '향후 계획', '개선 사항 · 다음 해 계획']];
  toc.forEach((t, i) => {
    const y = 1.9 + i * 1.18;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: 12.15, h: 0.98, rectRadius: 0.12, fill: { color: i === 0 ? HEX.tintO : HEX.bg2 }, line: { type: 'none' }, objectName: 'toc row' });
    s.addText(t[0], { x: 0.95, y, w: 1.0, h: 0.98, fontSize: 28, bold: true, color: C.accent1, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(t[1], { x: 2.1, y, w: 5.5, h: 0.98, fontSize: 22, bold: true, color: C.text2, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(t[2], { x: 7.6, y, w: 4.9, h: 0.98, fontSize: 15, color: HEX.mute, valign: 'middle', align: 'right', margin: 0, isTextBox: true });
  });

  // 3 간지
  sec('본문 예시');
  s = pres.addSlide({ masterName: 'PNS 간지', sectionTitle: '본문 예시' });
  s.addText('01', { placeholder: 'num' }); s.addText('사업 개요', { placeholder: 'title' }); s.addText('왜, 누구와, 무엇을 했는지', { placeholder: 'sub' });

  // 4 제목과 내용
  s = pres.addSlide({ masterName: 'PNS 제목과 내용', sectionTitle: '본문 예시' });
  s.addText('01 사업 개요', { placeholder: 'kicker' });
  s.addText('창업팀이 사회적기업으로 자리 잡도록 1년간 함께합니다', { placeholder: 'title' });
  s.addText([
    { text: '사업 목적', options: { bold: true, color: HEX.navy, breakLine: true } },
    { text: '사회문제를 해결하는 창업팀의 사업모델 고도화', options: { bullet: true, breakLine: true } },
    { text: '(예비)사회적기업 인증·지정까지 연결', options: { bullet: true, breakLine: true } },
    { text: '추진 체계', options: { bold: true, color: HEX.navy, breakLine: true } },
    { text: '담임멘토 1:1 매칭, 분야별 전문멘토 연계', options: { bullet: true, breakLine: true } },
    { text: '의무교육·워크숍·네트워킹', options: { bullet: true } },
  ], { placeholder: 'body', paraSpaceAfter: 8 });

  // 5 핵심 3가지 (아이콘 카드)
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('01 사업 개요', { placeholder: 'kicker' });
  s.addText('세 가지 방식으로 지원합니다', { placeholder: 'title' });
  [['seed', HEX.orange, '발굴·창업', '지역과 연대한 교육으로 창업팀을 찾고 사업모델을 다듬습니다.'],
    ['users', HEX.green, '멘토링', '담임멘토가 매달 찾아가고, 필요한 분야의 전문멘토를 연결합니다.'],
    ['chart', HEX.navy, '성장·측정', '인증·지정과 판로를 돕고, 사회적가치를 SVI로 측정합니다.']].forEach((c, i) => {
    const x = 0.6 + i * 4.13;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.95, w: 3.85, h: 4.55, rectRadius: 0.15, fill: { color: HEX.bg2 }, line: { type: 'none' }, objectName: 'card' });
    circleIcon(s, x + 0.4, 2.35, 1.0, ic[c[0]], c[1]);
    s.addText(c[2], { x: x + 0.4, y: 3.6, w: 3.1, h: 0.6, fontSize: 22, bold: true, color: C.text2, margin: 0, isTextBox: true });
    s.addText(c[3], { x: x + 0.4, y: 4.25, w: 3.1, h: 1.9, fontSize: 15, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });

  // 6 숫자 강조
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('02 주요 추진 실적', { placeholder: 'kicker' });
  s.addText('숫자로 보는 성과', { placeholder: 'title' });
  [['00', '팀', '참여 창업팀'], ['000', '회', '멘토링'], ['00', '%', '목표 달성률'], ['0.0', '/5', '만족도']].forEach((k, i) => {
    const x = 0.6 + i * 3.1;
    s.addText([{ text: k[0], options: { fontSize: 54, bold: true, color: HEX.navy } }, { text: ' ' + k[1], options: { fontSize: 22, bold: true, color: HEX.orange } }],
      { x, y: 2.3, w: 2.9, h: 1.3, margin: 0, valign: 'bottom', isTextBox: true });
    s.addText(k[2], { x, y: 3.7, w: 2.9, h: 0.5, fontSize: 16, color: HEX.mute, margin: 0, isTextBox: true });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 4.85, w: 12.15, h: 1.55, rectRadius: 0.12, fill: { color: HEX.tintO }, line: { type: 'none' } });
  s.addText([{ text: '한 줄 해석  ', options: { bold: true, color: HEX.navy } }, { text: '숫자가 무엇을 뜻하는지 한 문장으로 적습니다. 숫자는 결과보고서·원자료로 확인한 값만 씁니다.' }],
    { x: 0.95, y: 4.85, w: 11.5, h: 1.55, fontSize: 16, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });

  // 7 표
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('02 주요 추진 실적', { placeholder: 'kicker' });
  s.addText('계획 대비 실적', { placeholder: 'title' });
  const th = { bold: true, color: 'FFFFFF', fill: { color: HEX.navy }, align: 'center', valign: 'middle' };
  const td = { color: HEX.ink, valign: 'middle' };
  const rows = [[{ text: '구분', options: th }, { text: '성과 지표', options: th }, { text: '목표', options: th }, { text: '실적', options: th }, { text: '달성률', options: th }]];
  [['모집', '참여 창업팀(팀)', '20', '20', '100%'], ['멘토링', '담임 멘토링(회)', '120', '132', '110%'], ['교육', '의무교육(시간)', '20', '22', '110%'], ['성과', '인증·지정(곳)', '5', '6', '120%']]
    .forEach((r, i) => rows.push(r.map((v, j) => ({ text: v, options: Object.assign({}, td, { align: j < 2 ? (j === 0 ? 'center' : 'left') : 'center', fill: { color: i % 2 ? HEX.bg2 : 'FFFFFF' }, bold: j === 4 }) }))));
  s.addTable(rows, { x: 0.6, y: 1.9, w: 12.15, colW: [1.8, 4.6, 1.9, 1.9, 1.95], rowH: 0.7, fontSize: 15, border: { type: 'solid', pt: 0.75, color: HEX.line } });
  s.addText('※ 예시 숫자입니다. 표 위에서 오른쪽 클릭 › 표 스타일 없이 칸만 고쳐 씁니다.', { x: 0.6, y: 5.75, w: 12, h: 0.4, fontSize: 12, color: HEX.mute, margin: 0, isTextBox: true });

  // 8 차트
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('02 주요 추진 실적', { placeholder: 'kicker' });
  s.addText('해마다 늘어난 참여 기업', { placeholder: 'title' });
  s.addChart(pres.charts.BAR, [{ name: '참여 기업(곳)', labels: ['2022', '2023', '2024', '2025', '2026'], values: [12, 15, 18, 20, 24] }], {
    x: 0.6, y: 1.85, w: 7.6, h: 4.8, barDir: 'col', chartColors: [HEX.orange], showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: HEX.navy, dataLabelFontSize: 13,
    catAxisLabelColor: HEX.mute, valAxisLabelColor: HEX.mute, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt',
    valGridLine: { color: 'E5E8EC', size: 0.5 }, catGridLine: { style: 'none' }, showLegend: false, showTitle: false, barGapWidthPct: 60,
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.6, y: 1.85, w: 4.15, h: 4.8, rectRadius: 0.12, fill: { color: HEX.bg2 }, line: { type: 'none' } });
  s.addText([{ text: '읽는 법', options: { bold: true, color: HEX.navy, fontSize: 18, breakLine: true } },
    { text: '차트 옆에는 숫자가 말하는 것 한두 가지만 적습니다.', options: { breakLine: true } },
    { text: '차트 숫자 고치기: 차트 오른쪽 클릭 › 데이터 편집', options: { color: HEX.mute, fontSize: 13 } }],
    { x: 8.95, y: 2.15, w: 3.5, h: 4.2, fontSize: 15, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 10, isTextBox: true });

  // 9 프로세스
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('01 사업 개요', { placeholder: 'kicker' });
  s.addText('추진 절차', { placeholder: 'title' });
  const steps = [['모집·선발', '공고, 서류·대면 심사'], ['진단·협약', '사전진단, 로드맵'], ['멘토링', '담임·전문 멘토'], ['교육·네트워킹', '의무교육, 워크숍'], ['평가·후속', '중간·최종 평가']];
  steps.forEach((t, i) => {
    const x = 0.6 + i * 2.5;
    s.addShape(pres.shapes.OVAL, { x: x + 0.55, y: 2.3, w: 1.1, h: 1.1, fill: { color: i === 4 ? HEX.green : (i % 2 ? HEX.navy : HEX.orange) }, line: { type: 'none' } });
    s.addText(String(i + 1).padStart(2, '0'), { x: x + 0.55, y: 2.3, w: 1.1, h: 1.1, fontSize: 22, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    if (i < 4) s.addImage({ data: ic.arrow, x: x + 2.05, y: 2.67, w: 0.36, h: 0.36 });
    s.addText(t[0], { x, y: 3.65, w: 2.2, h: 0.5, fontSize: 18, bold: true, color: C.text2, align: 'center', margin: 0, isTextBox: true });
    s.addText(t[1], { x, y: 4.2, w: 2.2, h: 0.6, fontSize: 14, color: HEX.mute, align: 'center', valign: 'top', margin: 0, isTextBox: true });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.1, y: 5.15, w: 2.0, h: 1.2, rectRadius: 0.1, fill: { color: HEX.bg2 }, line: { type: 'none' } });
    s.addText(['공고문·심사표', '진단서·협약서', '멘토링 보고서', '방명록·결과보고', '평가표·성과표'][i], { x: x + 0.1, y: 5.15, w: 2.0, h: 1.2, fontSize: 13, color: C.text1, align: 'center', valign: 'middle', margin: 0.05, isTextBox: true });
  });
  s.addText('산출물', { x: 0.6, y: 4.85, w: 2, h: 0.3, fontSize: 12, bold: true, color: HEX.orange, margin: 0, isTextBox: true });

  // 10 타임라인
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('04 향후 계획', { placeholder: 'kicker' });
  s.addText('연간 추진 일정', { placeholder: 'title' });
  s.addShape(pres.shapes.LINE, { x: 0.9, y: 3.9, w: 11.6, h: 0, line: { color: HEX.line, width: 2 } });
  [['1~2월', '모집·선발'], ['3월', '협약·사전진단'], ['4~10월', '멘토링·교육'], ['8월', '중간평가'], ['11월', '최종평가'], ['12월', '성과공유회']].forEach((t, i) => {
    const x = 1.4 + i * 2.1;
    s.addShape(pres.shapes.OVAL, { x: x - 0.14, y: 3.76, w: 0.28, h: 0.28, fill: { color: i % 2 ? HEX.green : HEX.orange }, line: { color: 'FFFFFF', width: 2 } });
    s.addText(t[0], { x: x - 0.9, y: i % 2 ? 4.25 : 2.7, w: 1.8, h: 0.45, fontSize: 18, bold: true, color: HEX.navy, align: 'center', margin: 0, isTextBox: true });
    s.addText(t[1], { x: x - 1.05, y: i % 2 ? 4.7 : 3.15, w: 2.1, h: 0.45, fontSize: 14, color: C.text1, align: 'center', margin: 0, isTextBox: true });
  });

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.6, w: 12.15, h: 0.85, rectRadius: 0.1, fill: { color: HEX.tintO }, line: { type: 'none' } });
  s.addText([{ text: '핵심 일정  ', options: { bold: true, color: HEX.navy } }, { text: '꼭 지켜야 할 마감(보고서 제출, 평가일)을 이 상자에 적습니다.' }], { x: 0.95, y: 5.6, w: 11.5, h: 0.85, fontSize: 15, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });

  // 11 체계도
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('01 사업 개요', { placeholder: 'kicker' });
  s.addText('추진 체계', { placeholder: 'title' });
  const box = (x, y, w, h, t, sub, fill, col) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { type: 'none' } });
    s.addText([{ text: t, options: { bold: true, fontSize: 17, breakLine: !!sub } }].concat(sub ? [{ text: sub, options: { fontSize: 13 } }] : []),
      { x, y, w, h, color: col, align: 'center', valign: 'middle', margin: 0.05, isTextBox: true });
  };
  box(4.9, 1.75, 3.55, 1.0, '총괄책임자', '이사장', HEX.navy, 'FFFFFF');
  s.addShape(pres.shapes.LINE, { x: 6.67, y: 2.75, w: 0, h: 0.55, line: { color: HEX.gray, width: 1.25 } });
  s.addShape(pres.shapes.LINE, { x: 2.3, y: 3.3, w: 8.75, h: 0, line: { color: HEX.gray, width: 1.25 } });
  [['창업육성본부', '창업지원팀', 0.6], ['성장지원본부', '사회가치팀 · 성장지원팀', 4.9], ['경영지원팀', '회계 · 인사 · 총무', 9.2]].forEach(b => {
    s.addShape(pres.shapes.LINE, { x: b[2] + 1.77, y: 3.3, w: 0, h: 0.45, line: { color: HEX.gray, width: 1.25 } });
    box(b[2], 3.75, 3.55, 1.05, b[0], b[1], HEX.tintO, HEX.navy);
  });
  box(0.6, 5.3, 12.15, 0.95, '외부 협력: 전문멘토단 · 심사위원 · 협력기관', null, HEX.bg2, HEX.navy);

  // 12 비교
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('03 우수 사례', { placeholder: 'kicker' });
  s.addText('지원 전과 후', { placeholder: 'title' });
  [['지원 전', HEX.bg2, HEX.mute, ['아이디어 단계, 매출 없음', '팀원 2명, 역할 미정', '판로·인증 계획 없음']],
    ['지원 후', HEX.tintO, HEX.navy, ['시제품 출시, 첫 매출 발생', '고용 3명(취약계층 1명)', '예비사회적기업 지정']]].forEach((c, i) => {
    const x = 0.6 + i * 6.25;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.9, w: 5.9, h: 4.5, rectRadius: 0.15, fill: { color: c[1] }, line: { type: 'none' } });
    s.addText(c[0], { x: x + 0.45, y: 2.2, w: 5, h: 0.6, fontSize: 24, bold: true, color: c[2], margin: 0, isTextBox: true });
    s.addText(c[3].map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < c[3].length - 1 } })), { x: x + 0.45, y: 3.0, w: 5.1, h: 3.1, fontSize: 17, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 10, isTextBox: true });
  });
  s.addImage({ data: ic.arrow, x: 6.47, y: 3.95, w: 0.4, h: 0.4 });

  // 13 사진 4장
  s = pres.addSlide({ masterName: 'PNS 사진 4장', sectionTitle: '본문 예시' });
  s.addText('03 우수 사례', { placeholder: 'kicker' });
  s.addText('현장 사진', { placeholder: 'title' });

  // 14 인용
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '본문 예시' });
  s.addText('03 우수 사례', { placeholder: 'kicker' });
  s.addText('참여자의 목소리', { placeholder: 'title' });
  s.addImage({ data: ic.quote, x: 0.9, y: 2.2, w: 0.8, h: 0.8 });
  s.addText('참여자가 실제로 한 말을 그대로 옮깁니다. 두세 줄이면 충분합니다.', { x: 2.0, y: 2.2, w: 10.3, h: 1.9, fontSize: 28, bold: true, color: HEX.navy, valign: 'top', margin: 0, isTextBox: true });
  s.addText('— ○○○ 대표, ○○협동조합 (YYYY 창업지원사업 참여)', { x: 2.0, y: 4.4, w: 10, h: 0.5, fontSize: 16, color: HEX.mute, margin: 0, isTextBox: true });

  // 15 도형·색상 모음
  sec('도형·색상 모음');
  s = pres.addSlide({ masterName: 'PNS 제목만', sectionTitle: '도형·색상 모음' });
  s.addText('복사해서 쓰는 요소', { placeholder: 'kicker' });
  s.addText('색상 · 도형 · 아이콘', { placeholder: 'title' });
  [['PNS 오렌지', 'F8B62B', '강조'], ['PNS 그린', '90C31F', '보조 강조'], ['PNS 네이비', '1F3A5C', '제목·어두운 바탕'], ['PNS 그레이', '595757', '본문 보조'], ['연한 오렌지', 'FEF4DC', '강조 상자'], ['연한 회색', 'F4F6F8', '카드 바탕']].forEach((c, i) => {
    const x = 0.6 + i * 2.05;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.85, w: 1.85, h: 1.0, rectRadius: 0.1, fill: { color: c[1] }, line: { color: HEX.line, width: 0.5 } });
    s.addText([{ text: c[0], options: { bold: true, breakLine: true } }, { text: '#' + c[1] + ' · ' + c[2], options: { fontSize: 11, color: HEX.mute } }], { x, y: 2.9, w: 1.95, h: 0.7, fontSize: 13, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
  });
  const ics = ['users', 'seed', 'chart', 'hand', 'bulb', 'school', 'map', 'cal', 'coins', 'check'];
  ics.forEach((k, i) => circleIcon(s, 0.6 + i * 1.23, 3.95, 0.85, ic[k], [HEX.orange, HEX.green, HEX.navy][i % 3]));
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.25, w: 3.0, h: 0.85, rectRadius: 0.1, fill: { color: HEX.navy }, line: { type: 'none' } });
  s.addText('단계 상자', { x: 0.6, y: 5.25, w: 3.0, h: 0.85, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addShape(pres.shapes.CHEVRON, { x: 3.9, y: 5.25, w: 2.4, h: 0.85, fill: { color: HEX.orange }, line: { type: 'none' } });
  s.addShape(pres.shapes.CHEVRON, { x: 6.1, y: 5.25, w: 2.4, h: 0.85, fill: { color: HEX.green }, line: { type: 'none' } });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.8, y: 5.25, w: 3.95, h: 0.85, rectRadius: 0.42, fill: { color: HEX.tintO }, line: { color: HEX.orange, width: 1 } });
  s.addText('알약 모양 라벨', { x: 8.8, y: 5.25, w: 3.95, h: 0.85, fontSize: 15, bold: true, color: HEX.navy, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addNotes('이 슬라이드의 요소를 복사(Ctrl+C)해서 다른 슬라이드에 붙여 씁니다. 색은 테마 색(디자인 › 적용)에 들어 있어 색 고르기 창 맨 위 줄에서 고를 수 있습니다.');

  // 16 마무리
  sec('마무리');
  s = pres.addSlide({ masterName: 'PNS 마무리', sectionTitle: '마무리' });
  s.addText('감사합니다', { placeholder: 'title' });
  s.addText('문의  ○○○ 매니저 · 031-894-5120 · ○○○@pns.or.kr', { placeholder: 'sub' });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
