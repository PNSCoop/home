/* 첫 화면: 지금 모집 중, 인사이트 칼럼, 함께하는 곳 로고 띠 */
(function () {
  var TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  var MEDIA = 'https://pnscoop.github.io/home-media/';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function media(p) { return !p ? '' : /^(https?:)?\//.test(p) ? p : MEDIA + String(p).replace(/^media\//, ''); }
  function dot(d) { return String(d || '').slice(5).replace('-', '.'); }

  var op = $('home-open');
  if (op) get('/data/notice.json').then(function (d) {
    var L = (d.posts || []).filter(function (p) { return p.r && typeof p.r === 'object' && p.r.e && p.r.e >= TODAY && (!p.at || p.at <= TODAY); })
      .sort(function (a, b) { return a.r.e < b.r.e ? -1 : 1; }).slice(0, 4);
    if (!L.length) { op.innerHTML = '<p class="open-none">지금 모집 중인 공고가 없어요. <a href="notify/">모집 알림</a>을 신청하면 새 공고가 올라올 때 바로 알려 드려요.</p>'; return; }
    op.innerHTML = L.map(function (p) {
      var m = String(p.t).match(/^\s*\[([^\]]*)\]\s*/), tag = m ? m[1].replace(/\s*모집$/, '') : '모집', t = m ? p.t.slice(m[0].length) : p.t;
      var soon = p.r.s && p.r.s > TODAY, dd = Math.round((new Date(p.r.e) - new Date(TODAY)) / 864e5);
      return '<a class="open-card" href="board/view.html?b=notice&id=' + encodeURIComponent(p.id) + '"><span class="oc-top"><span class="tag">' + esc(tag) + '</span><em class="' + (soon ? 'soon' : dd <= 3 ? 'urgent' : '') + '">' + (soon ? '접수 예정' : dd === 0 ? '오늘 마감' : 'D-' + dd) + '</em></span><b>' + esc(t) + '</b><small>' + (p.r.s ? dot(p.r.s) + ' ~ ' : '') + dot(p.r.e) + ' 마감</small></a>';
    }).join('');
  }).catch(function () { op.hidden = true; });

  var ib = $('home-insight');
  if (ib) get(window.PNS_LANG === 'en' ? '/data/en/insight.json' : '/data/insight.json').then(function (d) {
    var L = (d.posts || []).filter(function (p) { return !p.at || p.at <= TODAY; }).slice(0, 3);
    if (!L.length) { $('insight').hidden = true; return; }
    ib.innerHTML = L.map(function (p) { return '<a class="bd-card ins-card" href="board/view.html?b=insight&id=' + encodeURIComponent(p.id) + '"><span class="bd-thumb">' + (p.th ? '<img src="' + esc(media(p.th)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span><span class="tag">' + esc(p.c) + '</span><b>' + esc(p.t) + '</b>' + (p.s ? '<p>' + esc(p.s) + '</p>' : '') + '<time>' + (p.pk ? '<img class="ins-av" src="/assets/people/' + esc(p.pk) + '.svg" alt="">' : '') + esc((p.w || '') + (p.wr ? ' ' + p.wr : '')) + '</time></a>'; }).join('');
  }).catch(function () { $('insight').hidden = true; });

  var pb = $('home-partners');
  if (pb) get('/data/partners.json').then(function (L) {
    L = (L || []).filter(function (p) { return p.logo; });
    if (!L.length) { $('partner').hidden = true; return; }
    var one = L.map(function (p) { var src = /^https?:|^\//.test(p.logo) ? p.logo : '/' + p.logo.replace(/^(\.\.\/)+/, ''); return '<span class="mq-i" title="' + esc(p.n) + '"><img src="' + esc(src) + '" alt="' + esc(p.n) + '"></span>'; }).join('');
    pb.innerHTML = '<div class="mq-track">' + one + '</div><div class="mq-track" aria-hidden="true">' + one + '</div>';
    pb.style.setProperty('--mq-dur', Math.max(40, L.length * 2.2) + 's');
    var pc = $('pt-count'); if (pc) pc.textContent = '정부·지자체, 공공기관, 학계, 시민사회 ' + L.length + '곳';
  }).catch(function () { $('partner').hidden = true; });
})();
