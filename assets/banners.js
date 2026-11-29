/* 메인 롤링배너
   - 배너를 추가/수정하려면 아래 BANNERS 목록만 고치면 됩니다.
   - title: 큰 제목, sub: 설명, tag: 작은 머리말, link: 누르면 가는 주소
   - start/end: 노출 기간(YYYY-MM-DD). 기간이 지나면 자동으로 숨겨집니다. 비워두면 항상 노출.
   - theme: "main"(주황) 또는 "sub"(남색)
   - img: 포스터 이미지를 쓰고 싶을 때만 주소를 넣으세요(가로 1200×400 권장). 비우면 글자 배너. */
window.BANNERS = [
  { tag: "모집 중", title: "2026 사회적기업 창업지원 추가모집", sub: "아이디어 단계부터 법인 설립·인증까지 1:1 멘토링과 사업비를 지원합니다.", link: "aim/", theme: "main", start: "", end: "" },
  { tag: "입주 안내", title: "사회연대경제 성장지원센터 입주기업 모집", sub: "사무공간·회의실과 함께 성장 단계별 컨설팅을 제공합니다.", link: "#contact", theme: "sub", start: "", end: "" },
  { tag: "매월 첫째 목요일", title: "가치가SE+ 사회가치 월례 세미나", sub: "사회연대경제 현장의 고민을 함께 나누는 공개 세미나에 초대합니다.", link: "#news", theme: "main", start: "", end: "" },
  { tag: "ESG센터", title: "기업 ESG·사회공헌(CSR) 연계 상담", sub: "지역 사회연대경제 기업과 함께하는 ESG 프로그램을 설계해 드립니다.", link: "partner/", theme: "sub", start: "", end: "" }
];

(function () {
  var box = document.getElementById("banner");
  if (!box) return;
  var today = new Date().toISOString().slice(0, 10);
  var list = (window.BANNERS || []).filter(function (b) {
    return (!b.start || b.start <= today) && (!b.end || b.end >= today);
  });
  if (!list.length) { box.hidden = true; return; }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var track = document.createElement("div");
  track.className = "banner-track";
  list.forEach(function (b, i) {
    var a = document.createElement("a");
    a.className = "banner-slide t-" + (b.theme === "sub" ? "sub" : "main");
    a.href = b.link || "#";
    a.setAttribute("aria-label", (i + 1) + " / " + list.length + ": " + b.title);
    a.innerHTML = b.img
      ? '<img src="' + esc(b.img) + '" alt="' + esc(b.title) + '">'
      : '<div><small>' + esc(b.tag) + '</small><b>' + esc(b.title) + '</b><span>' + esc(b.sub) + '</span></div><span class="go">자세히 보기 →</span>';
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
})();
