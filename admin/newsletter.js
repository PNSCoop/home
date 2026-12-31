/* 관리자 메뉴 '뉴스레터 수신자': 받는 사람 DB(비공개 저장소 inbox/newsletter.json) 보기·고치기와 뉴스레터 보내기.
   서버는 /api/newsletter (functions/api/newsletter.js, 나스 예비판 tools/nas/api/lib/api.php api_newsletter) */
window.PNSNewsletter = function (C) {
  'use strict';
  var esc = C.esc, L = [], NL = [], F = { g: [], q: '', off: false }, S = { k: 'group', d: 1 };
  var BASE = ['직원', '조합원', '일반'];
  function $(s) { return document.querySelector(s); }
  function post(b) { return C.api('newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); }
  function groups() { var s = {}; BASE.forEach(function (g) { s[g] = 0; }); L.forEach(function (x) { var g = x.group || '일반'; s[g] = (s[g] || 0) + (x.status === 'off' ? 0 : 1); }); return s; }

  C.main('<h1>뉴스레터 수신자</h1><p class="lead">뉴스레터를 받는 분들의 명단입니다. 말머리(직원·조합원·일반·기타)를 붙여 두고, 아래에서 말머리를 골라 메일로 보낼 수 있습니다. 홈페이지 <a href="../notify/" target="_blank">소식 받기</a>에서 \'소식지(뉴스레터)\'를 고른 분은 \'일반\'으로 자동으로 들어옵니다.</p>' +
    '<div id="nl-box"><p class="adm-empty">' + (C.live ? '불러오는 중…' : '로그인한 뒤에 볼 수 있습니다.') + '</p></div>');
  if (!C.live) return;
  if (!C.isAdmin) { $('#nl-box').innerHTML = '<p class="adm-empty">슈퍼관리자·관리자만 볼 수 있습니다.</p>'; return; }

  function gsel(id, cur, all) {
    var G = Object.keys(groups()), other = cur && BASE.indexOf(cur) < 0;
    return '<select class="adm-sel" id="' + id + '">' + (all ? '<option value="">모든 말머리</option>' : '') + G.filter(function (g) { return all || BASE.indexOf(g) >= 0; }).map(function (g) { return '<option' + (g === cur && (all || !other) ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + (all ? '' : '<option value="_"' + (other ? ' selected' : '') + '>기타(직접 입력)</option>') + '</select>';
  }
  function form(x) {
    x = x || { group: '일반', status: 'on' };
    var other = x.group && BASE.indexOf(x.group) < 0;
    return '<div class="adm-card" id="nl-form" style="margin:12px 0"><b>' + (x.id ? '수신자 고치기' : '수신자 추가') + '</b><div class="adm-inline" style="flex-wrap:wrap;gap:8px;margin-top:10px">' +
      gsel('nf-g', x.group || '일반') + '<input class="adm-in" id="nf-go" placeholder="말머리 직접 입력" maxlength="20" value="' + esc(other ? x.group : '') + '"' + (other ? '' : ' hidden') + '>' +
      '<input class="adm-in" id="nf-e" type="email" placeholder="이메일" style="min-width:220px" value="' + esc(x.email || '') + '">' +
      '<input class="adm-in" id="nf-n" placeholder="이름" maxlength="60" value="' + esc(x.name || '') + '">' +
      '<input class="adm-in" id="nf-o" placeholder="소속" maxlength="80" value="' + esc(x.org || '') + '">' +
      '<input class="adm-in" id="nf-m" placeholder="메모" maxlength="200" value="' + esc(x.memo || '') + '">' +
      '<label class="adm-inline"><input type="checkbox" id="nf-s"' + (x.status === 'off' ? '' : ' checked') + '> 받음</label>' +
      '<button class="adm-btn pri" type="button" id="nf-save">저장</button><button class="adm-btn" type="button" id="nf-x">닫기</button></div></div>';
  }
  function openForm(x) {
    $('#nl-fw').innerHTML = form(x);
    $('#nf-g').onchange = function () { $('#nf-go').hidden = this.value !== '_'; if (this.value === '_') $('#nf-go').focus(); };
    $('#nf-x').onclick = function () { $('#nl-fw').innerHTML = ''; };
    $('#nf-save').onclick = function () {
      var g = $('#nf-g').value === '_' ? $('#nf-go').value.trim() : $('#nf-g').value;
      if (!g) return C.toast('말머리를 적어 주세요.');
      var it = { id: x && x.id, group: g, email: $('#nf-e').value.trim(), name: $('#nf-n').value.trim(), org: $('#nf-o').value.trim(), memo: $('#nf-m').value.trim(), status: $('#nf-s').checked ? 'on' : 'off' };
      this.disabled = true; var b = this;
      post({ op: 'save', item: it }).then(function () { C.toast('저장했습니다.'); $('#nl-fw').innerHTML = ''; load(); }).catch(function (e) { b.disabled = false; C.toast(e.message); });
    };
    $('#nf-e').focus();
  }
  function last(x) { return x.sent ? Object.keys(x.sent).map(function (k) { return x.sent[k]; }).sort().pop() : ''; }
  function th(k, t) { return '<th><button type="button" data-sort="' + k + '" style="all:unset;cursor:pointer">' + t + (S.k === k ? (S.d > 0 ? ' ▲' : ' ▼') : ' <span style="opacity:.3">↕</span>') + '</button></th>'; }
  function rows() {
    var q = F.q.toLowerCase();
    var key = { group: function (x) { var g = x.group || '일반', i = BASE.indexOf(g); return (i < 0 ? 9 : i) + g; }, email: function (x) { return x.email || ''; }, name: function (x) { return (x.name || '') + (x.org || ''); }, memo: function (x) { return x.memo || ''; }, last: last }[S.k];
    return L.filter(function (x) { return (F.off || x.status !== 'off') && (!F.g.length || F.g.indexOf(x.group || '일반') >= 0) && (!q || [x.email, x.name, x.org, x.memo, x.group].join(' ').toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { var A = key(a), B = key(b); return (A < B ? -1 : A > B ? 1 : (a.name || a.email || '').localeCompare(b.name || b.email || '', 'ko')) * S.d; });
  }
  function draw() {
    var G = groups(), on = L.filter(function (x) { return x.status !== 'off'; }).length;
    $('#nl-box').innerHTML =
      '<div class="adm-card" style="margin-bottom:14px"><b>뉴스레터 보내기</b><div class="adm-inline" style="flex-wrap:wrap;gap:8px;margin-top:10px"><select class="adm-sel" id="ns-p">' + (NL.length ? NL.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.t.replace('사회적협동조합 사람과세상 ', '')) + '</option>'; }).join('') : '<option value="">뉴스레터 글이 없습니다</option>') + '</select> <a class="adm-btn sm" id="ns-view" target="_blank" rel="noopener">글 보기</a></div>' +
      '<div class="adm-inline" style="flex-wrap:wrap;gap:12px;margin-top:10px" id="ns-g"><label class="adm-inline"><input type="checkbox" value="*" checked> <b>전체</b> (' + on + '명)</label>' + Object.keys(G).map(function (g) { return '<label class="adm-inline"><input type="checkbox" value="' + esc(g) + '"> ' + esc(g) + ' (' + G[g] + '명)</label>'; }).join('') + '</div>' +
      '<p class="hint" id="ns-n" style="margin:8px 0"></p><div class="adm-inline" style="gap:8px"><button class="adm-btn" type="button" id="ns-test">나에게 먼저 보내 보기</button><button class="adm-btn pri" type="button" id="ns-go">이메일 보내기</button></div><p class="hint" id="ns-st" style="margin-top:8px"></p></div>' +
      '<h2 style="font-size:17px;margin:22px 0 8px">수신자 명단</h2><div class="adm-inline" style="flex-wrap:wrap;gap:12px;margin:0 0 10px" id="nl-g"><label class="adm-inline"><input type="checkbox" value="*"' + (F.g.length ? '' : ' checked') + '> <b>전체</b> (' + L.length + '명)</label>' + Object.keys(G).map(function (g) { var n = L.filter(function (x) { return (x.group || '일반') === g; }).length; return '<label class="adm-inline"><input type="checkbox" value="' + esc(g) + '"' + (F.g.indexOf(g) >= 0 ? ' checked' : '') + '> ' + esc(g) + ' (' + n + '명)</label>'; }).join('') + '</div><div class="adm-bar">' + '<input class="adm-in" id="nl-q" type="search" placeholder="이름·이메일·소속·메모 찾기" style="min-width:240px" value="' + esc(F.q) + '"><label class="adm-inline"><input type="checkbox" id="nl-off"' + (F.off ? ' checked' : '') + '> 받지 않음도 보기</label><button class="adm-btn pri" type="button" id="nl-add">수신자 추가</button></div><div id="nl-fw"></div>' +
      '<div id="nl-list"></div>';

    function picked() { var a = [].slice.call(document.querySelectorAll('#ns-g input:checked')).map(function (i) { return i.value; }); return a.indexOf('*') >= 0 ? [] : a; }
    function count() {
      var p = $('#ns-p').value, gs = picked(), n = L.filter(function (x) { return x.status !== 'off' && (!gs.length || gs.indexOf(x.group || '일반') >= 0); }), left = n.filter(function (x) { return !(x.sent && x.sent[p]); });
      $('#ns-n').textContent = (gs.length ? gs.join('·') : '전체') + ' ' + n.length + '명 중 아직 이 호를 받지 않은 ' + left.length + '명에게 보냅니다. (이미 받은 분께는 다시 보내지 않습니다)';
      if ($('#ns-view')) $('#ns-view').href = p ? '../board/p/press/' + p : '#';
      return left.length;
    }
    [].forEach.call(document.querySelectorAll('#ns-g input'), function (i) {
      i.onchange = function () { var all = document.querySelector('#ns-g input[value="*"]'); if (i.value === '*' && i.checked) [].forEach.call(document.querySelectorAll('#ns-g input'), function (o) { if (o !== all) o.checked = false; }); else if (i.value !== '*' && i.checked) all.checked = false; if (!picked().length && !all.checked) all.checked = true; count(); };
    });
    $('#ns-p').onchange = count; count();
    $('#ns-test').onclick = function () {
      var b = this, p = $('#ns-p').value; if (!p) return; b.disabled = true;
      post({ op: 'send', post: p, test: true }).then(function (d) { C.toast(d.to + '로 테스트 메일을 보냈습니다.'); }).catch(function (e) { C.toast(e.message); }).then(function () { b.disabled = false; });
    };
    $('#ns-go').onclick = function () {
      var b = this, p = $('#ns-p').value, gs = picked(), n = count(); if (!p) return;
      if (!n) return C.toast('보낼 사람이 없습니다.');
      if (!confirm($('#ns-p').selectedOptions[0].textContent + '를 ' + (gs.length ? gs.join('·') : '전체') + ' ' + n + '명에게 보낼까요?')) return;
      b.disabled = true; var sent = 0, fail = 0;
      (function step() {
        $('#ns-st').textContent = '보내는 중… ' + sent + '명 보냄';
        post({ op: 'send', post: p, groups: gs }).then(function (d) {
          sent += d.sent; fail = d.fail;
          if (d.left > 0 && !d.stop) return step();
          $('#ns-st').textContent = '다 보냈습니다: ' + sent + '명' + (fail ? ' · 보내지 못함 ' + fail + '명(목록에 \'발송 실패\'로 표시)' : '');
          b.disabled = false; load(true);
        }).catch(function (e) { $('#ns-st').textContent = '멈춤: ' + e.message + ' (' + sent + '명까지 보냄. 다시 누르면 나머지만 보냅니다)'; b.disabled = false; });
      })();
    };
    [].forEach.call(document.querySelectorAll('#nl-g input'), function (i) {
      i.onchange = function () { var all = document.querySelector('#nl-g input[value="*"]'); if (i.value === '*' && i.checked) [].forEach.call(document.querySelectorAll('#nl-g input'), function (o) { if (o !== all) o.checked = false; }); else if (i.value !== '*' && i.checked) all.checked = false;
        F.g = [].slice.call(document.querySelectorAll('#nl-g input:checked')).map(function (o) { return o.value; }).filter(function (v) { return v !== '*'; }); if (!F.g.length) all.checked = true; drawList(); };
    });
    $('#nl-q').oninput = function () { F.q = this.value; drawList(); };
    $('#nl-off').onchange = function () { F.off = this.checked; drawList(); };
    drawList();
    $('#nl-add').onclick = function () { openForm(null); };
  }
  function drawList() {
    var on = L.filter(function (x) { return x.status !== 'off'; }).length, R = rows();
    $('#nl-list').innerHTML = '<p class="adm-empty" style="margin:0 0 10px">받는 중 ' + on + '명 · 목록 ' + R.length + '명</p>' +
      (R.length ? '<div class="adm-scroll"><table class="adm-table"><thead><tr>' + th('group', '말머리') + th('email', '이메일') + th('name', '이름·소속') + th('memo', '메모') + th('last', '마지막 발송') + '<th></th></tr></thead><tbody>' + R.map(function (x) {
        return '<tr' + (x.status === 'off' ? ' style="opacity:.5"' : '') + '><td class="n"><span class="adm-chip">' + esc(x.group || '일반') + '</span></td><td class="t">' + esc(x.email) + (x.status === 'off' ? ' <span class="adm-chip off">받지 않음</span>' : '') + (x.fail ? ' <span class="adm-chip off">발송 실패</span>' : '') + '</td><td>' + esc([x.name, x.org].filter(Boolean).join(' · ') || '—') + '</td><td><small>' + esc(x.memo || '') + '</small></td><td class="n"><small>' + esc(last(x) || '—') + '</small></td><td class="n"><button class="adm-btn sm" type="button" data-ed="' + esc(x.id) + '">고치기</button> <button class="adm-btn sm del" type="button" data-del="' + esc(x.id) + '">삭제</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="adm-empty">해당하는 수신자가 없습니다.</p>');
    [].forEach.call(document.querySelectorAll('[data-sort]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-sort'); if (S.k === k) S.d = -S.d; else { S.k = k; S.d = k === 'last' ? -1 : 1; } drawList(); }; });
    [].forEach.call(document.querySelectorAll('[data-ed]'), function (b) { b.onclick = function () { openForm(L.filter(function (x) { return x.id === b.getAttribute('data-ed'); })[0]); }; });
    [].forEach.call(document.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () { var x = L.filter(function (y) { return y.id === b.getAttribute('data-del'); })[0]; if (!confirm((x.name || x.email) + '님을 명단에서 지울까요? (받지 않게만 하려면 고치기에서 \'받음\'을 끄세요)')) return; post({ op: 'del', id: x.id }).then(function () { C.toast('지웠습니다.'); load(); }).catch(function (e) { C.toast(e.message); }); };
    });
  }
  function load(keep) {
    var st = keep && $('#ns-st') ? $('#ns-st').textContent : '';
    Promise.all([C.api('newsletter'), fetch('../data/press.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return { posts: [] }; })]).then(function (r) {
      L = r[0].items || []; NL = (r[1].posts || []).filter(function (p) { return p.c === '뉴스레터'; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
      draw(); if (st) $('#ns-st').textContent = st;
    }).catch(function (e) { $('#nl-box').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  load();
};
