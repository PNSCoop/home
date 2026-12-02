/* 사업제휴 페이지: 함께한 파트너 로고 (data/partners.json, 관리자 > 파트너 로고에서 관리)
   항목: n(이름), k(mou 업무협약 | biz 사업 협력), logo(사진 저장소 기준 경로 또는 https 주소), url(누르면 갈 곳) */
(function () {
  var box = document.getElementById('partners'); if (!box) return;
  var root = box.getAttribute('data-root') || '../', MEDIA = 'https://pnscoop.github.io/home-media/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function src(l) { return /^(https?:)?\/\//.test(l) ? l : /^assets\//.test(l) ? root + l : MEDIA + String(l).replace(/^media\//, ''); }
  function tile(p) {
    var inner = p.logo ? '<img src="' + esc(src(p.logo)) + '" alt="' + esc(p.n) + '" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'b\'),{textContent:this.alt}))">' : '<b>' + esc(p.n) + '</b>';
    return p.url ? '<a class="pt-tile' + (p.logo ? ' has-logo' : '') + '" href="' + esc(p.url) + '" target="_blank" rel="noopener" title="' + esc(p.n) + '">' + inner + '</a>' : '<span class="pt-tile' + (p.logo ? ' has-logo' : '') + '" title="' + esc(p.n) + '">' + inner + '</span>';
  }
  fetch(root + 'data/partners.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (L) {
    L = (L || []).filter(function (p) { return p && p.n && !p.hide; });
    var G = [['mou', '업무협약(MOU)'], ['biz', '함께 사업한 기관']];
    box.innerHTML = G.map(function (g) {
      var A = L.filter(function (p) { return (p.k || 'biz') === g[0]; });
      return A.length ? '<h3 class="pt-h">' + g[1] + ' <small>' + A.length + '</small></h3><div class="pt-grid">' + A.map(tile).join('') + '</div>' : '';
    }).join('');
  }).catch(function () { var s = box.closest('section'); if (s) s.hidden = true; });
})();
