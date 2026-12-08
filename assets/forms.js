/* 홈페이지 신청서 전송 (입사 지원·후원 신청) → Cloudflare 중계(/form/*) → 비공개 저장소 */
(function () {
  var BASE = /pns-home\.pages\.dev$|^www\.pns\.or\.kr$/.test(location.hostname) || location.hostname === 'localhost' ? '/form/' : 'https://pns-home.pages.dev/form/';
  document.querySelectorAll('form.pf[data-form]').forEach(function (f) {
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
  });
})();
