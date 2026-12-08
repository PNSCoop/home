/* 교육·행사: 공지사항의 모집 글(모집 기간이 있는 글)과 블로그 '활동' 글로 자동 구성합니다. 따로 입력할 것은 없습니다. */
(function () {
  var MEDIA = 'https://pnscoop.github.io/home-media/', TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), Y = TODAY.slice(0, 4);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { posts: [] }; }).catch(function () { return { posts: [] }; }); }
  function media(p) { return p ? MEDIA + String(p).replace(/^media\//, '') : ''; }
  function dday(e) { var d = Math.round((new Date(e) - new Date(TODAY)) / 864e5); return d === 0 ? '오늘 마감' : 'D-' + d; }
  function clean(t) { return String(t).replace(/^\s*\[[^\]]*\]\s*/, ''); }
  function tag(t) { var m = String(t).match(/^\s*\[([^\]]*)\]/); return m ? m[1] : '모집'; }
  Promise.all([get('../data/notice.json'), get('../data/blog.json')]).then(function (r) {
    var N = r[0].posts || [], B = (r[1].posts || []).filter(function (p) { return p.c === '활동'; });
    var open = N.filter(function (p) { return p.r && typeof p.r === 'object' && p.r.e && p.r.e >= TODAY; }).sort(function (a, b) { return a.r.e < b.r.e ? -1 : 1; });
    var yearN = B.filter(function (p) { return String(p.d).slice(0, 4) === Y; }).length;
    var st = [];
    if (yearN) st.push('<div><b>' + yearN + '</b><span>' + Y + '년 진행한 교육·행사 기록</span></div>');
    st.push('<div><b>' + B.length + '</b><span>지금까지 남긴 현장 기록</span></div>');
    st.push('<div><b>' + open.length + '</b><span>지금 신청 받는 일정</span></div>');
    document.getElementById('ev-stats').innerHTML = st.join('');
    var box = document.getElementById('ev-open');
    var cards = open.map(function (p) {
      var soon = p.r.s && p.r.s > TODAY;
      return '<a class="ev-card" href="../board/view.html?b=notice&id=' + encodeURIComponent(p.id) + '"><span class="ev-dd' + (soon ? ' soon' : '') + '">' + (soon ? '모집 예정' : dday(p.r.e)) + '</span><span class="ev-tag">' + esc(tag(p.t)) + '</span><b>' + esc(clean(p.t)) + '</b><small>신청 ' + esc((p.r.s || '').replace(/-/g, '.')) + ' ~ ' + esc(p.r.e.replace(/-/g, '.')) + '</small></a>';
    });
    if (open.length < 3) {
      var last = B[0];
      cards.push('<div class="ev-card ev-wait"><span class="ev-tag">다음 일정</span><b>' + (open.length ? '다른 일정도 준비하고 있습니다' : '다음 교육·행사를 준비하고 있습니다') + '</b><p>새 일정이 열리면 가장 먼저 이메일로 알려 드립니다.</p><a class="btn btn-main" href="../notify/">일정 알림 받기</a></div>');
      if (open.length < 2 && last) cards.push('<a class="ev-card ev-last" href="../board/view.html?b=blog&id=' + encodeURIComponent(last.id) + '">' + (last.th ? '<img src="' + esc(media(last.th)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '<span class="ev-tag">가장 최근 행사 · ' + esc(String(last.d).replace(/-/g, '.')) + '</span><b>' + esc(last.t) + '</b></a>');
    }
    box.innerHTML = cards.join('');
    var past = document.getElementById('ev-past'), more = document.getElementById('ev-more'), shown = 0, P = B.filter(function (p) { return p.th; });
    function show(n) {
      past.insertAdjacentHTML('beforeend', P.slice(shown, shown + n).map(function (p) {
        return '<a class="ev-ph" href="../board/view.html?b=blog&id=' + encodeURIComponent(p.id) + '"><span class="ev-img">' + (p.th ? '<img src="' + esc(media(p.th)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span><time>' + esc(String(p.d).replace(/-/g, '.')) + '</time><b>' + esc(p.t) + '</b></a>';
      }).join(''));
      shown += n; more.hidden = shown >= P.length;
    }
    show(9); more.onclick = function () { show(9); };
  });
})();
