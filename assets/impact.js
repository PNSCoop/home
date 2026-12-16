/* 임팩트 페이지: data/impact.json을 읽어 누적(기본)·연도별 결과→성과 숫자를 보여 줌 */
(function () {
  var box = document.getElementById('imp-kpi'); if (!box) return;
  var root = box.getAttribute('data-root') || '../../';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rng(a) { a = a.map(Number).sort(); var out = [], s = a[0], p = a[0]; for (var i = 1; i <= a.length; i++) { if (a[i] === p + 1) { p = a[i]; continue; } out.push(s === p ? '' + s : s + (p - s > 1 ? '~' : '·') + p); s = p = a[i]; } return out.join('·'); }
  function fmt(v, d) { return Number(v).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  fetch(root + 'data/impact.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (D) {
    var M = D.metrics || [], Y = D.years || {};
    var years = Object.keys(Y).sort().reverse();
    var tabs = document.getElementById('imp-tabs');
    tabs.innerHTML = '<button type="button" data-y="all" aria-pressed="true">누적</button>' + years.map(function (y) { return '<button type="button" data-y="' + y + '" aria-pressed="false">' + esc(Y[y].tab || y) + '</button>'; }).join('');
    function tile(m, sel) {
      var val = null, used = [];
      if (sel === 'all') { years.forEach(function (y) { var v = Y[y][m.k]; if (typeof v === 'number') { val = (val || 0) + v; used.push(y); } }); }
      else { var v = Y[sel][m.k]; if (typeof v === 'number') { val = v; used.push(sel); } }
      if (val === null) return '<div class="kp-t none"><span>' + esc(m.label) + '</span><b>자료 없음</b><small>' + (sel === 'all' ? '' : sel + '년 보고서에 없는 항목') + '</small></div>';
      var sub = sel === 'all' ? (m.g === 'res' ? rng(used) + ' · 지원 당시 ' + (used.length > 1 ? '합계' : '값') : rng(used) + (used.length > 1 ? ' 합계' : '')) : (m.g === 'res' ? sel + '년 지원 당시 값' : (m.note || ''));
      return '<div class="kp-t"><span>' + esc(m.label) + '</span><b>' + fmt(val, m.dec) + '<small>' + esc(m.unit) + '</small></b><small>' + esc(sub) + '</small>' + (m.hint && sel === 'all' ? '<small class="kp-hint">' + esc(m.hint) + '</small>' : '') + '</div>';
    }
    function draw(sel) {
      var out = M.filter(function (m) { return m.g === 'out'; }), res = M.filter(function (m) { return m.g === 'res'; });
      box.innerHTML = '<div class="oo"><div class="col out"><h3><i>결과</i>우리가 한 일</h3><p class="d">지원 활동의 양 (Output)</p><div class="kp-g">' + out.map(function (m) { return tile(m, sel); }).join('') + '</div></div>' +
        '<div class="arrow" aria-hidden="true">→</div>' +
        '<div class="col res"><h3><i>성과</i>만들어진 변화</h3><p class="d">기업에 생긴 변화 (Outcome)</p><div class="kp-g">' + res.map(function (m) { return tile(m, sel); }).join('') + '</div></div></div>' +
        '<p class="imp-src">' + (sel === 'all' ? '누적: ' + rng(years) + '년 보고서에 기록된 값을 더했습니다. 해마다 기록 항목이 달라 항목별로 더해진 연도가 다릅니다. 성과(매출·고용 등)는 지원한 해 보고서에 적힌 그해 값이며, 이후 성장분은 들어 있지 않습니다.' : '출처: ' + esc(Y[sel].src || sel + '년 보고서')) + ' <b>각 사업 보고서를 AI로 모아 정리한 숫자라 빠진 자료가 많으며, 확인되는 대로 바뀔 수 있습니다.</b></p>';
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      draw(b.getAttribute('data-y'));
    });
    draw('all');
  }).catch(function () { box.innerHTML = '<p class="muted">숫자를 불러오지 못했습니다.</p>'; });
})();
/* 8단계: 원을 누르면 해당 카드만 강조 */
(function () {
  var cyc = document.querySelector('.imp .cyc'); if (!cyc) return;
  var nodes = [].slice.call(cyc.querySelectorAll('.nd')), cards = [].slice.call(cyc.querySelectorAll('.stg .card')), all = cyc.querySelector('.cyc-all'), cur = null;
  var det = cyc.querySelector('#stg-detail'), REP = null;
  if (det && cyc.querySelector('.stg')) cyc.querySelector('.stg').appendChild(det); /* 고른 단계 바로 아래에 관련 사업 */
  var root = (document.getElementById('imp-kpi') || {}).getAttribute ? document.getElementById('imp-kpi').getAttribute('data-root') || '../' : '../';
  fetch(root + 'data/impact.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { REP = d.reports || []; if (cur) detail(cur); }).catch(function () {});
  function e2(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function TR(x) { return window.pnsT ? window.pnsT(x) : x; }
  function detail(i) {
    if (!det) return;
    if (!i || !REP) { det.hidden = true; det.innerHTML = ''; return; }
    var G = {}, L = [];
    REP.forEach(function (r) {
      if (!r.st || !r.st[i]) return;
      var b = String(r.biz).replace(/\s*\((멘토링|기관)[^)]*\)\s*$/, ''), k = r.y + '|' + b; /* 같은 해 같은 사업은 한 줄로 */
      if (!G[k]) { G[k] = { y: r.y, biz: b, t: [] }; L.push(G[k]); }
      if (G[k].t.indexOf(r.st[i]) < 0) G[k].t.push(r.st[i]);
    });
    L.sort(function (a, b) { return b.y - a.y; });
    var card = cyc.querySelector('.stg .card[data-i="' + i + '"] h4');
    det.innerHTML = '<h3><b>' + i + '</b> ' + e2(card ? card.textContent : '') + ' <small>관련 사업 ' + L.length + '건</small></h3>' +
      (L.length ? '<ul>' + L.map(function (r) { return '<li><span class="y">' + e2(r.y) + '</span><span class="b">' + e2(r.biz) + '</span><span class="t">' + e2(r.t.map(TR).join(' · ')) + '</span></li>'; }).join('') + '</ul>' : '<p>아직 정리된 사업이 없습니다.</p>');
    det.hidden = false;
  }
  function pick(i) {
    cur = (i === cur) ? null : i;
    detail(cur);
    cyc.classList.toggle('focus', !!cur);
    nodes.forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-i') === cur); n.setAttribute('aria-pressed', n.getAttribute('data-i') === cur); });
    cards.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-i') === cur); });
    if (all) all.hidden = !cur;
    if (cur && window.matchMedia('(max-width:860px)').matches) { var c = cyc.querySelector('.stg .card[data-i="' + cur + '"]'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  nodes.concat(cards).forEach(function (el) {
    el.addEventListener('click', function () { pick(el.getAttribute('data-i')); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el.getAttribute('data-i')); } });
  });
  if (all) all.addEventListener('click', function () { pick(cur); });
  nodes.forEach(function (n, k) { n.style.transitionDelay = (k * 70) + 'ms'; });
  function show() { cyc.classList.add('in'); setTimeout(function () { nodes.forEach(function (n) { n.style.transitionDelay = ''; }); }, 900); }
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { show(); io.disconnect(); } }, { threshold: .25 }); io.observe(cyc); } else show();
})();
