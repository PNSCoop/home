/* 메인 화면: 최신 월간 리포트를 짧게 (요약·숫자·사진 3장·다음 달 일정·지난 리포트 바로가기) */
(function () {
  var box = document.getElementById('mh'), sec = document.getElementById('monthly'); if (!box) return;
  var MEDIA = 'https://pnscoop.github.io/home-media/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function mon(m) { return (+m.slice(5)) + '월'; }
  get('data/reports/index.json').then(function (idx) {
    if (!idx.length) return;
    var top = idx[0];
    return get('data/reports/' + top.m + '.json').then(function (R) {
      var K = R.ko, acts = K.done.filter(function (x) { return x.kind === 'activity'; }), n = top.n || {};
      var pics = acts.filter(function (x) { return x.th; }).slice(0, 3);
      var stats = [['교육·행사', n.activity], ['모집 공고', n.call], ['언론 보도', n.press]].filter(function (x) { return x[1]; });
      document.getElementById('mh-title').textContent = top.m.slice(0, 4) + '년 ' + mon(top.m) + ' 사람과세상';
      box.innerHTML = '<div class="mh-l"><p class="mh-sum">' + esc(K.summary) + '</p>' +
        (stats.length ? '<div class="mh-stats">' + stats.map(function (x) { return '<div><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' : '') +
        (K.next.length ? '<div class="mh-next"><span class="ev-tag">' + mon(new Date(Date.UTC(+top.m.slice(0, 4), +top.m.slice(5), 1)).toISOString().slice(0, 7)) + ' 계획</span><ul>' + K.next.slice(0, 3).map(function (x) { return '<li><a href="board/view.html?b=' + esc(x.b) + '&id=' + encodeURIComponent(x.id || '') + '">' + esc(x.t) + '</a></li>'; }).join('') + '</ul></div>' : '') +
        (idx.length > 1 ? '<div class="mh-past"><span>지난 리포트</span>' + idx.slice(1, 7).map(function (x) { return '<a href="report/?m=' + x.m + '">' + mon(x.m) + '</a>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="mh-pics">' + pics.map(function (x) { return '<a class="ev-ph" href="board/view.html?b=blog&id=' + encodeURIComponent(x.id) + '"><span class="ev-img"><img src="' + esc(MEDIA + String(x.th).replace(/^media\//, '')) + '" alt="" loading="lazy" onerror="this.remove()"></span><time>' + esc(String(x.d).slice(5).replace('-', '.')) + '</time><b>' + esc(x.t) + '</b></a>'; }).join('') + '</div>';
      sec.hidden = false;
    });
  }).catch(function () {});
})();
