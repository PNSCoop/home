/* 메인 롤링배너
   - 배너를 추가/수정하려면 아래 BANNERS 목록만 고치면 됩니다.
   - title: 큰 제목, sub: 설명, tag: 작은 머리말, link: 누르면 가는 주소
   - start/end: 노출 기간(YYYY-MM-DD). 기간이 지나면 자동으로 숨겨집니다. 비워두면 항상 노출.
   - basic: true 를 넣으면 '일반 배너'입니다. 모집공고 같은 특별 배너가 하나라도 걸려 있으면
     일반 배너는 숨겨지고, 특별 배너가 없을 때만 일반 배너가 나옵니다.
   - theme: 색 — main(주황) sub(남색) green(초록) teal(청록) sky(하늘) purple(보라) rose(분홍) gray(회색)
   - bg: 배경 사진 주소(예: assets/photos/seminar.jpg). 비우면 기본 사진을 차례로 씀, "none"이면 색만.
   - img: 포스터 이미지를 쓰고 싶을 때만 주소를 넣으세요(가로 1200×400 권장). 비우면 글자 배너. */
window.BANNERS = [
  { tag: "SVI×ESG", title: "기업 ESG·사회공헌(CSR) 연계 상담", sub: "지역 사회연대경제 기업과 함께하는 ESG 프로그램을 설계해 드립니다.", link: "partner/", theme: "sub", start: "", end: "", basic: true }
];

