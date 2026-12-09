/* 월간 리포트 보기 (한글 report/ · 영문 en/report/) — data/reports/index.json, data/reports/YYYY-MM.json */
(function () {
  var EN = document.documentElement.lang === 'en', ROOT = EN ? '../../' : '../';
  var MEDIA = 'https://pnscoop.github.io/home-media/';
  var T = EN ? { done: 'Last month’s activities', next: 'Plans for this month', none: 'No report has been published yet.', kinds: { activity: 'Event', call: 'Open call', press: 'In the news', newsletter: 'Newsletter', plan: 'Plan' }, more: 'Read more', note: 'A note from us', past: 'Past reports', mon: function (m) { return new Date(m + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }, empty: 'Nothing listed.' }
    : { done: '지난달 활동', next: '이번 달 계획', none: '아직 공개된 리포트가 없습니다.', kinds: { activity: '교육·행사', call: '모집', press: '언론 보도', newsletter: '뉴스레터', plan: '계획' }, more: '자세히', note: '전하는 말', past: '지난 리포트', mon: function (m) { return m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월'; }, empty: '등록된 항목이 없습니다.' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function link(x) { return x.b && x.id ? ROOT + 'board/view.html?b=' + x.b + '&id=' + encodeURIComponent(x.id) : ''; }
  function when(x) { if (x.d) return x.d.slice(5).replace('-', '.'); if (!x.when) return ''; return x.when.replace(/(\d{4})-(\d\d)-(\d\d)/g, function (a, y, m, d) { return (+m) + '.' + (+d); }); }
  var main = document.getElementById('rp-main');
  get(ROOT + 'data/reports/index.json').catch(function () { return []; }).then(function (idx) {
    if (!idx.length) { main.innerHTML = '<p class="ev-empty">' + T.none + '</p>'; return; }
    var q = new URLSearchParams(location.search).get('m'), m = idx.some(function (x) { return x.m === q; }) ? q : idx[0].m;
    var others = idx.filter(function (x) { return x.m !== m; });
    document.getElementById('rp-months').innerHTML = m !== idx[0].m ? '<a href="./">' + (EN ? '← Latest report' : '← 최신 리포트') + '</a>' : '';
    return get(ROOT + 'data/reports/' + m + '.json').then(function (R) {
      var L = EN ? R.en : R.ko;
      document.getElementById('rp-title').textContent = L.title;
      document.getElementById('rp-sum').textContent = L.summary;
      document.title = L.title + (EN ? ' · People & Society' : ' · 사회적협동조합 사람과세상');
      var acts = L.done.filter(function (x) { return x.kind === 'activity'; }), rest = L.done.filter(function (x) { return x.kind !== 'activity'; });
      var item = function (x) { var u = link(x); return '<li class="rp-li"><time>' + esc(when(x)) + '</time><span class="ev-tag">' + esc(T.kinds[x.kind] || '') + '</span>' + (u ? '<a href="' + u + '">' + esc(x.t) + '</a>' : '<span>' + esc(x.t) + '</span>') + '</li>'; };
      main.innerHTML =
        '<div class="sec-head"><div><span class="eyebrow">' + T.mon(m) + '</span><h2>' + (m === idx[0].m ? T.done : (EN ? 'Activities in ' + T.mon(m) : m.slice(0, 4) + '. ' + m.slice(5) + ' 활동')) + '</h2></div></div>' +
        (acts.length ? '<div class="ev-past rp-acts">' + acts.map(function (x) { return '<a class="ev-ph" href="' + link(x) + '"><span class="ev-img">' + (x.th ? '<img src="' + esc(MEDIA + String(x.th).replace(/^media\//, '')) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span><time>' + esc(when(x)) + '</time><b>' + esc(x.t) + '</b></a>'; }).join('') + '</div>' : '') +
        (rest.length ? '<ul class="rp-list">' + rest.map(item).join('') + '</ul>' : (acts.length ? '' : '<p class="ev-empty">' + T.empty + '</p>')) +
        (L.next.length ? '<div class="sec-head" style="margin-top:48px"><div><span class="eyebrow">' + T.mon(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 1)).toISOString().slice(0, 7)) + '</span><h2>' + T.next + '</h2></div></div>' : '') +
        (L.next.length ? '<ul class="rp-list rp-next">' + L.next.map(item).join('') + '</ul>' : '') +
        (L.note ? '<div class="rp-note"><b>' + T.note + '</b><p>' + esc(L.note).replace(/\n/g, '<br>') + '</p></div>' : '') +
        (others.length ? '<div class="sec-head rp-past-h"><div><span class="eyebrow">' + (EN ? 'Archive' : '지난 리포트') + '</span><h2>' + T.past + '</h2></div></div><div class="rp-past">' + others.map(function (x) { var n = x.n || {}, chips = []; if (n.activity) chips.push((EN ? 'Events ' : '교육·행사 ') + n.activity); if (n.call) chips.push((EN ? 'Calls ' : '모집 ') + n.call); if (n.press) chips.push((EN ? 'News ' : '보도 ') + n.press); return '<a class="rp-card" href="?m=' + x.m + '"><span class="rp-cov">' + (x.th ? '<img src="' + esc(MEDIA + String(x.th).replace(/^media\//, '')) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '<em>' + T.mon(x.m) + '</em></span><b>' + esc(EN ? x.en : x.ko) + '</b>' + (chips.length ? '<span class="rp-chips">' + chips.map(function (c) { return '<i>' + esc(c) + '</i>'; }).join('') + '</span>' : '') + '</a>'; }).join('') + '</div>' : '');
    });
  }).catch(function () { main.innerHTML = '<p class="ev-empty">' + T.none + '</p>'; });
})();
