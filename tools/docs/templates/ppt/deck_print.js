// 세로(A4) 문서형 PPT + 교육·행사 인쇄물(A3 배너·포스터, A4 안내판·명패, 명찰)
const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/root/.claude/skills/synced/8855d936-5f79-49c7-920a-7cbddf3d175d_4d96eaa3-1247-49c2-9c08-0bad8a2ecb96/pptx/scripts/apply_theme.js');
const { THEME, HEX, CI, icon } = require('./pns_common');
const fa = require('react-icons/fa');
const PPT = '/home/claude/work/tpl/out/02_파워포인트(PPTX)/';
const PRN = '/home/claude/work/tpl/out/03_교육·행사 인쇄물/';
require('fs').mkdirSync(PRN, { recursive: true });

function base(name, w, h) {
  const p = new pptxgen();
  p.defineLayout({ name, width: w, height: h }); p.layout = name;
  p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  p.author = '사회적협동조합 사람과세상'; p.company = '사회적협동조합 사람과세상';
  return p;
}
const T = (s, text, o) => s.addText(text, Object.assign({ margin: 0, isTextBox: true }, o));

(async () => {
  const I = {};
  for (const [k, c, col] of [['cal', fa.FaRegCalendarAlt, '#FFFFFF'], ['map', fa.FaMapMarkerAlt, '#FFFFFF'], ['users', fa.FaUsers, '#FFFFFF'], ['phone', fa.FaPhoneAlt, '#FFFFFF'],
    ['right', fa.FaArrowRight, '#FFFFFF'], ['left', fa.FaArrowLeft, '#FFFFFF'], ['up', fa.FaArrowUp, '#FFFFFF'], ['wifi', fa.FaWifi, '#1F3A5C'], ['clock', fa.FaRegClock, '#1F3A5C'], ['qr', fa.FaQrcode, '#B8BEC6'], ['phoneN', fa.FaPhoneAlt, '#1F3A5C']]) I[k] = await icon(c, col);

  // ───────── A4 세로 문서형 ─────────
  {
    const pres = base('A4P', 8.27, 11.69), W = 8.27, H = 11.69;
    pres.title = '사람과세상 A4 세로 문서형 템플릿';
    pres.defineSlideMaster({ title: 'PNS 세로 표지', background: { color: HEX.navy }, objects: [
      { ellipse: { x: 4.6, y: -1.8, w: 6.0, h: 6.0, fill: { color: HEX.orange, transparency: 82 }, line: { type: 'none' } } },
      { ellipse: { x: 6.2, y: 8.6, w: 2.8, h: 2.8, fill: { color: HEX.green, transparency: 75 }, line: { type: 'none' } } },
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.7, y: 3.2, w: 6.8, h: 0.45, fontSize: 15, bold: true, color: HEX.orange, margin: 0 }, text: '사업명' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 3.75, w: 6.8, h: 2.4, fontSize: 34, bold: true, color: 'FFFFFF', valign: 'top', align: 'left', margin: 0 }, text: '문서 제목' } },
      { placeholder: { options: { name: 'sub', type: 'body', x: 0.7, y: 6.4, w: 6.8, h: 0.8, fontSize: 14, color: 'C9D3DF', margin: 0 }, text: 'YYYY. MM.' } },
      { image: { path: CI + 'pns-horizontal-white.png', x: 0.7, y: 10.45, w: 2.3, h: 0.71 } },
    ] });
    pres.defineSlideMaster({ title: 'PNS 세로 본문', background: { color: 'FFFFFF' }, slideNumber: { x: 7.1, y: 11.15, w: 0.5, h: 0.3, fontSize: 9, color: HEX.mute, align: 'right' }, objects: [
      { image: { path: CI + 'pns-horizontal.png', x: 6.3, y: 0.45, w: 1.3, h: 0.4 } },
      { text: { text: '사회적협동조합 사람과세상', options: { x: 0.65, y: 11.15, w: 4, h: 0.3, fontSize: 9, color: HEX.mute, margin: 0 } } },
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.65, y: 0.5, w: 5, h: 0.32, fontSize: 12, bold: true, color: HEX.orange, margin: 0 }, text: '장 이름' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.65, y: 0.85, w: 6.95, h: 0.75, fontSize: 24, bold: true, color: HEX.navy, valign: 'top', align: 'left', margin: 0 }, text: '페이지 제목' } },
    ] });
    pres.defineSlideMaster({ title: 'PNS 세로 간지', background: { color: HEX.navy }, objects: [
      { placeholder: { options: { name: 'num', type: 'body', x: 0.7, y: 4.4, w: 3, h: 1.1, fontSize: 54, bold: true, color: HEX.orange, margin: 0 }, text: '01' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 5.5, w: 6.8, h: 1.0, fontSize: 30, bold: true, color: 'FFFFFF', align: 'left', margin: 0 }, text: '장 제목' } },
      { image: { path: CI + 'pns-horizontal-white.png', x: 5.7, y: 10.75, w: 1.9, h: 0.59 } },
    ] });
    let s = pres.addSlide({ masterName: 'PNS 세로 표지' });
    s.addText('YYYY년 ○○○○ 사업', { placeholder: 'kicker' }); s.addText('문서 제목을 적어 주세요\n(보고서·제안서·안내서 표지)', { placeholder: 'title' }); s.addText('YYYY. MM.  |  사회적협동조합 사람과세상', { placeholder: 'sub' });
    s = pres.addSlide({ masterName: 'PNS 세로 간지' }); s.addText('01', { placeholder: 'num' }); s.addText('장 제목', { placeholder: 'title' });
    // 본문(글+표)
    s = pres.addSlide({ masterName: 'PNS 세로 본문' });
    s.addText('01 사업 개요', { placeholder: 'kicker' }); s.addText('한 장에 한 가지 메시지', { placeholder: 'title' });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.65, y: 1.85, w: 6.95, h: 1.1, rectRadius: 0.1, fill: { color: HEX.tintO }, line: { type: 'none' } });
    T(s, [{ text: '요약  ', options: { bold: true, color: HEX.navy } }, { text: '이 페이지의 결론을 두 줄로 먼저 적습니다.' }], { x: 0.95, y: 1.85, w: 6.4, h: 1.1, fontSize: 13, color: HEX.ink, valign: 'middle' });
    T(s, [{ text: '소제목', options: { bold: true, color: HEX.navy, fontSize: 15, breakLine: true } },
      { text: '본문은 12~14pt로 씁니다. 문단 사이를 띄워 읽기 쉽게 합니다.', options: { bullet: true, breakLine: true } },
      { text: '긴 설명은 한글(HWPX) 보고서로 쓰고, 이 양식은 요약본·제안 발표 자료에 씁니다.', options: { bullet: true } }],
      { x: 0.65, y: 3.25, w: 6.95, h: 2.0, fontSize: 13, color: HEX.ink, valign: 'top', paraSpaceAfter: 6 });
    const th = { bold: true, color: 'FFFFFF', fill: { color: HEX.navy }, align: 'center', valign: 'middle' };
    const rows = [[{ text: '구분', options: th }, { text: '내용', options: th }, { text: '일정', options: th }]];
    [['모집', '공고·심사', '1~2월'], ['운영', '멘토링·교육', '3~10월'], ['평가', '중간·최종 평가', '8·11월']].forEach((r, i) => rows.push(r.map((v, j) => ({ text: v, options: { color: HEX.ink, align: j === 1 ? 'left' : 'center', valign: 'middle', fill: { color: i % 2 ? HEX.bg2 : 'FFFFFF' } } }))));
    s.addTable(rows, { x: 0.65, y: 5.5, w: 6.95, colW: [1.5, 3.85, 1.6], rowH: 0.5, fontSize: 12, border: { type: 'solid', pt: 0.75, color: HEX.line } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 7.9, w: 6.95, h: 2.9, fill: { color: HEX.bg2 }, line: { type: 'none' } });
    T(s, '사진·그림 자리 (사진을 끌어다 놓고 크기를 맞춥니다)', { x: 0.65, y: 7.9, w: 6.95, h: 2.9, fontSize: 12, color: HEX.mute, align: 'center', valign: 'middle' });
    // 원페이지 요약(사업 소개)
    s = pres.addSlide({ masterName: 'PNS 세로 본문' });
    s.addText('사업 소개 한 장', { placeholder: 'kicker' }); s.addText('○○○○ 사업 한눈에 보기', { placeholder: 'title' });
    [['00', '팀', '참여'], ['000', '회', '멘토링'], ['00', '%', '달성률']].forEach((k, i) => {
      const x = 0.65 + i * 2.35;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.85, w: 2.2, h: 1.45, rectRadius: 0.1, fill: { color: i === 0 ? HEX.tintO : HEX.bg2 }, line: { type: 'none' } });
      T(s, [{ text: k[0], options: { fontSize: 32, bold: true, color: HEX.navy } }, { text: ' ' + k[1], options: { fontSize: 15, bold: true, color: HEX.orange } }], { x: x + 0.2, y: 1.95, w: 1.9, h: 0.8, valign: 'bottom' });
      T(s, k[2], { x: x + 0.2, y: 2.75, w: 1.9, h: 0.4, fontSize: 12, color: HEX.mute });
    });
    [['목적', '왜 이 사업을 하는지 두 줄'], ['대상', '누구를 위해 (기업 유형·수)'], ['내용', '무엇을 지원하는지 (멘토링·교육·사업비)'], ['성과', '무엇이 달라졌는지 (매출·고용·인증)'], ['문의', '담당자 · 031-894-5120']].forEach((r, i) => {
      const y = 3.65 + i * 1.3;
      s.addShape(pres.shapes.OVAL, { x: 0.65, y: y + 0.1, w: 0.75, h: 0.75, fill: { color: [HEX.orange, HEX.green, HEX.navy][i % 3] }, line: { type: 'none' } });
      T(s, String(i + 1), { x: 0.65, y: y + 0.1, w: 0.75, h: 0.75, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
      T(s, [{ text: r[0], options: { bold: true, color: HEX.navy, fontSize: 15, breakLine: true } }, { text: r[1], options: { fontSize: 13, color: HEX.ink } }], { x: 1.65, y, w: 5.95, h: 1.0, valign: 'middle' });
    });
    // 마무리
    s = pres.addSlide({ masterName: 'PNS 세로 표지' });
    s.addText('함께해 주셔서 감사합니다', { placeholder: 'title' }); s.addText('사회적협동조합 사람과세상 · 031-894-5120 · pns@pns.or.kr · www.pns.or.kr', { placeholder: 'sub' });
    const f = PPT + '사람과세상_문서형_세로(A4).pptx';
    await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('wrote', f);
  }

  // ───────── A3 세로: 행사 포스터 · 교육장 배너 ─────────
  {
    const pres = base('A3P', 11.69, 16.54), W = 11.69, H = 16.54;
    pres.title = '사람과세상 A3 포스터·배너';
    // 1) 행사 포스터
    let s = pres.addSlide(); s.background = { color: HEX.navy };
    s.addShape(pres.shapes.OVAL, { x: 6.2, y: -2.8, w: 8.6, h: 8.6, fill: { color: HEX.orange, transparency: 80 }, line: { type: 'none' } });
    s.addShape(pres.shapes.OVAL, { x: -1.5, y: 12.8, w: 4.6, h: 4.6, fill: { color: HEX.green, transparency: 75 }, line: { type: 'none' } });
    s.addImage({ path: CI + 'pns-horizontal-white.png', x: 1.0, y: 1.0, w: 3.2, h: 0.99 });
    T(s, 'YYYY년 ○○○○ 사업', { x: 1.0, y: 3.2, w: 9.7, h: 0.7, fontSize: 30, bold: true, color: HEX.orange });
    T(s, '행사·교육 이름을\n크게 적어 주세요', { x: 1.0, y: 4.0, w: 9.7, h: 3.6, fontSize: 72, bold: true, color: 'FFFFFF', valign: 'top' });
    T(s, '한 줄 소개: 누구를 위해, 무엇을 하는 자리인지', { x: 1.0, y: 7.75, w: 9.7, h: 0.7, fontSize: 26, color: 'C9D3DF' });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 9.0, w: 9.7, h: 4.6, rectRadius: 0.2, fill: { color: 'FFFFFF' }, line: { type: 'none' } });
    [['cal', '일시', 'YYYY. MM. DD.(요일) HH:MM ~ HH:MM'], ['map', '장소', '○○○○ ○층 ○○실'], ['users', '대상', '○○○○ 참여기업 대표·실무자 ○○명']].forEach((r, i) => {
      const y = 9.45 + i * 1.3;
      s.addShape(pres.shapes.OVAL, { x: 1.5, y, w: 0.95, h: 0.95, fill: { color: [HEX.orange, HEX.green, HEX.navy][i] }, line: { type: 'none' } });
      s.addImage({ data: I[r[0]], x: 1.74, y: y + 0.24, w: 0.47, h: 0.47 });
      T(s, r[1], { x: 2.75, y, w: 1.4, h: 0.95, fontSize: 26, bold: true, color: HEX.navy, valign: 'middle' });
      T(s, r[2], { x: 4.15, y, w: 6.3, h: 0.95, fontSize: 24, color: HEX.ink, valign: 'middle' });
    });
    s.addShape(pres.shapes.RECTANGLE, { x: 8.55, y: 14.2, w: 2.15, h: 2.15, fill: { color: 'FFFFFF' }, line: { type: 'none' } });
    s.addImage({ data: I.qr, x: 8.85, y: 14.5, w: 1.55, h: 1.55 });
    T(s, '신청 QR', { x: 6.9, y: 14.2, w: 1.5, h: 0.5, fontSize: 16, color: 'FFFFFF', align: 'right' });
    T(s, [{ text: '문의 ', options: { bold: true } }, { text: '031-894-5120 · ○○○@pns.or.kr' }], { x: 1.0, y: 14.3, w: 5.8, h: 0.6, fontSize: 20, color: 'FFFFFF' });
    T(s, '주최 ○○○○  |  주관 사회적협동조합 사람과세상', { x: 1.0, y: 15.0, w: 7.3, h: 0.6, fontSize: 16, color: 'C9D3DF' });
    s.addNotes('A3 세로 포스터. QR 그림은 신청 링크로 만든 QR 이미지로 바꿉니다. 주최 기관 로고가 있으면 아래 줄에 나란히 넣습니다. 인쇄: 파일 › 인쇄 › 용지 A3, 크기 조정 없음.');
    // 2) 교육장 배너(밝은 바탕)
    s = pres.addSlide(); s.background = { color: 'FFFFFF' };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: 5.2, fill: { color: HEX.tintO }, line: { type: 'none' } });
    s.addImage({ path: CI + 'pns-horizontal.png', x: 1.0, y: 0.9, w: 3.0, h: 0.92 });
    T(s, 'YYYY년 ○○○○ 사업', { x: 1.0, y: 2.4, w: 9.7, h: 0.7, fontSize: 30, bold: true, color: HEX.orange });
    T(s, '○○○○ 교육', { x: 1.0, y: 3.1, w: 9.7, h: 1.5, fontSize: 80, bold: true, color: HEX.navy });
    T(s, [{ text: '오늘의 일정', options: { bold: true, color: HEX.navy, fontSize: 34, breakLine: true } }], { x: 1.0, y: 6.0, w: 9.7, h: 0.8 });
    [['13:30', '접수'], ['14:00', '여는 말 · 일정 안내'], ['14:10', '특강 「○○○○」'], ['15:30', '조별 실습'], ['16:30', '마무리 · 단체 사진']].forEach((r, i) => {
      const y = 7.1 + i * 1.15;
      T(s, r[0], { x: 1.0, y, w: 2.2, h: 0.9, fontSize: 32, bold: true, color: HEX.orange, valign: 'middle' });
      T(s, r[1], { x: 3.3, y, w: 7.4, h: 0.9, fontSize: 30, color: HEX.ink, valign: 'middle' });
      s.addShape(pres.shapes.LINE, { x: 1.0, y: y + 1.03, w: 9.7, h: 0, line: { color: HEX.line, width: 1 } });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 13.3, w: 9.7, h: 1.6, rectRadius: 0.2, fill: { color: HEX.bg2 }, line: { type: 'none' } });
    s.addImage({ data: I.wifi, x: 1.4, y: 13.75, w: 0.7, h: 0.7 });
    T(s, 'Wi-Fi  ○○○○  /  비밀번호  ○○○○', { x: 2.4, y: 13.3, w: 8.1, h: 1.6, fontSize: 26, bold: true, color: HEX.navy, valign: 'middle' });
    T(s, '사회적협동조합 사람과세상 · www.pns.or.kr', { x: 1.0, y: 15.5, w: 9.7, h: 0.5, fontSize: 16, color: HEX.mute });
    const f = PRN + '교육·행사_A3세로_포스터·배너.pptx';
    await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('wrote', f);
  }

  // ───────── A4 가로: 방향 안내 · 강의장 안내 · 테이블 명패 ─────────
  {
    const pres = base('A4L', 11.69, 8.27), W = 11.69, H = 8.27;
    pres.title = '사람과세상 A4 가로 안내판·명패';
    for (const [dir, label] of [['right', '오른쪽'], ['left', '왼쪽']]) {
      const s = pres.addSlide(); s.background = { color: 'FFFFFF' };
      s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: 5.9, fill: { color: HEX.navy }, line: { type: 'none' } });
      T(s, 'YYYY년 ○○○○ 교육', { x: 0.8, y: 0.7, w: 8, h: 0.7, fontSize: 28, bold: true, color: HEX.orange });
      T(s, '교육장', { x: 0.8, y: 1.6, w: 6.5, h: 2.0, fontSize: 110, bold: true, color: 'FFFFFF' });
      T(s, '4층 이벤트홀', { x: 0.8, y: 3.8, w: 6.5, h: 1.0, fontSize: 44, color: 'C9D3DF' });
      s.addShape(pres.shapes.OVAL, { x: 7.6, y: 1.0, w: 3.6, h: 3.6, fill: { color: HEX.orange }, line: { type: 'none' } });
      s.addImage({ data: I[dir], x: 8.4, y: 1.8, w: 2.0, h: 2.0 });
      s.addImage({ path: CI + 'pns-horizontal.png', x: 0.8, y: 6.75, w: 2.4, h: 0.74 });
      T(s, `${label} 화살표 안내판 · 장소 이름만 바꿔 씁니다`, { x: 4.0, y: 6.8, w: 6.9, h: 0.6, fontSize: 14, color: HEX.mute, align: 'right' });
    }
    // 테이블 명패(가운데 접기: 윗면은 거꾸로)
    let s = pres.addSlide(); s.background = { color: 'FFFFFF' };
    s.addShape(pres.shapes.LINE, { x: 0, y: H / 2, w: W, h: 0, line: { color: 'C9CED4', width: 1, dashType: 'dash' } });
    for (const [y, rot] of [[0, 180], [H / 2, 0]]) {
      s.addShape(pres.shapes.RECTANGLE, { x: 0, y: y + (rot ? 0 : H / 2 - 0.5), w: W, h: 0.5, fill: { color: HEX.orange }, line: { type: 'none' }, rotate: 0 });
      T(s, [{ text: '○○○○ 대표', options: { fontSize: 22, color: HEX.mute, breakLine: true } }, { text: '홍 길 동', options: { fontSize: 66, bold: true, color: HEX.navy } }],
        { x: 0.8, y: y + 0.6, w: W - 1.6, h: 2.6, align: 'center', valign: 'middle', rotate: rot });
      s.addImage({ path: CI + 'pns-horizontal.png', x: W - 2.6, y: rot ? y + 0.65 : y + 3.05, w: 1.8, h: 0.55, rotate: rot });
    }
    s.addNotes('테이블 명패: 점선을 따라 반으로 접어 세웁니다. 위쪽 반은 일부러 거꾸로 되어 있어 접으면 양쪽에서 이름이 바로 보입니다. 이름은 두 곳 모두 고칩니다.');
    // 강의장 안내(와이파이·일정)
    s = pres.addSlide(); s.background = { color: 'FFFFFF' };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 4.2, h: H, fill: { color: HEX.navy }, line: { type: 'none' } });
    s.addImage({ path: CI + 'pns-horizontal-white.png', x: 0.6, y: 0.7, w: 2.6, h: 0.8 });
    T(s, '환영합니다', { x: 0.6, y: 2.6, w: 3.3, h: 1.0, fontSize: 36, bold: true, color: 'FFFFFF' });
    T(s, 'YYYY년 ○○○○ 교육', { x: 0.6, y: 3.6, w: 3.3, h: 1.2, fontSize: 18, color: HEX.orange, valign: 'top' });
    [['wifi', 'Wi-Fi', '○○○○ / ○○○○'], ['clock', '오늘 일정', '14:00 ~ 17:00 (쉬는 시간 15:20)'], ['phone', '문의', '○○○ 매니저 010-0000-0000']].forEach((r, i) => {
      const y = 1.0 + i * 2.2;
      s.addShape(pres.shapes.OVAL, { x: 4.9, y, w: 1.2, h: 1.2, fill: { color: HEX.tintO }, line: { type: 'none' } });
      s.addImage({ data: r[0] === 'phone' ? I.phoneN : I[r[0]], x: 5.18, y: y + 0.28, w: 0.64, h: 0.64 });
      T(s, r[1], { x: 6.4, y: y - 0.05, w: 4.8, h: 0.55, fontSize: 20, bold: true, color: HEX.orange });
      T(s, r[2], { x: 6.4, y: y + 0.5, w: 4.9, h: 0.8, fontSize: 21, bold: true, color: HEX.navy });
    });
    const f = PRN + '교육·행사_A4가로_안내판·명패.pptx';
    await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('wrote', f);
  }

  // ───────── A4 세로: 명찰 8칸(90×55mm) ─────────
  {
    const pres = base('A4N', 8.27, 11.69);
    pres.title = '사람과세상 명찰(A4 8칸)';
    const s = pres.addSlide(); s.background = { color: 'FFFFFF' };
    const cw = 90 / 25.4, ch = 55 / 25.4, x0 = (8.27 - cw * 2) / 2, y0 = (11.69 - ch * 4) / 2 + 0.2;
    T(s, '명찰 90×55mm · 8칸 — 칸마다 이름을 바꾸고 실선을 따라 자릅니다', { x: 0.5, y: 0.25, w: 7.3, h: 0.3, fontSize: 9, color: HEX.mute, align: 'center' });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
      const x = x0 + c * cw, y = y0 + r * ch;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w: cw, h: ch, fill: { color: 'FFFFFF' }, line: { color: 'C9CED4', width: 0.5 } });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w: cw, h: 0.42, fill: { color: [HEX.orange, HEX.green, HEX.navy][(r * 2 + c) % 3] }, line: { type: 'none' } });
      T(s, 'YYYY ○○○○ 교육', { x: x + 0.15, y, w: cw - 0.3, h: 0.42, fontSize: 10, bold: true, color: 'FFFFFF', valign: 'middle' });
      T(s, '홍길동', { x, y: y + 0.6, w: cw, h: 0.75, fontSize: 30, bold: true, color: HEX.navy, align: 'center', valign: 'middle' });
      T(s, '○○협동조합 · 대표', { x, y: y + 1.35, w: cw, h: 0.4, fontSize: 12, color: HEX.ink, align: 'center' });
      s.addImage({ path: CI + 'pns-horizontal.png', x: x + cw / 2 - 0.5, y: y + ch - 0.42, w: 1.0, h: 0.31 });
    }
    const f = PRN + '교육·행사_A4세로_명찰(8칸).pptx';
    await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('wrote', f);
  }
})();
