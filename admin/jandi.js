/* 관리자 메뉴 '잔디 보관함': 본인이 참여한 방의 글과 첨부만 보임. 글·첨부는 저장소에 없고 나스에서 바로 받음 */
window.PNSJandi = function (C) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); }, esc = C.esc;
  var T = null, ROOMS = [], AT = '', CUR = null, D = null, TAB = 'msg', SHOW = 100, SEQ = 0;
  function alive() { return !!$('#jd'); }
  function dt(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }); }
  function tm(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }); }
  function ymd(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  function ticket(force) { if (T && !force && Date.now() - T.got < 12 * 60e3) return Promise.resolve(T); return C.api('jandi').then(function (d) { d.got = Date.now(); T = d; return d; }); }
  function nas(act, p, again) {
    return ticket(again).then(function (t) {
      return fetch(t.endpoint + '?act=' + act, { method: 'POST', body: new URLSearchParams(Object.assign({ k: t.ticket }, p || {})) }).catch(function () { throw new Error('나스에 연결하지 못했습니다. 나스에 pns-jandi.php가 있는지 확인해 주세요.'); });
    }).then(function (r) {
      return r.json().catch(function () { throw new Error('나스 응답을 읽지 못했습니다 (' + r.status + ')'); }).then(function (d) { if (r.ok) return d; if (d.ticket && !again) return nas(act, p, true); throw new Error(d.error || '오류 ' + r.status); });
    });
  }
  /* 내려받기: 입장권이 주소에 남지 않게 양식으로 보냄 */
  function down(id) {
    ticket().then(function (t) {
      var fr = $('#jd-dl'); fr.onload = function () { try { var x = fr.contentDocument && fr.contentDocument.body.textContent; if (x) C.toast('파일을 받지 못했습니다.'); } catch (e) { C.toast('파일을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } };
      var f = document.createElement('form'); f.method = 'POST'; f.target = 'jd-dl'; f.action = t.endpoint + '?act=file';
      [['k', t.ticket], ['room', CUR.id], ['id', id]].forEach(function (v) { var i = document.createElement('input'); i.type = 'hidden'; i.name = v[0]; i.value = v[1]; f.appendChild(i); });
      document.body.appendChild(f); f.submit(); f.remove(); C.toast('내려받기를 시작합니다.');
    }).catch(function (e) { C.toast(e.message); });
  }
  function text(s, q) {
    return String(s).split(/(https?:\/\/[^\s<>"']+)/).map(function (p, i) { return i % 2 ? '<a href="' + esc(p) + '" target="_blank" rel="noopener noreferrer">' + mark(p, q) + '</a>' : mark(p, q); }).join('');
  }
  function mark(s, q) {
    if (!q) return esc(s); var o = '', l = s.toLowerCase(), k = q.toLowerCase(), i = 0, j;
    if (l.length !== s.length) return esc(s);
    while ((j = l.indexOf(k, i)) >= 0) { o += esc(s.slice(i, j)) + '<mark>' + esc(s.slice(j, j + k.length)) + '</mark>'; i = j + k.length; } return o + esc(s.slice(i));
  }
  function file(id, q) {
    var f = D.files[id]; if (!f) return '<span class="jd-file off">보관되지 않은 첨부</span>';
    return f.no ? '<span class="jd-file off">' + mark(f.n, q) + ' · 보관하지 않음(설치 파일)</span>' : '<button type="button" class="jd-file" data-f="' + id + '"><b>' + mark(f.n, q) + '</b><small>' + size(f.s) + ' · 내려받기</small></button>';
  }
  var EV = { leave: '나감', member_left: '나감', join: '들어옴', member_joined: '들어옴', member_invited: '초대', invite: '초대', admin_changed: '관리자 변경', create: '방을 만듦' };
  function msg(m, q) {
    if (m.y === 'systemEvent') return '<p class="jd-sys">' + esc(m.w) + ' · ' + esc(EV[m.e] || '방 알림') + '</p>';
    var up = m.p && D.by[m.p], b = m.b ? '<div class="jd-b">' + text(m.b, q) + '</div>' : '';
    if (/sticker/.test(m.y)) b = '<div class="jd-b jd-off">(스티커)</div>'; else if (m.y === 'poll') b = '<div class="jd-b"><span class="adm-chip">투표</span> ' + text(m.b, q) + '</div>'; else if (m.y === 'todo') b = '<div class="jd-b"><span class="adm-chip">할 일</span> ' + text(m.b, q) + '</div>';
    if (m.del && !m.b) b = '<div class="jd-b jd-off">(삭제된 글)</div>';
    var ref = m.p ? '<div class="jd-ref">↳ ' + (up ? esc(up.w) + ': ' + esc((up.b || (up.a && D.files[up.a[0]] ? D.files[up.a[0]].n : '')).slice(0, 60)) : '지난 글') + '에 단 댓글</div>' : '';
    return '<article class="jd-m' + (m.p ? ' re' : '') + '"><header><b>' + mark(m.w, q) + '</b> <time>' + tm(m.t) + '</time>' + (m.x ? ' <small>수정됨</small>' : '') + '</header>' + ref + b + (m.a || []).map(function (i) { return file(i, q); }).join('') + '</article>';
  }
  function hit(m, q) { q = q.toLowerCase(); return m.y !== 'systemEvent' && ((m.b || '').toLowerCase().indexOf(q) >= 0 || m.w.toLowerCase().indexOf(q) >= 0 || (m.a || []).some(function (i) { return D.files[i] && D.files[i].n.toLowerCase().indexOf(q) >= 0; })); }
  function body(keep) {
    var box = $('#jd-body'); if (!box || !D) return; var q = $('#jd-q').value.trim(), from = $('#jd-from').value, to = $('#jd-to').value;
    var inD = function (t) { var d = ymd(t); return (!from || d >= from) && (!to || d <= to); };
    if (TAB === 'file') {
      var L = Object.keys(D.files).map(function (i) { return { i: i, f: D.files[i], m: D.owner[i] }; }).filter(function (x) { var t = x.m ? x.m.t : x.f.d; return inD(t) && (!q || (x.f.n + ' ' + x.f.by).toLowerCase().indexOf(q.toLowerCase()) >= 0); }).sort(function (a, b) { return a.f.d < b.f.d ? 1 : -1; });
      box.innerHTML = '<p class="jd-cnt">첨부 ' + L.length.toLocaleString() + '개' + (L.length > SHOW ? ' 중 ' + SHOW + '개' : '') + '</p>' + (L.length ? '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>파일</th><th>올린 사람</th><th>날짜</th></tr></thead><tbody>' + L.slice(0, SHOW).map(function (x) { return '<tr><td class="t">' + file(x.i, q) + '</td><td class="n">' + mark(x.f.by, q) + '</td><td class="n">' + esc(x.f.d.slice(0, 10)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="adm-empty">찾는 첨부가 없습니다.</p>') + (L.length > SHOW ? '<button type="button" class="adm-btn jd-more" id="jd-more">더 보기</button>' : '');
    } else {
      var M = D.msgs.filter(function (m) { return inD(m.t) && (!q || hit(m, q)); }), S = M.slice(-SHOW), day = '', old = box.scrollHeight - box.scrollTop;
      box.innerHTML = (M.length > S.length ? '<button type="button" class="adm-btn jd-more" id="jd-more">이전 글 더 보기 (' + (M.length - S.length).toLocaleString() + '건)</button>' : '') + (q || from || to ? '<p class="jd-cnt">찾은 글 ' + M.length.toLocaleString() + '건</p>' : '') + (S.length ? S.map(function (m) { var d = dt(m.t), h = d !== day ? '<h3 class="jd-day">' + d + '</h3>' : ''; day = d; return h + msg(m, q); }).join('') : '<p class="adm-empty">글이 없습니다.</p>');
      box.scrollTop = keep ? box.scrollHeight - old : box.scrollHeight;
    }
    if ($('#jd-more')) $('#jd-more').onclick = function () { SHOW += 200; body(true); };
  }
  function list() {
    var q = $('#jd-rq').value.trim().toLowerCase(), k = $('#jd-k').value;
    var L = ROOMS.filter(function (r) { return (!k || r.kind === k) && (!q || (r.name + ' ' + r.members.join(' ')).toLowerCase().indexOf(q) >= 0); });
    $('#jd-rooms').innerHTML = L.length ? L.map(function (r) { return '<button type="button" class="jd-room" data-room="' + r.id + '"' + (CUR && CUR.id === r.id ? ' aria-current="true"' : '') + '><b>' + esc(r.name) + '</b><small>' + esc(r.kind) + ' · ' + r.members.length + '명 · 글 ' + r.n.toLocaleString() + ' · 첨부 ' + r.files.toLocaleString() + (r.last ? '<br>마지막 글 ' + ymd(r.last) : '') + '</small></button>'; }).join('') : '<p class="adm-empty">방이 없습니다.</p>';
  }
  function open(id) {
    CUR = ROOMS.filter(function (r) { return r.id === id; })[0]; if (!CUR) return; D = null; TAB = 'msg'; SHOW = 100; list(); var n = ++SEQ;
    $('#jd').classList.add('open');
    $('#jd-view').innerHTML = '<div class="jd-h"><button type="button" class="adm-btn sm jd-back" id="jd-back">← 방 목록</button><h2>' + esc(CUR.name) + '</h2><p>' + esc(CUR.members.join(', ')) + '</p><div class="adm-bar"><button type="button" class="adm-btn sm pri" data-tab="msg">글</button><button type="button" class="adm-btn sm" data-tab="file">첨부</button><input class="adm-in" id="jd-q" type="search" placeholder="글·이름·파일 이름 찾기" aria-label="이 방에서 찾기"><input class="adm-in" id="jd-from" type="date" aria-label="시작 날짜"><span>~</span><input class="adm-in" id="jd-to" type="date" aria-label="끝 날짜"></div></div><div class="jd-body" id="jd-body" tabindex="0"><p class="adm-empty">불러오는 중…</p></div>';
    var w; $('#jd-q').oninput = function () { clearTimeout(w); w = setTimeout(function () { SHOW = 100; body(); }, 250); };
    $('#jd-from').onchange = $('#jd-to').onchange = function () { SHOW = 100; body(); };
    $('#jd-back').onclick = function () { $('#jd').classList.remove('open'); };
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { TAB = b.getAttribute('data-tab'); SHOW = 100; $$('[data-tab]').forEach(function (x) { x.classList.toggle('pri', x === b); }); body(); }; });
    nas('msgs', { room: id }).then(function (d) {
      if (n !== SEQ || !alive()) return; d.by = {}; d.owner = {};
      d.msgs.forEach(function (m) { d.by[m.i] = m; (m.a || []).forEach(function (i) { d.owner[i] = d.owner[i] || m; }); }); D = d; body();
    }).catch(function (e) { if (n === SEQ && $('#jd-body')) $('#jd-body').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  function linkCard(t) { /* 슈퍼관리자: 직원 계정 ↔ 잔디 멤버 */
    var box = $('#jd-link'); if (!box) return; box.innerHTML = '<p class="adm-empty">불러오는 중…</p>';
    Promise.all([C.api('staff'), nas('members')]).then(function (r) {
      var U = r[1].users, map = t.map || {}, cnt = {}, sc = {}; U.forEach(function (u) { cnt[u.name] = (cnt[u.name] || 0) + 1; }); r[0].staff.forEach(function (s) { sc[s.name] = (sc[s.name] || 0) + 1; });
      box.innerHTML = '<p>직원 계정마다 본인의 잔디 이름을 이어 주세요. 이은 직원은 <b>그 잔디 멤버가 참여한 방</b>의 글과 첨부를 볼 수 있습니다. 이름이 하나만 같으면 미리 골라 두었으니 확인한 뒤 저장해 주세요.</p><div class="adm-scroll"><table class="adm-table"><thead><tr><th>직원</th><th>법인 이메일</th><th>잔디 멤버</th><th></th></tr></thead><tbody>' + r[0].staff.map(function (s) {
        var e = String(s.email).toLowerCase(), v = map[e] || 0, g = !v && cnt[s.name] === 1 && sc[s.name] === 1 ? U.filter(function (u) { return u.name === s.name; })[0].id : 0;
        return '<tr><td class="n">' + esc(s.name) + '</td><td class="n">' + esc(s.email) + '</td><td><select class="adm-sel" data-lk="' + esc(e) + '"><option value="0">볼 수 없음</option>' + U.map(function (u) { return '<option value="' + u.id + '"' + (u.id === (v || g) ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></td><td>' + (v ? '<span class="adm-chip live">연결됨</span>' : g ? '<span class="adm-chip wait">이름이 같음 · 저장 전</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="adm-inline" style="margin-top:12px;justify-content:flex-end"><button type="button" class="adm-btn pri" id="jd-save">직원 연결 저장</button></p>';
      $('#jd-save').onclick = function () {
        var m = {}, seen = {}, dup = false; $$('[data-lk]').forEach(function (x) { var v = +x.value; if (!v) return; if (seen[v]) dup = true; seen[v] = 1; m[x.getAttribute('data-lk')] = v; });
        if (dup) return C.toast('한 잔디 멤버를 두 직원에게 이을 수 없습니다.');
        var b = this; b.disabled = true; C.api('jandi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ map: m }) }).then(function () { C.toast('저장했습니다.'); T = null; if (alive()) start(); }).catch(function (e) { b.disabled = false; C.toast(e.message); });
      };
    }).catch(function (e) { if ($('#jd-link')) $('#jd-link').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  function start() {
    CUR = D = null; SEQ++;
    C.main('<h1>잔디 보관함</h1><p class="lead" id="jd-lead">잔디에서 보관한 글과 첨부입니다. <b>본인이 참여한 방만</b> 보입니다. 1:1 채팅은 보관하지 않았습니다.</p><div id="jd-top"></div><div class="jd" id="jd"><p class="adm-empty">' + (C.live ? '불러오는 중…' : '로그인한 뒤에 볼 수 있습니다.') + '</p></div><iframe id="jd-dl" name="jd-dl" hidden title="내려받기"></iframe>');
    if (!C.live) return;
    ticket(true).then(function (t) {
      if (!alive()) return;
      if (t.super) { $('#jd-top').innerHTML = '<details class="adm-card jd-set"' + (t.member ? '' : ' open') + '><summary>직원 연결 (슈퍼관리자)</summary><div id="jd-link"></div></details>'; var dl = $('.jd-set'), once = false, go = function () { if (dl.open && !once) { once = true; linkCard(t); } }; dl.ontoggle = go; go(); }
      if (!t.member) { $('#jd').innerHTML = '<p class="adm-empty">' + (t.super ? '위에서 본인의 잔디 이름을 이으면 방이 보입니다.' : '아직 잔디 멤버와 연결되지 않은 계정입니다. 슈퍼관리자에게 연결을 요청해 주세요.') + '</p>'; return; }
      return nas('rooms').then(function (d) {
        /* 혼자 남은 그룹 채팅은 목록에서 뺌(2026-12-29 사용자 요청). 자료는 나스에 그대로 있음 */
        if (!alive()) return; AT = d.at; ROOMS = d.rooms.filter(function (r) { return !(r.kind === '그룹 채팅' && r.members.length < 2); }).sort(function (a, b) { return (a.last || '') < (b.last || '') ? 1 : -1; });
        $('#jd-lead').insertAdjacentHTML('beforeend', ' 보관한 날: ' + esc(AT) + ' (그 뒤의 글은 잔디에서 보세요)');
        $('#jd').innerHTML = '<div class="jd-side"><input class="adm-in" id="jd-rq" type="search" placeholder="방·사람 이름 찾기" aria-label="방 찾기"><select class="adm-sel" id="jd-k" aria-label="방 종류"><option value="">모든 방 (' + ROOMS.length + ')</option><option>공개 토픽</option><option>비공개 토픽</option><option>그룹 채팅</option></select><div class="jd-rooms" id="jd-rooms"></div></div><section class="jd-view" id="jd-view"><p class="adm-empty">왼쪽에서 방을 골라 주세요.</p></section>';
        list(); $('#jd-rq').oninput = list; $('#jd-k').onchange = list;
        $('#jd').onclick = function (e) { var r = e.target.closest('[data-room]'), f = e.target.closest('[data-f]'); if (r) open(+r.getAttribute('data-room')); else if (f) down(f.getAttribute('data-f')); };
      });
    }).catch(function (e) { if (alive()) $('#jd').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  start();
};
