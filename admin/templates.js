/* 관리자 메뉴 '문서 템플릿': 메인컬러와 글꼴을 고르면 전체 템플릿을 그림으로 보여 주고 내려받게 함.
   파일과 그림은 비공개 저장소에 있고 /api/templates 로만 받음 */
window.PNSTemplates = function (C) {
  'use strict';
  var esc = C.esc, box, D = null, TH = {}, PG = {}, SEQ = 0, OPEN = null, BACK = null;
  var S = { c: 'o', f: 'f', k: '', q: '' };
  var ROLE = { f: 'font-weight:700', m: "font-family:'Malgun Gothic','맑은 고딕',sans-serif", s: "font-family:'HCR Batang','함초롬바탕','Batang','바탕',serif" };
  try { var o = JSON.parse(localStorage.getItem('pns-tpl') || '{}'); if (/^[on]$/.test(o.c)) S.c = o.c; if (/^[fms]$/.test(o.f)) S.f = o.f; } catch (e) {}
  function keep() { try { localStorage.setItem('pns-tpl', JSON.stringify({ c: S.c, f: S.f })); } catch (e) {} }
  function v() { return S.c + '-' + S.f; }
  function get(p) { return C.api(p ? 'templates?f=' + p + '&v=' + D.version : 'templates'); }
  function url(p, n) { return C.fileUrl ? C.fileUrl(p, n) : '../api/templates?f=' + p + '&v=' + D.version + '&n=' + encodeURIComponent(n); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  function alive() { return box && document.body.contains(box); }
  function name(a, x) { return '사람과세상_' + a.name.replace(/[^가-힣A-Za-z0-9 ]/g, '').replace(/\s+/g, '_') + '_' + D.colors[S.c].name + '_' + D.fonts[S.f].name.replace(/\s/g, '') + '.' + x; }
  function btns(a, big) {
    return a.ext.map(function (x) {
      var n = name(a, x), p = 'files/' + v() + '/' + a.id + '.' + x;
      return '<a class="adm-btn' + (big ? ' pri' : ' sm') + '" href="' + esc(url(p, n)) + '" download="' + esc(n) + '" aria-label="' + esc(a.name) + ' ' + (x === 'pptx' ? '파워포인트' : '한글') + ' 파일 받기">' + (x === 'pptx' ? 'PPT' : 'HWP') + ' 다운로드</a>';
    }).join('');
  }
  function hit(a) { var q = S.q.replace(/\s/g, '').toLowerCase(); return (!S.k || a.cat === S.k) && (!q || (a.name + (a.tag || '') + (a.ext.indexOf('hwpx') >= 0 ? '한글hwp' : '') + (a.ext.indexOf('pptx') >= 0 ? '파워포인트ppt' : '')).replace(/\s/g, '').toLowerCase().indexOf(q) >= 0); }
  function seg(k, L, cur, f) { return '<div class="tp-seg" role="radiogroup" aria-label="' + (k === 'c' ? '메인컬러' : '글꼴') + '">' + Object.keys(L).map(function (i) { return '<button type="button" role="radio" aria-checked="' + (i === cur) + '" data-' + k + '="' + i + '">' + f(i, L[i]) + '</button>'; }).join('') + '</div>'; }
  function head() {
    var z = D.zips[v()];
    box.querySelector('#tp-opt').innerHTML =
      '<div class="tp-opt"><b>메인컬러</b>' + seg('c', D.colors, S.c, function (i, x) { return '<i style="background:' + x.hex[0] + '"></i><i style="background:' + x.hex[1] + '"></i>' + esc(x.name); }) + '</div>' +
      '<div class="tp-opt"><b>글꼴</b>' + seg('f', D.fonts, S.f, function (i, x) { return '<span style="' + ROLE[i] + '">' + esc(x.name) + '</span>'; }) + '</div>' +
      '<div class="tp-all"><a class="adm-btn pri" href="' + esc(url('zip/' + v() + '.zip', '사람과세상_템플릿_' + D.colors[S.c].name + '_' + D.fonts[S.f].name.replace(/\s/g, '') + '.zip')) + '" download>고른 조합 모두 받기 <small>' + size(z) + '</small></a></div>' +
      '<p class="tp-note">' + esc(D.fonts[S.f].note) + (S.f === 'f' ? ' <a href="' + esc(url('zip/fonts.zip', '프리젠테이션_글꼴.zip')) + '" download>글꼴 파일 받기 (' + size(D.zips.fonts) + ')</a>' : '') + '</p>';
  }
  function list() {
    var T = TH[v()] || {}, g = box.querySelector('#tp-list'), n = 0, h = D.cats.map(function (c) {
      var L = D.items.filter(function (a) { return a.cat === c.id && hit(a); }); n += L.length; if (!L.length) return '';
      return '<section class="tp-cat"><h2>' + esc(c.name) + ' <small>' + L.length + '종</small></h2><div class="tp-grid">' + L.map(function (a) {
        return '<article class="tp-card' + (a.big ? ' big' : '') + '"><button type="button" class="tp-th" data-o="' + a.id + '" aria-label="' + esc(a.name) + ' 크게 보기">' + (T[a.id] ? T[a.id].map(function (s) { return '<img alt="" src="' + s + '">'; }).join('') : '<span class="tp-wait"></span>') + '</button><h3>' + esc(a.name) + '</h3><p>' + esc(a.size) + (a.pages > 1 ? ' · ' + a.pages + '쪽' : '') + '</p>' + (a.big && a.note ? '<p class="tp-d">' + esc(a.note) + '</p>' : '') + '<div class="tp-b">' + btns(a) + '</div></article>';
      }).join('') + '</div></section>';
    }).join('');
    g.innerHTML = h || '<p class="adm-empty">찾는 템플릿이 없습니다. 다른 낱말로 찾아보세요.</p>';
    box.querySelector('#tp-n').textContent = n + '종';
  }
  function draw() {
    head(); list(); keep(); var k = v(), my = ++SEQ; if (TH[k]) return;
    get('thumbs/' + k + '.json').then(function (d) { TH[k] = d; if (my === SEQ && alive()) list(); }).catch(function (e) { C.toast('그림을 불러오지 못했습니다: ' + e.message); });
  }
  /* 크게 보기 */
  function view(id) {
    var a = D.items.filter(function (x) { return x.id === id; })[0], k = v() + '/' + id, i = 0, L = null; if (!a) return;
    close(); BACK = document.activeElement; OPEN = document.createElement('div'); OPEN.className = 'adm-modal tp-modal'; OPEN.setAttribute('role', 'dialog'); OPEN.setAttribute('aria-modal', 'true'); OPEN.setAttribute('aria-label', a.name + ' 크게 보기');
    OPEN.innerHTML = '<div class="adm-card"><header><div><h2>' + esc(a.name) + '</h2><p>' + esc(D.colors[S.c].name + ' · ' + D.fonts[S.f].name + ' · ' + a.size) + '</p></div><div class="tp-b">' + btns(a, true) + '<button type="button" class="adm-btn" data-x>닫기</button></div></header><div class="tp-v"><button type="button" class="tp-nav" data-m="-1" aria-label="이전 쪽">‹</button><div class="tp-big"><p class="adm-empty">불러오는 중…</p></div><button type="button" class="tp-nav" data-m="1" aria-label="다음 쪽">›</button></div><p class="tp-pg" aria-live="polite"></p>' + (a.tip ? '<p class="tp-tip">' + esc(a.tip) + '</p>' : '') + '<div class="tp-strip"></div></div>';
    document.body.appendChild(OPEN); OPEN.querySelector('[data-x]').focus();
    var me = OPEN;
    function show(n) {
      if (!L || me !== OPEN) return; i = (n + L.length) % L.length; me.querySelector('.tp-big').innerHTML = '<img alt="' + esc(a.name) + ' ' + (i + 1) + '쪽" src="' + L[i] + '">'; me.querySelector('.tp-pg').textContent = L.length > 1 ? (i + 1) + ' / ' + L.length : '';
      [].forEach.call(me.querySelectorAll('.tp-strip button'), function (b, j) { b.setAttribute('aria-current', j === i); if (j === i) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.clientWidth / 2 + b.clientWidth / 2; });
    }
    me.addEventListener('click', function (e) { var t = e.target; if (t === me || t.closest('[data-x]')) return close(); var m = t.closest('[data-m]'), p = t.closest('[data-p]'); if (m) show(i + Number(m.getAttribute('data-m'))); if (p) show(Number(p.getAttribute('data-p'))); });
    me.key = function (e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'Tab') { var F = me.querySelectorAll('button:not([hidden]),a[href]'), z = F[F.length - 1]; if (e.shiftKey && document.activeElement === F[0]) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); F[0].focus(); } } };
    document.addEventListener('keydown', me.key);
    (PG[k] ? Promise.resolve(PG[k]) : get('pages/' + k + '.json')).then(function (d) {
      PG[k] = L = d; if (me !== OPEN) return; var one = L.length < 2; [].forEach.call(me.querySelectorAll('.tp-nav'), function (b) { b.hidden = one; });
      me.querySelector('.tp-strip').innerHTML = one ? '' : L.map(function (s, j) { return '<button type="button" data-p="' + j + '" aria-label="' + (j + 1) + '쪽"><img alt="" loading="lazy" src="' + s + '"></button>'; }).join(''); show(0);
    }).catch(function (e) { if (me === OPEN) me.querySelector('.tp-big').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  function close() { if (!OPEN) return; document.removeEventListener('keydown', OPEN.key); OPEN.remove(); OPEN = null; if (BACK && document.body.contains(BACK)) BACK.focus(); }
  C.main('<h1>문서 템플릿</h1><p class="lead">메인컬러와 글꼴을 고르면 전체 템플릿이 바뀌어 보입니다. 그림을 누르면 모든 쪽을 크게 볼 수 있습니다.<br><b>모든 서식은 기본 템플릿입니다.</b> 일에 맞게 항목·칸·문구를 더하거나 빼고, 고쳐서 써도 됩니다.</p><div id="tp"><p class="adm-empty">' + (C.live ? '불러오는 중…' : '로그인한 뒤에 볼 수 있습니다.') + '</p></div>');
  box = document.getElementById('tp'); if (!C.live) return;
  C.api('templates').then(function (d) {
    if (!alive()) return; D = d;
    box.innerHTML = '<div class="adm-card tp-top" id="tp-opt"></div><div class="adm-bar tp-bar"><div class="tp-tabs" id="tp-k"></div><span class="sp"></span><input class="adm-in" id="tp-q" type="search" placeholder="이름으로 찾기" aria-label="템플릿 찾기"><span class="tp-n" id="tp-n" aria-live="polite"></span></div><div id="tp-list"></div>';
    function tabs() { box.querySelector('#tp-k').innerHTML = [{ id: '', name: '전체' }].concat(D.cats).map(function (c) { return '<button type="button" data-k="' + c.id + '" aria-pressed="' + (S.k === c.id) + '">' + esc(c.name) + '</button>'; }).join(''); }
    box.addEventListener('click', function (e) {
      var t = e.target.closest('[data-c],[data-f],[data-k],[data-o]'); if (!t) return;
      if (t.hasAttribute('data-o')) return view(t.getAttribute('data-o'));
      if (t.hasAttribute('data-k')) { S.k = t.getAttribute('data-k'); tabs(); return list(); }
      var a = t.hasAttribute('data-c') ? 'c' : 'f'; S[a] = t.getAttribute('data-' + a); draw(); box.querySelector('[data-' + a + '="' + S[a] + '"]').focus();
    });
    box.querySelector('#tp-q').addEventListener('input', function (e) { S.q = e.target.value; list(); });
    tabs(); draw();
  }).catch(function (e) { if (alive()) box.innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
};
