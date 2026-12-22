/* 전문가 풀 등록: 전문분야 2단계 고르기 (1단계 최대 3개, 세부분야는 여러 개) */
window.PNS_POOL_FIELDS = [
  ['경영·전략', ['사업계획·비즈니스모델', '경영진단·컨설팅', '조직·인사관리', '스케일업·사업 확장', '협동조합 설립·운영', '사회적기업 경영 전반']],
  ['마케팅·홍보', ['브랜딩', 'SNS 마케팅', '콘텐츠·영상 제작', '온라인 쇼핑몰·라이브커머스', '언론홍보·PR', '시장조사·고객분석', '퍼포먼스(광고) 마케팅']],
  ['디자인', ['브랜드·CI·BI', '제품·패키지 디자인', '웹·앱 UX/UI', '편집·인쇄물', '공간·전시 디자인']],
  ['판로·유통', ['공공조달·우선구매', 'B2B 영업·기업 판로', '유통채널 입점', '수출·해외 판로', '온라인 판로']],
  ['재무·회계·세무', ['회계·결산', '세무 신고·절세', '재무관리·자금계획', '정부지원사업 회계·정산', '원가·가격 책정']],
  ['법무·노무', ['법인 설립·정관', '계약·법률 자문', '지식재산권(특허·상표)', '노무·인사규정', '급여·4대보험', '개인정보·컴플라이언스']],
  ['투자·금융', ['임팩트투자 유치', 'IR·피칭', '정책자금·융자', '크라우드펀딩', '사회적금융']],
  ['IT·디지털', ['홈페이지·앱 개발', '데이터 분석·AI 활용', '업무 디지털화(협업툴·ERP)', '정보보안', '디지털 전환 전략']],
  ['사회적가치·ESG', ['사회적가치(SVI) 측정', '임팩트 측정·보고서', 'ESG 경영·공시', '사회적기업 인증·지정 준비', '사회공헌·CSR 연계']],
  ['생산·기술', ['제품 개발·R&D', '생산·품질관리', '식품 위생·HACCP', '제품 인증(KC·친환경 등)', '스마트공장·공정개선']],
  ['업종 현장', ['돌봄·사회서비스', '교육', '문화·예술', '환경·자원순환', '농식품·로컬푸드', '관광·여행', '도시재생·주거', '청년·취업 지원']],
  ['교육·코칭', ['창업교육 강의', '리더십·조직 코칭', '퍼실리테이션·워크숍', '멘토링 방법론']]
];
(function () {
  var box = document.getElementById('pool-fields'); if (!box) return;
  var F = window.PNS_POOL_FIELDS, MAX = 3;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  box.innerHTML = '<div class="pool-top opts">' + F.map(function (f, i) { return '<label><input type="checkbox" name="f1" value="' + esc(f[0]) + '" data-i="' + i + '">' + esc(f[0]) + '</label>'; }).join('') + '</div>' +
    '<p class="hint" id="pool-cnt">전문분야를 최대 3개까지 고르세요. 고르면 세부 분야가 나옵니다.</p>' +
    F.map(function (f, i) { return '<div class="pool-sub" data-sub="' + i + '" hidden><b>' + esc(f[0]) + ' <small>세부 분야 (여러 개 가능)</small></b><div class="opts">' + f[1].map(function (s) { return '<label><input type="checkbox" name="f2" value="' + esc(f[0] + ' > ' + s) + '">' + esc(s) + '</label>'; }).join('') + '<label class="pool-etc"><span>기타</span><input type="text" name="f2etc|' + esc(f[0]) + '" maxlength="60" placeholder="직접 적기"></label></div></div>'; }).join('');
  var tops = box.querySelectorAll('input[name=f1]'), cnt = document.getElementById('pool-cnt');
  function sync() {
    var n = 0; tops.forEach(function (t) { if (t.checked) n++; });
    tops.forEach(function (t) { t.disabled = !t.checked && n >= MAX; t.parentNode.classList.toggle('dis', t.disabled); var sub = box.querySelector('[data-sub="' + t.getAttribute('data-i') + '"]'); sub.hidden = !t.checked; if (!t.checked) sub.querySelectorAll('input').forEach(function (x) { if (x.type === 'checkbox') x.checked = false; else x.value = ''; }); });
    cnt.textContent = n ? n + '개 골랐습니다' + (n >= MAX ? ' (최대 3개)' : ' · 최대 3개') + '. 각 분야의 세부 분야를 하나 이상 골라 주세요.' : '전문분야를 최대 3개까지 고르세요. 고르면 세부 분야가 나옵니다.';
  }
  tops.forEach(function (t) { t.addEventListener('change', sync); });
  var form = box.closest('form');
  form.addEventListener('submit', function (e) {
    var bad = null, n = 0;
    tops.forEach(function (t) { if (!t.checked) return; n++; var i = t.getAttribute('data-i'), sub = box.querySelector('[data-sub="' + i + '"]'); var any = [].some.call(sub.querySelectorAll('input[type=checkbox]'), function (x) { return x.checked; }) || sub.querySelector('input[type=text]').value.trim(); if (!any && !bad) bad = t.value; });
    var msg = form.querySelector('.msg');
    if (!n || bad) { e.preventDefault(); e.stopImmediatePropagation(); msg.className = 'msg err'; msg.textContent = !n ? '전문분야를 하나 이상 골라 주세요.' : '"' + bad + '"의 세부 분야를 하나 이상 골라 주세요.'; box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }, true);
  sync();
})();

/* 서명 칸: 손가락·마우스로 그린 서명을 PNG(투명 바탕)로 hidden input "sign"에 담음 */
(function () {
  document.querySelectorAll('.sign-pad').forEach(function (pad) {
    var cv = pad.querySelector('canvas'), ctx = cv.getContext('2d'), f = pad.closest('form'), out = f && f.querySelector('[name=sign]'), drawing = false, has = false, last = null;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); drawing = true; last = pt(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(last.x, last.y, 1.5, 0, 7); ctx.fill(); });
    cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; has = true; });
    function end() { if (!drawing) return; drawing = false; if (has && out) out.value = cv.toDataURL('image/png'); }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
    pad.querySelector('.sign-clear').addEventListener('click', function () { ctx.clearRect(0, 0, cv.width, cv.height); has = false; if (out) out.value = ''; });
    if (f) f.addEventListener('submit', function (e) { if (out && out.value) return; e.preventDefault(); e.stopImmediatePropagation(); var m = f.querySelector('.msg'); m.className = 'msg err'; m.textContent = '서명 칸에 서명해 주세요.'; pad.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, true);
  });
  /* 증빙서류: 합쳐서 15MB 이하 */
  document.querySelectorAll('input[name=proof]').forEach(function (inp) {
    inp.addEventListener('change', function () { var t = 0; for (var i = 0; i < inp.files.length; i++) t += inp.files[i].size; if (t > 15 * 1024 * 1024 || inp.files.length > 5) { alert('증빙서류는 5개, 합쳐서 15MB 이하로 올려 주세요.'); inp.value = ''; } });
  });
})();