(function () {
  var me = document.currentScript, base = me && me.src ? me.src.replace(/assets\/banners\.js.*$/, '') : '';
  /* 미리 준비한 배경 10가지. 사진 7 + 무늬 3. bg 값으로 이 이름(seminar 등)이나 사진 주소를 넣습니다.
     bg: "none"이면 색만, 비우면 사진 배경을 차례로 씁니다. */
  var PRESETS = [
    { id: 'seminar', name: '세미나', photo: 'assets/photos/seminar.jpg' },
    { id: 'lecture', name: '강의·교육', photo: 'assets/photos/lecture.jpg' },
    { id: 'community', name: '지역·공동체', photo: 'assets/photos/community.jpg' },
    { id: 'mentor', name: '멘토링', photo: 'assets/photos/mentor.jpg' },
    { id: 'consult', name: '상담·컨설팅', photo: 'assets/photos/consult.jpg' },
    { id: 'startteam', name: '창업팀', photo: 'assets/photos/startteam.jpg' },
    { id: 'esgteam', name: 'ESG', photo: 'assets/photos/esgteam.jpg' },
    { id: 'audience', name: '교육장(뒷모습)', photo: 'assets/photos/partner.jpg' },
    { id: 'g-dots', name: '점', pattern: 'dots' },
    { id: 'g-waves', name: '물결', pattern: 'waves' },
    { id: 'g-rings', name: '원', pattern: 'rings' },
    { id: 'g-grid', name: '격자', pattern: 'grid' },
    { id: 'g-stripes', name: '사선', pattern: 'stripes' },
    { id: 'g-plus', name: '십자', pattern: 'plus' },
    { id: 'g-zigzag', name: '지그재그', pattern: 'zigzag' },
    { id: 'g-bubbles', name: '방울', pattern: 'bubbles' }
  ];
  /* 배너 색 8가지. theme 값으로 id를 넣습니다(예전 값 main·sub도 그대로 됩니다) */
  var THEMES = [
    { id: 'main', name: '주황' }, { id: 'sub', name: '남색' }, { id: 'green', name: '초록' }, { id: 'teal', name: '청록' },
    { id: 'sky', name: '하늘' }, { id: 'purple', name: '보라' }, { id: 'rose', name: '분홍' }, { id: 'gray', name: '회색' }
  ];
  var DEFAULT_BG = ['seminar', 'community', 'lecture', 'mentor'];
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* 배너 한 장의 모양을 만듭니다(관리자 화면 미리보기에서도 씀). root: 사이트 맨 위 주소 */
  function slide(b, i, root) {
    var a = document.createElement("a"), bgKey = b.bg === 'none' ? '' : (b.bg || DEFAULT_BG[i % DEFAULT_BG.length]);
    var th = THEMES.some(function (t) { return t.id === b.theme; }) ? b.theme : 'main';
    a.className = "banner-slide t-" + th;
    a.href = b.link || "#";
    a.setAttribute('data-track', '배너: ' + (b.title || b.tag || ''));
    if (/^https?:\/\//.test(b.link || '') && b.link.indexOf(location.host) < 0) { a.target = '_blank'; a.rel = 'noopener'; }
    if (b.img) { var im = /^(https?:)?\/\/|^blob:|^data:/.test(b.img) ? b.img : root + b.img; a.className += " is-img"; a.innerHTML = '<img src="' + esc(im) + '" alt="' + esc(b.title) + '">'; return a; }
    var p = PRESETS.filter(function (x) { return x.id === bgKey; })[0], layer = '';
    if (p && p.pattern) { a.className += " has-pat"; layer = '<i class="bn-pat bn-pat-' + p.pattern + '" aria-hidden="true"></i>'; }
    else if (bgKey) {
      var src = p ? p.photo : bgKey; if (!/^(https?:)?\/\//.test(src) && !/^blob:/.test(src)) src = root + src;
      a.className += " has-bg"; layer = '<i class="bn-bg" aria-hidden="true" style="background-image:url(&quot;' + esc(src) + '&quot;)"></i>';
    }
    a.innerHTML = layer + '<div class="bn-txt"><small>' + esc(b.tag) + '</small><b>' + esc(b.title) + '</b><span>' + esc(b.sub) + '</span></div><span class="go-wrap">' + (b.link2 ? '<span class="go go2" role="link" tabindex="0" data-href="' + esc(b.link2) + '">' + esc(b.btn2 || '사업 안내 보기') + ' ↗</span>' : '') + '<span class="go">' + esc(b.btn || '자세히 보기') + ' →</span></span>';
    var g2 = a.querySelector('.go2');
    if (g2) { var open2 = function (e) { e.preventDefault(); e.stopPropagation(); window.open(g2.getAttribute('data-href'), '_blank', 'noopener'); }; g2.addEventListener('click', open2); g2.addEventListener('keydown', function (e) { if (e.key === 'Enter') open2(e); }); }
    return a;
  }
  window.PNSBanner = { presets: PRESETS, themes: THEMES, slide: slide };
  function render() {
  var box = document.getElementById("banner");
  if (!box) return;
  var today = new Date().toISOString().slice(0, 10);
  var live = (window.BANNERS || []).filter(function (b) {
    return (!b.start || b.start <= today) && (!b.end || b.end >= today);
  });
  var special = live.filter(function (b) { return !b.basic; });
  var list = special.length ? special : live.filter(function (b) { return b.basic; });
  if (!list.length) { box.hidden = true; return; }
  var track = document.createElement("div");
  track.className = "banner-track";
  list.forEach(function (b, i) {
    var a = slide(b, i, base);
    a.setAttribute("aria-label", (i + 1) + " / " + list.length + ": " + b.title);
    track.appendChild(a);
  });
  box.appendChild(track);
  if (list.length < 2) return;
  var ctrl = document.createElement("div");
  ctrl.className = "banner-ctrl";
  ctrl.innerHTML = '<button type="button" data-a="prev" aria-label="이전 배너">‹</button><span class="count" aria-live="polite"></span><button type="button" data-a="play" aria-label="자동 넘김 멈춤">❚❚</button><button type="button" data-a="next" aria-label="다음 배너">›</button>';
  box.appendChild(ctrl);
  var cur = 0, timer = null, playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var count = ctrl.querySelector(".count"), playBtn = ctrl.querySelector('[data-a="play"]');
  function go(n) {
    cur = (n + list.length) % list.length;
    track.style.transform = "translateX(" + (-100 * cur) + "%)";
    count.textContent = (cur + 1) + " / " + list.length;
    Array.prototype.forEach.call(track.children, function (s, i) { s.tabIndex = i === cur ? 0 : -1; s.setAttribute("aria-hidden", i === cur ? "false" : "true"); });
  }
  function start() { stop(); if (playing) timer = setInterval(function () { go(cur + 1); }, 6000); }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  function setPlay(p) { playing = p; playBtn.textContent = p ? "❚❚" : "▶"; playBtn.setAttribute("aria-label", p ? "자동 넘김 멈춤" : "자동 넘김 시작"); start(); }
  ctrl.addEventListener("click", function (e) {
    var a = e.target.getAttribute("data-a");
    if (a === "prev") { go(cur - 1); start(); }
    if (a === "next") { go(cur + 1); start(); }
    if (a === "play") setPlay(!playing);
  });
  box.addEventListener("mouseenter", stop);
  box.addEventListener("mouseleave", start);
  box.addEventListener("focusin", stop);
  var x0 = null;
  box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; stop(); }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    start();
  });
  go(0); setPlay(playing);
}
  /* 관리자 화면에서 고친 배너(data/banners.json)를 먼저 읽고, 못 읽으면 위 목록을 씁니다 */
  fetch(base + 'data/banners.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (Array.isArray(d)) window.BANNERS = d; }).catch(function () {})
    .then(function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render(); });
})();

