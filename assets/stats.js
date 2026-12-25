/* 방문 통계 보내기 (개인정보·쿠키 없음). 관리자 > 방문 통계에서 봅니다.
   - 페이지 열람, 머문 시간, 첨부파일 내려받기, 바깥 링크, 배너·버튼 누름, 챗봇 질문, 신청서 작성·제출 */
(function () {
  /* 검색로봇·자동 브라우저는 보내지 않음 (Cloudflare 무료 한도 아끼기, functions/t.js의 BOT과 같은 기준) */
  if (navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|kakaotalk-scrap|yeti|daum|bing|google(other|-inspection)|chrome-lighthouse|ptst|python|curl|wget|axios|node-fetch/i.test(navigator.userAgent || '')) return;
  var host = location.hostname;
  if (host === 'localhost' && !/stats=1/.test(location.search)) return;
  var END = /pns-home\.pages\.dev$|^(www\.)?pns\.or\.kr$/.test(host) ? '/t' : 'https://www.pns.or.kr/t';
  var t0 = Date.now(), sentLeave = false, first = false;
  try { if (!localStorage.getItem('pns-v')) { first = true; localStorage.setItem('pns-v', '1'); } } catch (e) {}
  function send(o) {
    o.p = location.pathname; o.sw = screen.width;
    var body = JSON.stringify(o);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(END, new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) {}
    try { fetch(END, { method: 'POST', body: body, keepalive: true, mode: 'cors', headers: { 'content-type': 'text/plain' } }); } catch (e) {}
  }
  var q = new URLSearchParams(location.search);
  send({ k: 'pv', ti: document.title.replace(/\s*·\s*사회적협동조합 사람과세상$/, ''), r: document.referrer, c: q.get('utm_campaign') || q.get('utm_source') || '', n: first ? 1 : 0 });
  function leave() { if (sentLeave) return; sentLeave = true; send({ k: 'leave', d: Math.round((Date.now() - t0) / 1000) }); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });
  addEventListener('pagehide', leave);
  window.pnsTrack = function (e, l) { send({ k: 'ev', e: e, l: String(l || '').slice(0, 150) }); };
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a,button,[data-track]');
    if (!a) return;
    var tr = a.getAttribute('data-track');
    if (tr) return window.pnsTrack('click', tr);
    if (a.tagName !== 'A' || !a.href) return;
    var u; try { u = new URL(a.href); } catch (e) { return; }
    var name = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (/duckdns\.org|\.(pdf|hwp|hwpx|docx?|xlsx?|pptx?|zip)$/i.test(u.pathname + u.hostname)) return window.pnsTrack('download', decodeURIComponent(u.pathname.split('/').pop()).slice(0, 100));
    if (u.protocol === 'tel:') return window.pnsTrack('tel', u.pathname);
    if (u.protocol === 'mailto:') return window.pnsTrack('mail', u.pathname);
    if (a.closest('.banner-slide, .hero-banner, [class*="banner"]')) return window.pnsTrack('banner', name || u.href);
    if (u.hostname !== location.hostname && /^https?:/.test(u.protocol)) return window.pnsTrack('outbound', u.hostname + (name ? ' · ' + name : ''));
  }, true);
  /* 신청서 작성 시작 */
  document.addEventListener('focusin', function (ev) {
    var f = ev.target.closest && ev.target.closest('form.pf[data-form]');
    if (f && !f._st) { f._st = 1; window.pnsTrack('form-start', f.getAttribute('data-form')); }
  });
})();
