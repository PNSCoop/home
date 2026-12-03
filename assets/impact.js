/* 임팩트 페이지: data/impact.json을 읽어 누적(기본)·연도별 결과→성과 숫자를 보여 줌 */
(function () {
  var box = document.getElementById('imp-kpi'); if (!box) return;
  var root = box.getAttribute('data-root') || '../../';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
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
      var sub = sel === 'all' ? used.slice().sort().join('·') + (used.length > 1 ? ' 합계' : '') : (m.note || '');
      return '<div class="kp-t"><span>' + esc(m.label) + '</span><b>' + fmt(val, m.dec) + '<small>' + esc(m.unit) + '</small></b><small>' + esc(sub) + '</small></div>';
    }
    function draw(sel) {
      var out = M.filter(function (m) { return m.g === 'out'; }), res = M.filter(function (m) { return m.g === 'res'; });
      box.innerHTML = '<div class="oo"><div class="col out"><h3><i>결과</i>우리가 한 일</h3><p class="d">지원 활동의 양 (Output)</p><div class="kp-g">' + out.map(function (m) { return tile(m, sel); }).join('') + '</div></div>' +
        '<div class="arrow" aria-hidden="true">→</div>' +
        '<div class="col res"><h3><i>성과</i>만들어진 변화</h3><p class="d">기업에 생긴 변화 (Outcome)</p><div class="kp-g">' + res.map(function (m) { return tile(m, sel); }).join('') + '</div></div></div>' +
        '<p class="imp-src">' + (sel === 'all' ? '누적: ' + years.slice().sort().join('·') + '년 보고서에 기록된 값을 더했습니다. 해마다 기록 항목이 달라 항목별로 더해진 연도가 다릅니다.' : '출처: ' + esc(Y[sel].src || sel + '년 보고서')) + ' 멘토링 시간은 회당 2시간으로 환산했습니다.</p>';
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      draw(b.getAttribute('data-y'));
    });
    draw('all');
  }).catch(function () { box.innerHTML = '<p class="muted">숫자를 불러오지 못했습니다.</p>'; });
})();
