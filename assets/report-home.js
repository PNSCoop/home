/* 메인 화면: 최신 월간 리포트를 한 장의 카드로 (대표 사진 · 숫자 · 주요 활동 3개 · 다음 달 계획) */
(function () {
  var box = document.getElementById('mh'), sec = document.getElementById('monthly'); if (!box) return;
  var MEDIA = 'https://pnscoop.github.io/home-media/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function mon(m) { return (+m.slice(5)) + '월'; }
  function md(d) { return String(d || '').slice(5).replace('-', '.'); }
  get('/data/reports/index.json').then(function (idx) {
    if (!idx.length) return;
    var top = idx[0], nm = new Date(Date.UTC(+top.m.slice(0, 4), +top.m.slice(5), 1)).toISOString().slice(0, 7);
    return get('/data/reports/' + top.m + '.json').then(function (R) {
      var K = R.ko, n = top.n || {}, acts = K.done.filter(function (x) { return x.kind === 'activity'; });
      var cover = (acts.filter(function (x) { return x.th; })[0] || {}).th || top.th;
      var stats = [['교육·행사', n.activity], ['모집 공고', n.call], ['언론 보도', n.press]].filter(function (x) { return x[1]; });
      if (K.next.length) stats.push([mon(nm) + ' 계획', K.next.length]);
      box.innerHTML =
        '<a class="mh-cover" href="report/?m=' + top.m + '">' + (cover ? '<img src="' + esc(MEDIA + String(cover).replace(/^media\//, '')) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '<span><small>' + top.m.slice(0, 4) + '</small>' + mon(top.m) + '</span></a>' +
        '<div class="mh-body">' +
          '<div class="mh-stats">' + stats.map(function (x) { return '<div><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
          (acts.length ? '<h3>주요 활동</h3><ul class="mh-list">' + acts.slice(0, 3).map(function (x) { return '<li><time>' + md(x.d) + '</time><a href="board/view.html?b=blog&id=' + encodeURIComponent(x.id) + '">' + esc(x.t) + '</a></li>'; }).join('') + '</ul>' : '') +
          (K.next.length ? '<h3>' + mon(nm) + ' 계획</h3><ul class="mh-list">' + K.next.slice(0, 2).map(function (x) { return '<li><time>' + (x.when ? md(String(x.when).split('~').pop()) + '까지' : '') + '</time><a href="board/view.html?b=' + esc(x.b) + '&id=' + encodeURIComponent(x.id || '') + '">' + esc(String(x.t).replace(/^\s*\[[^\]]*\]\s*/, '')) + '</a></li>'; }).join('') + '</ul>' : '') +
          '<div class="mh-foot"><a class="btn btn-main" href="report/?m=' + top.m + '">' + mon(top.m) + ' 리포트 읽기</a>' + (idx.length > 1 ? '<span class="mh-past">' + idx.slice(1, 5).map(function (x) { return '<a href="report/?m=' + x.m + '">' + mon(x.m) + '</a>'; }).join('') + '</span>' : '') + '</div>' +
        '</div>';
      sec.hidden = false;
    });
  }).catch(function () {});
})();
