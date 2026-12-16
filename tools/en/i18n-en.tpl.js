/* 영문 페이지 번역기 — tools/en/build.py 가 만든다. 직접 고치지 말고 tools/en/ko2en.json · js2en.json 을 고친 뒤 build.py 를 다시 돌린다. */
(function () {
  var D = __DICT__;
  var HAN = /[가-힣]/;
  var EDGE_L = /^[\s·:→←|()\[\]\-–—,.\/★•※"“”'‘’]+/, EDGE_R = /[\s·:→←|()\[\]\-–—,.\/★•※"“”'‘’]+$/;
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function look(s) { return Object.prototype.hasOwnProperty.call(D, s) ? D[s] : null; }
  var EDGE2_L = /^[\s·:→←|()\[\]\-–—,.\/★•※]+/, EDGE2_R = /[\s·:→←|()\[\]\-–—,.\/★•※]+$/;
  function strip(s, L, Rx) { var l = (s.match(L) || [''])[0], r = (s.slice(l.length).match(Rx) || [''])[0]; return [l, s.slice(l.length, s.length - r.length), r]; }
  function hit(s) {
    var v = look(s.trim()); if (v !== null) { var a = strip(s, /^\s+/, /\s+$/); return a[0] + v + a[2]; }
    var A = [strip(s, EDGE2_L, EDGE2_R), strip(s, EDGE_L, EDGE_R)];
    for (var i = 0; i < A.length; i++) { if (A[i][1] && (v = look(A[i][1])) !== null) return A[i][0] + v + A[i][2]; }
    return null;
  }
  function core(s) {
    var h = hit(s); if (h !== null) return h;
    var a = strip(s, EDGE_L, EDGE_R); if (!a[1]) return null;
    var v = rule(a[1]); return v === null ? null : a[0] + v + a[2];
  }
  function seg(c, sep) {
    var P = c.split(sep); if (P.length < 2) return null;
    var out = [], i = 0, changed = false;
    while (i < P.length) {
      var done = false;
      for (var j = P.length; j > i + 1; j--) { var h = hit(P.slice(i, j).join(sep)); if (h !== null) { out.push(h); i = j; done = changed = true; break; } }
      if (!done) { var t = T(P[i]); if (t !== P[i]) changed = true; out.push(t); i++; }
    }
    return changed ? out.join(sep) : null;
  }
  function T(s) { if (!s || !HAN.test(s)) return s; var r = core(s); return r === null ? s : r; }
  function sub(s) { var x = T(s); return x; }
  var R = [
    [/^(\d[\d,]*)팀$/, function (m) { return m[1] + ' teams'; }],
    [/^(\d[\d,]*)팀 · (.+)$/, function (m) { return m[1] + ' teams · ' + sub(m[2]); }],
    [/^(.+?) (\d[\d,]*)$/, function (m) { var v = look(m[1]); return v === null ? null : v + ' ' + m[2]; }],
    [/^(.+?) (\d[\d,]*)곳$/, function (m) { var v = T(m[1]); return v === m[1] ? null : v + ' (' + m[2] + ')'; }],
    [/^누적: ([\d~]+)년 보고서에 기록된 값을 더했습니다\. (.+)$/, function (m) { return 'Cumulative: values recorded in the ' + m[1] + ' reports were added up. ' + T(m[2]); }],
    [/^출처: (.+)$/, function (m) { return 'Source: ' + T(m[1]); }],
    [/^(\d{4})년 보고서$/, function (m) { return m[1] + ' report'; }],
    [/^(.+) 목록$/, function (m) { var v = look(m[1]); return v === null ? null : 'Back to ' + v; }],
    [/^찾은 글 ([\d,]+)개$/, function (m) { return m[1] + ' found'; }],
    [/^전체 ([\d,]+)개$/, function (m) { return m[1] + ' posts'; }],
    [/^(\d{4})년 \(옛 블로그에서 옮긴 글\)?$/, function (m) { return m[1] + ' (moved from the old blog)'; }],
    [/^(\d{1,2})월$/, function (m) { return MON[+m[1] - 1]; }],
    [/^(\d{1,2})월 리포트 읽기$/, function (m) { return 'Read the ' + MON[+m[1] - 1] + ' report'; }],
    [/^(\d{1,2})월 계획$/, function (m) { return MON[+m[1] - 1] + ' plan'; }],
    [/^(\d{4})년 (\d{1,2})월$/, function (m) { return MON[+m[2] - 1] + ' ' + m[1]; }],
    [/^(\d{4})년$/, function (m) { return m[1]; }],
    [/^(\d{4})년 진행한 교육·행사 기록$/, function (m) { return m[1] + ' education and event records'; }],
    [/^(?:영상 )?(\d+)개 더 보기$/, function (m) { return m[1] + ' more'; }],
    [/^약 (\d{4})년 · YouTube에서 보기 ↗$/, function (m) { return 'c. ' + m[1] + ' · Watch on YouTube ↗'; }],
    [/^(.+) · 약 (\d{4})년$/, function (m) { return sub(m[1]) + ' · c. ' + m[2]; }],
    [/^(.+) \(YouTube 새 창\)$/, function (m) { return m[1] + ' (opens YouTube in a new window)'; }],
    [/^(\d+) \/ (\d+): (.+)$/, function (m) { return m[1] + ' / ' + m[2] + ': ' + sub(m[3]); }],
    [/^(\d{2}\.\d{2}) ~ (\d{2}\.\d{2}) 마감$/, function (m) { return m[1] + ' – ' + m[2] + ' (closing)'; }],
    [/^신청 ([\d.]+) ~ ([\d.]+)$/, function (m) { return 'Apply ' + m[1] + ' – ' + m[2]; }],
    [/^([\d.]+)까지$/, function (m) { return 'until ' + m[1]; }],
    [/^([\d.]+) 마감$/, function (m) { return 'Closes ' + m[1]; }],
    [/^남은 질문 (\d+)개$/, function (m) { return m[1] + ' questions left'; }],
    [/^(\d+)개 찾음$/, function (m) { return m[1] + ' found'; }],
    [/^(\d+)개 골랐습니다 \(최대 3개\)$/, function (m) { return m[1] + ' selected (up to 3)'; }],
    [/^(\d+)점$/, function (m) { return m[1] + ' pts'; }],
    [/^(\d+)주차$/, function (m) { return 'Week ' + m[1]; }],
    [/^(.+) · (\d+)점$/, function (m) { var v = look(m[1]); return v === null ? null : v + ' · ' + m[2] + ' pts'; }],
    [/^3\. (\d+)주 실행 로드맵$/, function (m) { return '3. ' + m[1] + '-week action roadmap'; }],
    [/^S→M→I→L→E 순서로, 한 주에 (\d+)가지씩 · 할 일 (\d+)개$/, function (m) { return 'In S→M→I→L→E order, ' + m[1] + ' a week · ' + m[2] + ' tasks'; }],
    [/^강점은 (.+)이고, (.+)$/, function (m) { return 'Your strengths are ' + list(m[1]) + ', and ' + sub(m[2]).replace(/^T/, 't'); }],
    [/^아직 뚜렷한 강점 영역은 없지만 (.+)$/, function (m) { return "You don't have a clear strength yet, but " + sub(m[1]).replace(/^T/, 't'); }],
    [/^가장 먼저 채울 곳은 (.+)이에요\.?$/, function (m) { return 'The first areas to fill are ' + list(m[1]) + '.'; }],
    [/^관련 사업 (\d+)건$/, function (m) { return m[1] + ' related programs'; }],
    [/^(\d{4}) 보고서$/, function (m) { return m[1] + ' report'; }],
    [/^(\d{4}) 지원 당시 값$/, function (m) { return 'Value at time of support, ' + m[1]; }],
    [/^(\d{4}) 보고서에 없는 항목$/, function (m) { return 'Not in the ' + m[1] + ' report'; }],
    [/^([\d·~]+) 합계$/, function (m) { return m[1] + ' total'; }],
    [/^([\d·~]+) · 지원 당시 합계$/, function (m) { return m[1] + ' · total at time of support'; }],
    [/^([\d·~]+) · 지원 당시 값$/, function (m) { return m[1] + ' · value at time of support'; }],
    [/^(\d+)팀 · 사회적기업 창업지원사업 \(진행 중\)$/, function (m) { return m[1] + ' teams · Social enterprise startup support program (in progress)'; }],
    [/^(\d+)팀 · (.+)$/, function (m) { return m[1] + ' teams · ' + sub(m[2]); }],
    [/^(\d{4})년 창업팀 명단은 정리 중입니다\.?$/, function (m) { return 'The ' + m[1] + ' startup team list is being compiled.'; }],
    [/^직원 (\d+)명이 있어요$/, function (m) { return 'You have ' + m[1] + ' employee(s)'; }],
    [/^직원 수와 그중 어려운 분들의 수를 확인해 주세요\. 직원의 (\d+)% 이상이 어려운 분들이어야 해요$/, function (m) { return 'Please check the number of employees and how many face barriers. At least ' + m[1] + '% of employees must face barriers to employment'; }],
    [/^직원 (\d+)명 중 (\d+)명\((\d+)%\)이에요$/, function (m) { return m[2] + ' of ' + m[1] + ' employees (' + m[3] + '%)'; }],
    [/^직원의 (\d+)% 이상(?:, 직원 (\d+)명 이상)?이어야 해요$/, function (m) { return 'At least ' + m[1] + '% of employees' + (m[2] ? ' and at least ' + m[2] + ' employees' : '') + ' are required'; }],
    [/^더 준비할 것이 (\d+)개 있어요 \(확인할 것 (\d+)개\)?$/, function (m) { return m[1] + ' item(s) still to prepare (' + m[2] + ' to check'; }],
    [/^(.+) 자가진단 결과$/, function (m) { var v = look(m[1]); return v === null ? null : v + ' self-check results'; }],
    [/^(충족|부족|확인 필요) (\d+)$/, function (m) { return look(m[1]) + ' ' + m[2]; }],
    [/^이 결과는 입력하신 답으로 만든 참고용 진단입니다\. 실제 (.+)은 공고와 서류 검토·현장실사·심사로 정해지며, 지역\(지자체\)·부처 공고마다 세부 조건이 다를 수 있습니다\. 근거: (.+)$/, function (m) { var v = look(m[1]) || m[1]; return 'This result is a reference check based on your answers. Actual ' + v.toLowerCase() + ' is decided by the call, document review, site visit and evaluation, and details may differ for each local government or ministry call. Sources: Social Enterprise Promotion Act and Enforcement Decree, 2026 social enterprise certification and designation training materials, 2026 pre-social enterprise designation call'; }],
    [/^더 준비할 것이 (\d+)개 있어요$/, function (m) { return m[1] + ' item(s) still to prepare'; }],
    [/^확인할 것이 (\d+)개 있어요$/, function (m) { return m[1] + ' item(s) to check'; }],
    [/^대부분 갖췄어요\. (\d+)개만 더 확인해 보세요$/, function (m) { return 'You have most of it. Just ' + m[1] + ' more to check'; }],
    [/^(\d+)\. (.+)$/, function (m) { var v = T(m[2]); return v === m[2] ? null : m[1] + '. ' + v; }]
  ];
  function list(s) { return s.split(', ').map(function (x) { return T(x); }).join(', '); }
  function rule(c) {
    for (var i = 0; i < R.length; i++) { var m = c.match(R[i][0]); if (m) { var v = R[i][1](m); if (v !== null && v !== undefined) return v; } }
    var x = seg(c, ' · '); if (x !== null) return x;
    x = seg(c, ': '); if (x !== null) return x;
    x = seg(c, ', '); if (x !== null) return x;
    var parts = c.split(/(?<=[.!?。])\s+/);
    if (parts.length > 1) { var out = parts.map(function (p) { return T(p); }); if (out.some(function (y, i) { return y !== parts[i]; })) return out.join(' '); }
    return null;
  }
  window.pnsT = T;
  var ATTR = ['placeholder', 'title', 'alt', 'aria-label', 'data-done', 'data-done-sub', 'data-fold', 'label', 'content'];
  function skip(el) { return !el || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(el.nodeName) || (el.closest && el.closest('[data-no-tr],.bd-body,.ins-body,.pv-body')); }
  function doText(n) { var v = n.nodeValue; if (!HAN.test(v) || skip(n.parentElement)) return; var t = T(v); if (t !== v) n.nodeValue = t; }
  function doEl(el) {
    if (skip(el)) return;
    for (var i = 0; i < ATTR.length; i++) { var a = el.getAttribute(ATTR[i]); if (a && HAN.test(a)) { if (ATTR[i] === 'content' && el.nodeName !== 'META') continue; var t = T(a); if (t !== a) el.setAttribute(ATTR[i], t); } }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doEl(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }
  function doTitle() { var t = document.title; if (HAN.test(t)) { var parts = t.split(' | ').map(T); var n = parts.join(' | '); if (n !== t) document.title = n; } }
  function start() {
    walk(document.body); doTitle();
    var tt = document.querySelector('title'); if (tt) new MutationObserver(doTitle).observe(tt, { childList: true, characterData: true, subtree: true });
    new MutationObserver(function (L) {
      L.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doEl(m.target);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
