/* 사업제휴 페이지: 함께한 파트너 로고 (data/partners.json, 관리자 > 파트너 로고에서 관리)
   항목: n(이름), logo(사진 저장소 기준 경로 또는 https 주소), url(누르면 갈 곳) */
(function () {
  var box = document.getElementById('partners'); if (!box) return;
  var root = box.getAttribute('data-root') || '../', MEDIA = 'https://pnscoop.github.io/home-media/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function src(l) { return /^(https?:)?\/\//.test(l) ? l : /^assets\//.test(l) ? root + l : MEDIA + String(l).replace(/^media\//, ''); }
  function tile(p) {
    var inner = p.logo ? '<img src="' + esc(src(p.logo)) + '" alt="' + esc(p.n) + '" loading="lazy" onload="PNSfit(this)" onerror="this.replaceWith(Object.assign(document.createElement(\'b\'),{textContent:this.alt}))">' : '<b>' + esc(p.n) + '</b>';
    return p.url ? '<a class="pt-tile' + (p.logo ? ' has-logo' : '') + '" href="' + esc(p.url) + '" target="_blank" rel="noopener" title="' + esc(p.n) + '">' + inner + '</a>' : '<span class="pt-tile' + (p.logo ? ' has-logo' : '') + '" title="' + esc(p.n) + '">' + inner + '</span>';
  }
  /* 로고마다 가로세로 비율이 달라도 눈에 보이는 크기가 비슷하도록 면적을 맞춤 */
  window.PNSfit = function (im) {
    var r = im.naturalWidth / im.naturalHeight; if (!r) return;
    var h = Math.sqrt(2600 / r), w = h * r;
    if (h > 46) { h = 46; w = h * r; } if (w > 128) { w = 128; h = w / r; }
    im.style.width = Math.round(w) + 'px'; im.style.height = Math.round(h) + 'px';
  };
  fetch(root + 'data/partners.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (L) {
    L = (L || []).filter(function (p) { return p && p.n && !p.hide; });
    L = L.filter(function (p) { return p.logo; }).concat(L.filter(function (p) { return !p.logo; })); /* 로고 있는 곳 먼저 */
    /* 분류(g)별로 나눠 보여 줌. 분류가 없으면 '기타' */
    var G = [['gov', '정부·지자체'], ['pub', '공공기관'], ['edu', '학계'], ['civ', '사회적경제·시민사회'], ['biz', '기업'], ['', '기타']];
    box.innerHTML = G.map(function (g) {
      var l = L.filter(function (p) { return (G.some(function (x) { return x[0] && x[0] === p.g; }) ? p.g : '') === g[0]; });
      return l.length ? '<h3 class="pt-h">' + g[1] + ' <small>' + l.length + '</small></h3><div class="pt-grid">' + l.map(tile).join('') + '</div>' : '';
    }).join('');
  }).catch(function () { var s = box.closest('section'); if (s) s.hidden = true; });
})();
