/* 나스 중계 모드 (tools/nas/switch.py가 assets/nas-mode.js로 복사하고 __NAS__ 자리를 채움)
   관리자 화면의 /api·/auth 요청을 나스 프로그램으로 돌리고, 로그인은 쿠키 대신 입장권(토큰)으로 함.
   admin.js는 그대로 두고 이 파일만 admin.js 앞에 넣으면 됨. */
(function () {
  var NAS = '__NAS__', KEY = 'pns-nas-token', LKEY = 'pns-nas-link';
  function tok() { try { var t = JSON.parse(localStorage.getItem(KEY) || 'null'); if (t && t.x > Date.now()) return t.t; localStorage.removeItem(KEY); } catch (e) { } return ''; }
  function save(t, hours) { try { localStorage.setItem(KEY, JSON.stringify({ t: t, x: Date.now() + (hours || 12) * 3600e3 - 60e3 })); } catch (e) { } }
  function drop() { try { localStorage.removeItem(KEY); } catch (e) { } }
  /* Microsoft 로그인에서 돌아올 때: #ms=ok&t=입장권 / #ms=new&l=연결표 */
  var h = location.hash, m = h.match(/^#ms=([a-z-]+)(?:&(t|l)=([^&]+))?/);
  if (m) {
    if (m[2] === 't') save(decodeURIComponent(m[3]));
    if (m[2] === 'l') try { sessionStorage.setItem(LKEY, decodeURIComponent(m[3])); } catch (e) { }
    history.replaceState(null, '', location.pathname + '#ms=' + (m[1] === 'expired-account' ? 'company' : m[1]));
  }
  function route(u) {
    var p = null;
    if (/^\.\.\/api\//.test(u)) p = u.slice(2);
    else if (/^\/(api|auth)\//.test(u)) p = u;
    if (!p) return null;
    var q = p.indexOf('?'); return NAS + '?r=' + (q < 0 ? p : p.slice(0, q) + '&' + p.slice(q + 1));
  }
  var _fetch = window.fetch.bind(window);
  window.fetch = function (u, opt) {
    var url = typeof u === 'string' ? route(u) : null;
    if (!url) return _fetch(u, opt);
    opt = Object.assign({}, opt || {}); delete opt.credentials; opt.mode = 'cors';
    var p = typeof u === 'string' ? u : '', body = opt.body;
    /* Microsoft 로그인 시작은 나스 주소로 바로 이동(쿠키를 나스 쪽에 직접 두기 위해) */
    if (/\/auth\/microsoft\/start$/.test(p) && (opt.method || 'GET') === 'POST') {
      var pick = false; try { pick = !!JSON.parse(body || '{}').pick; } catch (e) { }
      return Promise.resolve(new Response(JSON.stringify({ url: NAS + '?r=/auth/microsoft/start&go=1' + (pick ? '&pick=1' : '') }), { status: 200, headers: { 'content-type': 'application/json' } }));
    }
    if (/\/auth\/microsoft\/link$/.test(p)) {
      var l = ''; try { l = sessionStorage.getItem(LKEY) || ''; } catch (e) { }
      if ((opt.method || 'GET') === 'GET') url += '&l=' + encodeURIComponent(l);
      else try { var b = JSON.parse(body || '{}'); b.l = l; opt.body = JSON.stringify(b); } catch (e) { }
    }
    var hd = new Headers(opt.headers || {}); var t = tok(); if (t) hd.set('Authorization', 'Bearer ' + t); opt.headers = hd;
    var logout = /\/auth\/logout$/.test(p);
    return _fetch(url, opt).then(function (r) {
      if (logout) drop();
      if (r.status === 401 && /^\.\.\/api\/|^\/api\//.test(p)) drop();
      if (/^\/auth\//.test(p) && r.ok) return r.clone().json().then(function (d) { if (d && d.token) { save(d.token, d.hours); try { sessionStorage.removeItem(LKEY); } catch (e) { } } return r; }, function () { return r; });
      return r;
    });
  };
  /* 위쪽 '마인드맵' 링크: 입장권을 붙여 나스에서 주소를 받아 열기 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href$="api/mindmap"]'); if (!a) return;
    e.preventDefault(); var w = window.open('about:blank', '_blank');
    window.fetch('../api/mindmap?json=1').then(function (r) { return r.json(); }).then(function (d) { if (d.url && w) w.location.href = d.url; else { if (w) w.close(); alert(d.error || '마인드맵을 열지 못했습니다.'); } }).catch(function () { if (w) w.close(); alert('마인드맵을 열지 못했습니다.'); });
  }, true);
  /* 'KPI 관리' 링크: 나스에서 입장권 붙은 주소를 받아 열기 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-kpi]'); if (!a) return;
    e.preventDefault(); var w = window.open('about:blank', '_blank');
    window.fetch('/auth/kpi').then(function (r) { return r.json(); }).then(function (d) { if (d.url && w) w.location.href = d.url; else { if (w) w.close(); alert(d.error || 'KPI 관리를 열지 못했습니다.'); } }).catch(function () { if (w) w.close(); alert('KPI 관리를 열지 못했습니다.'); });
  }, true);
  /* 문서 템플릿 등 '../api/…' 내려받기 링크: 입장권을 붙여 받아서 저장 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="api/templates"]'); if (!a || e.defaultPrevented) return;
    e.preventDefault(); var n = a.getAttribute('download') || '';
    window.fetch(a.getAttribute('href')).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { var u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = n || 'template'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }).catch(function () { alert('파일을 받지 못했습니다. 다시 로그인한 뒤 해 보세요.'); });
  }, true);
})();
