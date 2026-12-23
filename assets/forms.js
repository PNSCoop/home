/* 홈페이지 신청서 전송 (입사 지원·후원 신청) → Cloudflare 중계(/form/*) → 비공개 저장소 */
(function () {
  var BASE = /pns-home\.pages\.dev$|^www\.pns\.or\.kr$/.test(location.hostname) || location.hostname === 'localhost' ? '/form/' : 'https://pns-home.pages.dev/form/';
  function bind(f) {
    if (f._pf) return; f._pf = 1;
    var t0 = f.querySelector('[name=t0]'); if (t0) t0.value = Date.now();
    f.querySelectorAll('[data-toggle]').forEach(function (inp) {
      function sync() {
        var v = (f.querySelector('[name="' + inp.name + '"]:checked') || {}).value || '';
        f.querySelectorAll('[data-show]').forEach(function (b) { if (b.getAttribute('data-for') !== inp.name) return; var on = b.getAttribute('data-show').split('|').indexOf(v) >= 0; b.classList.toggle('on', on); b.querySelectorAll('input,textarea,select').forEach(function (x) { if (x.hasAttribute('data-req')) x.required = on; }); });
      }
      inp.addEventListener('change', sync); sync();
    });
    var file = f.querySelector('input[type=file]');
    if (file) file.addEventListener('change', function () { var x = file.files[0]; if (x && x.size > 10 * 1024 * 1024) { alert('10MB 이하 파일만 올릴 수 있습니다.'); file.value = ''; } });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]');
      msg.className = 'msg'; msg.textContent = '보내는 중입니다…'; btn.disabled = true;
      fetch(BASE + f.getAttribute('data-form'), { method: 'POST', body: new FormData(f) })
        .then(function (r) { return r.json().catch(function () { return { error: '서버 응답 오류 (' + r.status + ')' }; }); })
        .then(function (d) {
          if (d.error) throw new Error(d.error);
          try { if (window.pnsTrack) window.pnsTrack('form-ok', f.getAttribute('data-form')); } catch (e) {}
          f.innerHTML = '<div class="done"><b>' + f.getAttribute('data-done') + '</b><p>' + f.getAttribute('data-done-sub') + '</p></div>';
          f.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
        .catch(function (err) { msg.className = 'msg err'; msg.textContent = err.message === 'Failed to fetch' ? '연결이 안 됩니다. 잠시 뒤 다시 시도해 주세요.' : err.message; btn.disabled = false; });
    });
  }
  window.PNSForms = { bind: bind };
  document.querySelectorAll('form.pf[data-form]').forEach(bind);
  /* 접힌 신청서: data-fold 가 있는 신청서는 버튼을 눌러야 펼쳐집니다. 그 신청서로 가는 링크(#apply 등)를 눌러도 펼칩니다. */
  var folds = [];
  document.querySelectorAll('form.pf[data-fold]').forEach(function (f) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-main pf-open'; b.innerHTML = f.getAttribute('data-fold') + ' <span aria-hidden="true">▾</span>';
    b.setAttribute('aria-expanded', 'false'); f.hidden = true; f.parentNode.insertBefore(b, f);
    function open(focus) { if (!f.hidden) return; f.hidden = false; b.hidden = true; b.setAttribute('aria-expanded', 'true'); if (focus) { var x = f.querySelector('input:not([type=hidden]):not([tabindex="-1"]),select,textarea'); if (x) setTimeout(function () { x.focus({ preventScroll: true }); }, 50); } }
    b.addEventListener('click', function () { open(true); b.scrollIntoView ? f.scrollIntoView({ behavior: 'smooth', block: 'start' }) : 0; });
    folds.push({ f: f, open: open });
  });
  function openFor(id) { if (!id) return; var t = document.getElementById(id); if (!t) return; folds.forEach(function (x) { if (t === x.f || t.contains(x.f) || (x.f.closest('section') === t)) x.open(false); }); }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) openFor(decodeURIComponent(a.getAttribute('href').slice(1))); });
  addEventListener('hashchange', function () { openFor(decodeURIComponent(location.hash.slice(1))); });
  openFor(decodeURIComponent(location.hash.slice(1)));
  /* 관심 분야 고르기: data-pick 카드를 누르거나 주소에 ?i=분야 가 있으면 신청서의 관심 분야에 체크하고 신청서를 엽니다 */
  function pick(v, go) {
    var box = null;
    document.querySelectorAll('form.pf input[name="interest"]').forEach(function (x) { if (x.value === v) { x.checked = true; box = x.form; } });
    if (!box) return;
    folds.forEach(function (x) { if (x.f === box) x.open(false); });
    if (go) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.pnsTrack) pnsTrack('click', '관심 분야: ' + v);
  }
  document.querySelectorAll('[data-pick]').forEach(function (c) {
    function go(e) { if (e.target.closest('a')) return; pick(c.getAttribute('data-pick'), true); }
    c.addEventListener('click', go);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
  });
  var qi = new URLSearchParams(location.search).get('i');
  if (qi) setTimeout(function () { pick(qi, true); }, 300);
})();
