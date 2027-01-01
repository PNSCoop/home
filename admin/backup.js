/* 관리자 메뉴 'HDD 백업': ① 새 백업(HDD 이름) ② 폴더째 올리기(끊겨도 이어 올림) ③ 백업 파일 탐색기(검색)
   파일은 저장소에 없고 브라우저가 나스(pns-backup.php)로 바로 보내고 받음. 올린 사람 본인과 슈퍼관리자만 봄 */
window.PNSBackup = function (C) {
  'use strict';
  if (typeof C.main === 'function') { C.main('<div id="bk-root"></div>'); C.main = document.getElementById('bk-root'); }
  var $ = function (s, r) { return (r || document).querySelector(s); }, esc = C.esc;
  var T = null, SETS = [], CUR = null, FILES = [], PATH = '', SORT = { k: 'n', d: 1 }, UP = null, SEL = null;
  var CH = 4 * 1024 * 1024, WORKERS = 3;
  function size(n) { n = +n || 0; return n >= 1073741824 ? (n / 1073741824).toFixed(1) + 'GB' : n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + 'MB' : n >= 1024 ? Math.round(n / 1024) + 'KB' : n + 'B'; }
  function when(s) { var d = typeof s === 'number' ? new Date(s * 1000) : new Date(s); return isNaN(d) ? '' : d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function nfc(s) { return String(s).normalize ? String(s).normalize('NFC') : String(s); }
  function ticket(force) { if (T && !force && Date.now() - T.got < 60 * 60e3) return Promise.resolve(T); return C.api('backup').then(function (d) { d.got = Date.now(); T = d; return d; }); }
  function nas(act, body, again) {
    return ticket(again).then(function (t) {
      return fetch(t.endpoint + '?act=' + act + '&k=' + encodeURIComponent(t.ticket), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) })
        .catch(function () { throw new Error('나스에 연결하지 못했습니다. 나스에 pns-backup.php가 있는지 확인해 주세요.'); });
    }).then(function (r) {
      return r.json().catch(function () { throw new Error('나스 응답을 읽지 못했습니다 (' + r.status + ')'); }).then(function (d) { if (r.ok) return d; if (d.ticket && !again) return nas(act, body, true); throw new Error(d.error || '오류 ' + r.status); });
    });
  }
  /* 한글 초성 */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function cho(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 44032; o += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : s[i]; } return o; }
  var css = document.createElement('style');
  css.textContent = '.bk-steps{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}.bk-steps button{flex:1;min-width:160px;text-align:left;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:12px 14px;font:inherit;cursor:pointer}.bk-steps button b{display:block;font-size:15px}.bk-steps button small{color:var(--ink-3)}.bk-steps button[aria-pressed=true]{border-color:var(--main);box-shadow:inset 0 0 0 1px var(--main)}' +
    '.bk-drop{border:2px dashed var(--line);border-radius:12px;padding:26px;text-align:center;color:var(--ink-3);margin:12px 0}.bk-drop.on{border-color:var(--main);background:rgba(47,91,234,.05)}' +
    '.bk-bar{height:10px;background:var(--line);border-radius:6px;overflow:hidden;margin:8px 0}.bk-bar i{display:block;height:100%;background:var(--main);width:0;transition:width .3s}' +
    '.bk-ex{display:grid;grid-template-columns:240px minmax(0,1fr);gap:14px}.bk-tree{border:1px solid var(--line);border-radius:10px;padding:8px;max-height:70vh;overflow:auto;font-size:14px}.bk-tree button{display:block;width:100%;text-align:left;border:0;background:none;padding:4px 6px;border-radius:6px;cursor:pointer;font:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bk-tree button[aria-current=true]{background:var(--main);color:var(--on-main)}' +
    '.bk-tbl{width:100%;border-collapse:collapse;font-size:14px}.bk-tbl th,.bk-tbl td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}.bk-tbl th{cursor:pointer;user-select:none;white-space:nowrap;font-size:13px;color:var(--ink-3)}.bk-tbl td.n{word-break:break-all}.bk-tbl td.r,.bk-tbl th.r{text-align:right;white-space:nowrap}.bk-tbl tr:hover td{background:rgba(0,0,0,.03)}.bk-tbl .dir{cursor:pointer;font-weight:700}.bk-tbl small{color:var(--ink-3);display:block}' +
    '.bk-crumb{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:8px;font-size:14px}.bk-crumb button{border:0;background:none;color:var(--main);cursor:pointer;font:inherit;padding:2px 4px}.bk-help{font-size:13px;color:var(--ink-3);margin-top:6px;line-height:1.6}.bk-help code{background:rgba(0,0,0,.05);padding:1px 5px;border-radius:4px}' +
    '@media(max-width:760px){.bk-ex{grid-template-columns:1fr}.bk-tree{max-height:200px}}';
  document.head.appendChild(css);

  function shell(step) {
    C.main.innerHTML = '<h1>HDD 백업</h1><p class="lead">외장하드의 폴더와 파일을 통째로 나스에 보관합니다. 올린 사람 본인과 슈퍼관리자만 볼 수 있고, 올리다 끊기면 같은 폴더를 다시 고르면 끊긴 곳부터 이어 올립니다.</p>' +
      '<div class="bk-steps" role="group" aria-label="단계"><button type="button" data-s="new" aria-pressed="' + (step === 'new') + '"><b>① 새 백업</b><small>HDD 이름 정하기</small></button><button type="button" data-s="up" aria-pressed="' + (step === 'up') + '"><b>② 파일 올리기</b><small>폴더째 · 이어 올리기</small></button><button type="button" data-s="ex" aria-pressed="' + (step === 'ex') + '"><b>③ 백업 파일 탐색기</b><small>폴더 보기 · 검색 · 내려받기</small></button></div><div id="bk"></div>';
    C.main.querySelector('.bk-steps').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (UP && UP.run && b.dataset.s !== 'up') { if (!confirm('올리는 중입니다. 다른 화면으로 가면 멈춥니다(나중에 이어 올릴 수 있음). 이동할까요?')) return; UP.stop = true; } go(b.dataset.s); });
  }
  function go(step) { shell(step); if (step === 'new') return viewNew(); if (step === 'up') return viewUp(); return viewEx(); }
  function loadSets() { return nas('sets').then(function (d) { SETS = d.sets || []; SETS.sort(function (a, b) { return String(b.last || b.at).localeCompare(String(a.last || a.at)); }); return d; }); }
  function setOpts(mineOnly, pick) {
    var L = SETS.filter(function (s) { return !mineOnly || s.mine; });
    return L.map(function (s) { var v = s.owner + '/' + s.set; return '<option value="' + esc(v) + '"' + (pick === v ? ' selected' : '') + '>' + esc(s.set) + (s.mine ? '' : ' — ' + esc(s.who || s.owner)) + ' (' + (s.files || 0) + '개 · ' + size(s.bytes) + ')</option>'; }).join('');
  }

  /* ① 새 백업 */
  function viewNew() {
    var box = $('#bk');
    box.innerHTML = '<div class="adm-card"><h2>새 백업 만들기</h2><div class="adm-row"><label for="bk-name">HDD 이름</label><div><input class="adm-in" id="bk-name" maxlength="60" placeholder="예: 외장하드A_2015-2020 자료" style="width:100%"><p class="hint">하드마다 이름을 하나씩 정하세요. 같은 하드는 다음에도 같은 이름을 골라 이어서 올립니다. / \\ 같은 기호는 못 씁니다.</p></div></div>' +
      '<p style="margin-top:14px"><button class="adm-btn pri" id="bk-mk" type="button">만들고 파일 올리기로 →</button></p></div>' +
      '<div class="adm-card"><h2>내 백업</h2><div id="bk-mine"><p class="adm-empty">불러오는 중…</p></div></div>';
    $('#bk-mk').onclick = function () {
      var n = nfc($('#bk-name').value.trim()).replace(/\s+/g, ' ');
      if (!n || /[\/\\\x00-\x1f]/.test(n) || /^[._]/.test(n) || n === '..') return C.toast('HDD 이름을 확인해 주세요. / \\ 는 못 쓰고, 점(.)이나 _로 시작할 수 없습니다.');
      nas('begin', { set: n, files: 0, bytes: 0, src: '' }).then(function () { return loadSets(); }).then(function () { SEL = T.owner + '/' + n; go('up'); }).catch(function (e) { C.toast(e.message); });
    };
    loadSets().then(function () {
      var L = SETS.filter(function (s) { return s.mine; });
      $('#bk-mine').innerHTML = L.length ? '<table class="bk-tbl"><tr><th>HDD 이름</th><th class="r">파일</th><th class="r">크기</th><th>마지막 완료</th><th></th></tr>' + L.map(function (s) { return '<tr><td class="n">' + esc(s.set) + '</td><td class="r">' + (s.files || 0) + '</td><td class="r">' + size(s.bytes) + '</td><td>' + (s.done ? when(s.done) : '<small>아직 없음</small>') + '</td><td class="r"><button class="adm-btn sm" data-up="' + esc(s.owner + '/' + s.set) + '">이어 올리기</button> <button class="adm-btn sm" data-ex="' + esc(s.owner + '/' + s.set) + '">탐색</button></td></tr>'; }).join('') + '</table>' : '<p class="adm-empty">아직 만든 백업이 없습니다.</p>';
      $('#bk-mine').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; SEL = b.dataset.up || b.dataset.ex; go(b.dataset.up ? 'up' : 'ex'); };
    }).catch(function (e) { $('#bk-mine').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }

  /* ② 올리기 */
  function walk(entry, pre, out) {
    return new Promise(function (res) {
      if (entry.isFile) return entry.file(function (f) { out.push({ f: f, p: nfc(pre + f.name) }); res(); }, function () { res(); });
      var rd = entry.createReader(), all = [];
      (function more() { rd.readEntries(function (es) { if (!es.length) return Promise.all(all.map(function (x) { return walk(x, pre + entry.name + '/', out); })).then(res); all = all.concat([].slice.call(es)); more(); }, function () { res(); }); })();
    });
  }
  var SKIP = /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\$RECYCLE\.BIN|System Volume Information)(\/|$)/i;
  function viewUp() {
    var box = $('#bk');
    box.innerHTML = '<div class="adm-card"><h2>파일 올리기</h2><div class="adm-row"><label for="bk-set">HDD</label><div><select class="adm-in" id="bk-set" style="width:100%"><option>불러오는 중…</option></select><p class="hint">목록에 없으면 ① 새 백업에서 먼저 만드세요.</p></div></div>' +
      '<div class="bk-drop" id="bk-drop">외장하드의 폴더를 여기로 끌어 놓거나 <button class="adm-btn sm" type="button" id="bk-pick">폴더 고르기</button> <button class="adm-btn sm" type="button" id="bk-pickf">파일 고르기</button><input type="file" id="bk-dir" webkitdirectory multiple hidden><input type="file" id="bk-fs" multiple hidden><p class="bk-help">하드 전체를 올리려면 하드 안의 폴더들을 한꺼번에 골라 끌어 놓으세요. 폴더 구조 그대로 보관됩니다.<br>같은 폴더를 다시 올리면 이미 올라간 파일은 건너뛰고, 중간에 끊긴 파일은 끊긴 곳부터 이어서 올립니다.</p></div>' +
      '<div id="bk-sum"></div><div id="bk-prog"></div></div>';
    loadSets().then(function () {
      var o = setOpts(true, SEL); $('#bk-set').innerHTML = o || '<option value="">(먼저 ① 새 백업을 만드세요)</option>';
    }).catch(function (e) { C.toast(e.message); });
    var drop = $('#bk-drop');
    $('#bk-pick').onclick = function () { $('#bk-dir').click(); };
    $('#bk-pickf').onclick = function () { $('#bk-fs').click(); };
    $('#bk-dir').onchange = function () { prep([].slice.call(this.files).map(function (f) { return { f: f, p: nfc(f.webkitRelativePath || f.name) }; })); };
    $('#bk-fs').onchange = function () { prep([].slice.call(this.files).map(function (f) { return { f: f, p: nfc(f.name) }; })); };
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('on'); };
    drop.ondragleave = function () { drop.classList.remove('on'); };
    drop.ondrop = function (e) {
      e.preventDefault(); drop.classList.remove('on');
      var items = [].slice.call(e.dataTransfer.items || []).map(function (i) { return i.webkitGetAsEntry && i.webkitGetAsEntry(); }).filter(Boolean), out = [];
      $('#bk-sum').innerHTML = '<p class="adm-empty">폴더를 읽는 중…</p>';
      Promise.all(items.map(function (en) { return walk(en, '', out); })).then(function () { prep(out); });
    };
  }
  function prep(list) {
    list = list.filter(function (x) { return !SKIP.test(x.p) && x.p.split('/').every(function (s) { return s && s !== '.' && s !== '..'; }); });
    var tot = list.reduce(function (a, x) { return a + x.f.size; }, 0), tops = {};
    list.forEach(function (x) { tops[x.p.split('/')[0]] = 1; });
    var v = $('#bk-set').value; if (!v) return C.toast('먼저 HDD를 고르세요.');
    $('#bk-sum').innerHTML = '<p><b>' + list.length.toLocaleString() + '개 파일 · ' + size(tot) + '</b> <small style="color:var(--ink-3)">(' + esc(Object.keys(tops).slice(0, 5).join(', ')) + (Object.keys(tops).length > 5 ? ' 외' : '') + ')</small></p><p><button class="adm-btn pri" id="bk-go" type="button">올리기 시작</button></p>';
    $('#bk-go').onclick = function () { start(v.split('/').slice(1).join('/'), list, tot); };
  }
  function start(set, list, tot) {
    if (UP && UP.run) return;
    UP = { run: true, stop: false, done: 0, skip: 0, bytes: 0, base: 0, err: [], t0: Date.now(), cur: {} };
    window.onbeforeunload = function () { return '올리는 중입니다.'; };
    var pg = $('#bk-prog');
    pg.innerHTML = '<div class="bk-bar"><i id="bk-b"></i></div><p id="bk-st">이미 올라간 파일을 확인하는 중…</p><p id="bk-cur" class="bk-help"></p><p><button class="adm-btn" id="bk-stop" type="button">멈추기</button></p><div id="bk-err"></div>';
    $('#bk-stop').onclick = function () { UP.stop = true; this.disabled = true; this.textContent = '멈추는 중…'; };
    var have = {}, paths = list.map(function (x) { return x.p; }), i = 0;
    function statNext() {
      if (i >= paths.length) return Promise.resolve();
      var part = paths.slice(i, i + 400); i += 400;
      return nas('stat', { set: set, paths: part }).then(function (d) { Object.assign(have, d.have || {}); $('#bk-st').textContent = '이미 올라간 파일을 확인하는 중… ' + Math.min(i, paths.length).toLocaleString() + '/' + paths.length.toLocaleString(); return statNext(); });
    }
    statNext().then(function () {
      return nas('begin', { set: set, files: list.length, bytes: tot, src: Object.keys(list.reduce(function (a, x) { a[x.p.split('/')[0]] = 1; return a; }, {})).join(', ') });
    }).then(function () {
      var q = [];
      list.forEach(function (x) {
        var h = have[x.p], mt = Math.floor((x.f.lastModified || 0) / 1000);
        if (h && h[0] === x.f.size && (x.f.size > 0 || true) && Math.abs(h[1] - mt) <= 2) { UP.skip++; UP.base += x.f.size; return; }
        x.off = h && h[0] < x.f.size && Math.abs(h[1] - mt) > 2 ? h[0] : 0; /* 끊긴 파일(시각이 아직 안 맞음)은 이어서 */
        if (h && h[0] === x.f.size && Math.abs(h[1] - mt) > 2) x.off = 0;
        x.mt = mt; q.push(x);
      });
      UP.q = q; UP.total = tot; draw();
      var tk = setInterval(draw, 700);
      return Promise.all(Array.apply(null, Array(WORKERS)).map(function () { return worker(set); })).then(function () { clearInterval(tk); });
    }).then(function () {
      return UP.stop ? null : nas('done', { set: set });
    }).then(function () {
      UP.run = false; window.onbeforeunload = null; draw();
      $('#bk-st').textContent = UP.stop ? '멈췄습니다. 같은 폴더를 다시 골라 올리기를 누르면 이어서 올립니다.' : '다 올렸습니다. ' + UP.done.toLocaleString() + '개 새로 올림 · ' + UP.skip.toLocaleString() + '개는 이미 있어 건너뜀' + (UP.err.length ? ' · ' + UP.err.length + '개 실패(다시 올리면 그 파일만 다시 시도)' : '');
      $('#bk-stop').remove(); $('#bk-cur').textContent = '';
    }).catch(function (e) { UP.run = false; window.onbeforeunload = null; $('#bk-st').textContent = '멈췄습니다: ' + e.message + ' — 같은 폴더를 다시 올리면 이어서 올립니다.'; });
  }
  function worker(set) {
    var x = UP.q.shift(); if (!x || UP.stop) return Promise.resolve();
    UP.cur[x.p] = 1;
    return putFile(set, x).then(function () { UP.done++; }, function (e) { UP.err.push(x.p + ' — ' + e.message); var b = $('#bk-err'); if (b) b.innerHTML = '<p class="bk-help" style="color:#c43d3d">실패 ' + UP.err.length + '개: ' + esc(UP.err.slice(-3).join(' / ')) + '</p>'; })
      .then(function () { delete UP.cur[x.p]; return worker(set); });
  }
  function putFile(set, x) {
    var f = x.f, off = x.off || 0, tries = 0;
    UP.bytes += off;
    function step() {
      if (UP.stop) return Promise.reject(new Error('멈춤'));
      var end = Math.min(off + CH, f.size), last = end >= f.size ? 1 : 0;
      return ticket().then(function (t) {
        var q = '?act=put&k=' + encodeURIComponent(t.ticket) + '&set=' + encodeURIComponent(set) + '&p=' + encodeURIComponent(x.p) + '&off=' + off + '&mt=' + x.mt + '&last=' + last;
        return fetch(t.endpoint + q, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: f.slice(off, end) });
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 409 && typeof d.size === 'number') { UP.bytes += d.size - off; off = d.size; return off >= f.size ? d : step(); }
        if (d.ticket) { T = null; throw new Error('입장권 갱신'); }
        if (!r.ok) throw new Error(d.error || '나스 오류 ' + r.status); return d; }); })
        .then(function (d) { if (d && typeof d.size === 'number' && d.size !== off) { tries = 0; UP.bytes += d.size - off; off = d.size; } return off < f.size ? step() : d; }, function (e) {
          if (UP.stop) throw e; if (++tries > 6) throw e;
          return new Promise(function (r) { setTimeout(r, 2000 * tries); }).then(step);
        });
    }
    return step();
  }
  function draw() {
    if (!UP || !$('#bk-b')) return;
    var doneB = UP.base + UP.bytes, pct = UP.total ? Math.min(100, doneB / UP.total * 100) : 100, sec = (Date.now() - UP.t0) / 1000, sp = UP.bytes / Math.max(1, sec), left = sp > 0 ? (UP.total - doneB) / sp : 0;
    $('#bk-b').style.width = pct.toFixed(1) + '%';
    if (UP.run) $('#bk-st').textContent = pct.toFixed(1) + '% · ' + size(doneB) + ' / ' + size(UP.total) + ' · 새로 ' + UP.done.toLocaleString() + '개 · 건너뜀 ' + UP.skip.toLocaleString() + '개 · 남은 ' + (UP.q ? UP.q.length : 0).toLocaleString() + '개' + (sp > 0 ? ' · ' + size(sp) + '/초 · 약 ' + (left > 3600 ? Math.round(left / 360) / 10 + '시간' : Math.ceil(left / 60) + '분') + ' 남음' : '');
    $('#bk-cur').textContent = Object.keys(UP.cur).slice(0, 3).join('  ·  ');
  }

  /* ③ 탐색기 */
  function viewEx() {
    var box = $('#bk');
    box.innerHTML = '<div class="adm-card"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
      '<input class="adm-in" id="bk-q" type="search" placeholder="찾기: 이름·폴더·초성(ㅅㄹㄱㅅ) · ext:pdf · -제외 · size>10mb · after:2020-01-01" style="flex:1;min-width:260px" aria-label="백업에서 찾기">' +
      '<label style="font-size:13px;white-space:nowrap"><input type="checkbox" id="bk-all"> 모든 HDD에서 찾기</label><button class="adm-btn sm del" id="bk-delset" type="button" hidden>이 HDD 백업 지우기</button></div>' +
      '<p class="bk-help" id="bk-hint">여러 낱말은 모두 들어간 것만(그리고), <code>"정확한 구절"</code>, <code>-빼기</code>, <code>ext:hwp,pdf</code>, <code>in:폴더이름</code>, <code>size&gt;100mb</code>, <code>size&lt;1mb</code>, <code>after:2019-03</code>, <code>before:2021</code>, 한글 초성(<code>ㅈㅇㅅ</code>)으로 찾을 수 있습니다.</p>' +
      '<div class="bk-ex"><div><nav class="bk-tree bk-drives" id="bk-drv" aria-label="HDD 목록"></nav><nav class="bk-tree" id="bk-tree" aria-label="폴더" style="margin-top:10px"></nav></div><div><div class="bk-crumb" id="bk-crumb"></div><div id="bk-list"><p class="adm-empty">왼쪽에서 HDD를 고르세요.</p></div></div></div></div><iframe name="bk-dl" id="bk-dl" hidden></iframe>';
    loadSets().then(function () {
      drives();
      if (SETS.length) openSet(SEL && SETS.some(function (s) { return s.owner + '/' + s.set === SEL; }) ? SEL : SETS[0].owner + '/' + SETS[0].set);
    }).catch(function (e) { $('#bk-list').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
    $('#bk-drv').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; SEL = b.dataset.v; openSet(SEL); };
    var tq; $('#bk-q').oninput = function () { clearTimeout(tq); tq = setTimeout(render, 200); };
    $('#bk-all').onchange = function () { if (this.checked) loadAll().then(render); else render(); };
    $('#bk-tree').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; PATH = b.dataset.p; $('#bk-q').value = ''; render(); };
    $('#bk-crumb').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; PATH = b.dataset.p; render(); };
    $('#bk-list').onclick = function (e) {
      var th = e.target.closest('th[data-k]'); if (th) { SORT = { k: th.dataset.k, d: SORT.k === th.dataset.k ? -SORT.d : 1 }; return render(); }
      var d = e.target.closest('[data-dir]'); if (d) { PATH = d.dataset.dir; $('#bk-q').value = ''; return render(); }
      var g = e.target.closest('[data-get]'); if (g) return getFile(g.dataset.o, g.dataset.s, g.dataset.get, g.dataset.v === '1');
      var x = e.target.closest('[data-del]'); if (x) { if (!confirm('이 파일을 나스에서 지울까요? 되돌릴 수 없습니다.\n' + x.dataset.del)) return; nas('del', { owner: x.dataset.o, set: x.dataset.s, p: x.dataset.del }).then(function () { C.toast('지웠습니다.'); openSet(CUR.owner + '/' + CUR.set); }).catch(function (er) { C.toast(er.message); }); }
    };
    $('#bk-delset').onclick = function () {
      if (!CUR) return; var n = prompt('백업 "' + CUR.set + '"의 파일 ' + FILES.length.toLocaleString() + '개를 모두 지웁니다. 되돌릴 수 없습니다.\n지우려면 HDD 이름을 그대로 입력하세요.'); if (n === null) return; if (nfc(n).trim() !== nfc(CUR.set).trim()) { C.toast('HDD 이름이 달라서 지우지 않았습니다.'); return; }
      nas('del', { owner: CUR.owner, set: CUR.set }).then(function () { C.toast('지웠습니다.'); SEL = null; viewEx(); }).catch(function (e) { C.toast(e.message); });
    };
  }
  var ALL = null;
  function loadAll() {
    $('#bk-list').innerHTML = '<p class="adm-empty">모든 백업의 목록을 불러오는 중…</p>';
    return Promise.all(SETS.map(function (s) { return nas('files', { owner: s.owner, set: s.set }).then(function (d) { return d.files.map(function (f) { return mk(f, s.owner, s.set); }); }); })).then(function (a) { ALL = [].concat.apply([], a); });
  }
  function mk(f, o, s) { var p = nfc(f[0]), n = p.split('/').pop(); return { p: p, n: n, s: f[1], m: f[2], o: o, set: s, l: p.toLowerCase(), c: cho(p.toLowerCase()), e: (n.lastIndexOf('.') > 0 ? n.slice(n.lastIndexOf('.') + 1) : '').toLowerCase() }; }
  function openSet(v) {
    if (!v) return; var o = v.split('/')[0], s = v.split('/').slice(1).join('/');
    CUR = SETS.filter(function (x) { return x.owner === o && x.set === s; })[0] || { owner: o, set: s }; PATH = ''; ALL = null; $('#bk-all').checked = false;
    $('#bk-delset').hidden = !(CUR.mine || (T && T.super)); drives();
    $('#bk-list').innerHTML = '<p class="adm-empty">파일 목록을 불러오는 중…</p>';
    nas('files', { owner: o, set: s }).then(function (d) { FILES = d.files.map(function (f) { return mk(f, o, s); }); tree(); render(); }).catch(function (e) { $('#bk-list').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }
  function drives() {
    var G = {}; SETS.forEach(function (s) { var k = s.mine ? '내 HDD' : (s.who || s.owner) + '님의 HDD'; (G[k] = G[k] || []).push(s); });
    $('#bk-drv').innerHTML = SETS.length ? Object.keys(G).sort(function (a, b) { return a === '내 HDD' ? -1 : b === '내 HDD' ? 1 : a.localeCompare(b, 'ko'); }).map(function (k) {
      return '<p class="bk-help" style="margin:4px 6px"><b>' + esc(k) + '</b> (' + G[k].length + ')</p>' + G[k].map(function (s) { var v = s.owner + '/' + s.set; return '<button data-v="' + esc(v) + '"' + (CUR && CUR.owner + '/' + CUR.set === v ? ' aria-current="true"' : '') + ' title="' + esc(s.set) + '">💽 ' + esc(s.set) + '<small style="display:block;opacity:.75;font-size:12px;padding-left:22px">' + (s.files || 0).toLocaleString() + '개 · ' + size(s.bytes) + (s.done ? '' : ' · 올리는 중') + '</small></button>'; }).join('');
    }).join('') : '<p class="adm-empty">아직 백업한 HDD가 없습니다.</p>';
  }
  function dirsOf(list) { var D = {}; list.forEach(function (f) { var a = f.p.split('/'); for (var i = 1; i < a.length; i++) D[a.slice(0, i).join('/')] = 1; }); return Object.keys(D).sort(function (a, b) { return a.localeCompare(b, 'ko'); }); }
  function tree() {
    var D = dirsOf(FILES), h = '<button data-p=""' + (PATH === '' ? ' aria-current="true"' : '') + '>💽 ' + esc(CUR.set) + ' (전체)</button>';
    D.forEach(function (d) { var lv = d.split('/').length; if (lv > 4) return; h += '<button data-p="' + esc(d) + '" style="padding-left:' + (6 + lv * 14) + 'px"' + (PATH === d ? ' aria-current="true"' : '') + ' title="' + esc(d) + '">📁 ' + esc(d.split('/').pop()) + '</button>'; });
    $('#bk-tree').innerHTML = h;
  }
  /* 검색어 해석 */
  function parse(q) {
    var R = { inc: [], exc: [], ext: null, inn: [], min: -1, max: -1, after: 0, before: 0 }, m, re = /(-?)("([^"]+)"|\S+)/g;
    function num(s) { var x = /^([\d.]+)\s*(kb|mb|gb|b)?$/i.exec(s); if (!x) return -1; return parseFloat(x[1]) * ({ b: 1, kb: 1024, mb: 1048576, gb: 1073741824 }[(x[2] || 'b').toLowerCase()]); }
    function dt(s, end) { var x = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/.exec(s); if (!x) return 0; var d = new Date(+x[1], x[2] ? x[2] - 1 : (end ? 11 : 0), x[3] ? +x[3] : (end ? (x[2] ? new Date(+x[1], +x[2], 0).getDate() : 31) : 1), end ? 23 : 0, end ? 59 : 0); return d.getTime() / 1000; }
    while ((m = re.exec(nfc(q).toLowerCase()))) {
      var neg = m[1] === '-', w = m[3] || m[2], k;
      if ((k = /^ext:(.+)$/.exec(w))) { R.ext = k[1].split(',').map(function (x) { return x.replace(/^\./, ''); }); continue; }
      if ((k = /^in:(.+)$/.exec(w))) { R.inn.push(k[1]); continue; }
      if ((k = /^size([<>])(.+)$/.exec(w))) { var v = num(k[2]); if (v >= 0) { if (k[1] === '>') R.min = v; else R.max = v; } continue; }
      if ((k = /^after:(.+)$/.exec(w))) { R.after = dt(k[1], false); continue; }
      if ((k = /^before:(.+)$/.exec(w))) { R.before = dt(k[1], true); continue; }
      (neg ? R.exc : R.inc).push(w);
    }
    return R;
  }
  function hit(f, w) { if (f.l.indexOf(w) >= 0) return true; return /^[ㄱ-ㅎ]+$/.test(w) && f.c.indexOf(w) >= 0; }
  function match(f, R) {
    if (R.ext && R.ext.indexOf(f.e) < 0) return false;
    if (R.min >= 0 && f.s < R.min) return false; if (R.max >= 0 && f.s > R.max) return false;
    if (R.after && f.m < R.after) return false; if (R.before && f.m > R.before) return false;
    for (var i = 0; i < R.inn.length; i++) { var dir = f.l.slice(0, f.l.lastIndexOf('/') + 1); if (dir.indexOf(R.inn[i]) < 0) return false; }
    for (i = 0; i < R.inc.length; i++) if (!hit(f, R.inc[i])) return false;
    for (i = 0; i < R.exc.length; i++) if (hit(f, R.exc[i])) return false;
    return true;
  }
  function mark(s, R) {
    var t = esc(s); R.inc.filter(function (w) { return !/^[ㄱ-ㅎ]+$/.test(w); }).forEach(function (w) { var rx = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;').replace(/</g, '&lt;'), 'gi'); t = t.replace(rx, function (x) { return '<mark>' + x + '</mark>'; }); }); return t;
  }
  function sorter(a, b) { var k = SORT.k, x = a[k], y = b[k]; if (a.dir !== b.dir) return a.dir ? -1 : 1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'ko', { numeric: true })) * SORT.d; }
  function head(cols) { return '<tr>' + cols.map(function (c) { return '<th data-k="' + c[0] + '"' + (c[2] ? ' class="r"' : '') + '>' + c[1] + (SORT.k === c[0] ? (SORT.d > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '<th></th></tr>'; }
  function row(f, R, showPath) {
    var v = /\.(jpe?g|png|gif|webp|pdf|txt)$/i.test(f.n), own = (CUR && CUR.mine) || (T && T.super);
    return '<tr><td class="n">📄 <a href="#" data-get="' + esc(f.p) + '" data-o="' + esc(f.o) + '" data-s="' + esc(f.set) + '">' + (R ? mark(f.n, R) : esc(f.n)) + '</a>' + (showPath ? '<small>' + (ALL ? esc(f.set) + ' › ' : '') + (R ? mark(f.p.slice(0, f.p.length - f.n.length), R) : esc(f.p)) + '</small>' : '') + '</td><td class="r">' + size(f.s) + '</td><td>' + when(f.m) + '</td><td class="r">' +
      (v ? '<button class="adm-btn sm" data-get="' + esc(f.p) + '" data-o="' + esc(f.o) + '" data-s="' + esc(f.set) + '" data-v="1">보기</button> ' : '') + '<button class="adm-btn sm" data-get="' + esc(f.p) + '" data-o="' + esc(f.o) + '" data-s="' + esc(f.set) + '">받기</button>' + (own && !ALL ? ' <button class="adm-btn sm del" data-del="' + esc(f.p) + '" data-o="' + esc(f.o) + '" data-s="' + esc(f.set) + '" aria-label="지우기">✕</button>' : '') + '</td></tr>';
  }
  function render() {
    if (!CUR) return; tree();
    var q = $('#bk-q').value.trim(), L = $('#bk-list');
    var crumb = '<button data-p="">' + esc(CUR.set) + '</button>'; if (PATH) PATH.split('/').forEach(function (s, i, a) { crumb += ' › <button data-p="' + esc(a.slice(0, i + 1).join('/')) + '">' + esc(s) + '</button>'; });
    if (q) {
      var R = parse(q), src = ALL || FILES, pre = !ALL && PATH ? PATH.toLowerCase() + '/' : '';
      var res = src.filter(function (f) { return (!pre || f.l.indexOf(pre) === 0) && match(f, R); });
      $('#bk-crumb').innerHTML = (ALL ? '모든 백업' : crumb) + ' · 찾은 파일 <b>' + res.length.toLocaleString() + '</b>개 · ' + size(res.reduce(function (a, f) { return a + f.s; }, 0));
      res.sort(sorter);
      L.innerHTML = res.length ? '<table class="bk-tbl">' + head([['n', '이름'], ['s', '크기', 1], ['m', '수정한 날']]) + res.slice(0, 1000).map(function (f) { return row(f, R, true); }).join('') + '</table>' + (res.length > 1000 ? '<p class="bk-help">앞의 1,000개만 보입니다. 낱말을 더 넣어 좁혀 보세요.</p>' : '') : '<p class="adm-empty">찾은 파일이 없습니다.</p>';
      return;
    }
    $('#bk-crumb').innerHTML = crumb;
    var pre2 = PATH ? PATH + '/' : '', dirs = {}, files = [];
    FILES.forEach(function (f) { if (f.p.indexOf(pre2) !== 0) return; var rest = f.p.slice(pre2.length), i = rest.indexOf('/'); if (i < 0) files.push(f); else { var d = rest.slice(0, i), x = dirs[d] || (dirs[d] = { n: d, s: 0, m: 0, c: 0, dir: true }); x.s += f.s; x.c++; if (f.m > x.m) x.m = f.m; } });
    var rows = Object.keys(dirs).map(function (k) { return dirs[k]; }).concat(files).sort(sorter);
    L.innerHTML = rows.length ? '<table class="bk-tbl">' + head([['n', '이름'], ['s', '크기', 1], ['m', '수정한 날']]) + rows.map(function (x) {
      return x.dir ? '<tr><td class="n dir" data-dir="' + esc(pre2 + x.n) + '">📁 ' + esc(x.n) + '<small>파일 ' + x.c.toLocaleString() + '개</small></td><td class="r">' + size(x.s) + '</td><td>' + when(x.m) + '</td><td></td></tr>' : row(x, null, false);
    }).join('') + '</table>' : '<p class="adm-empty">비어 있는 폴더입니다.</p>';
  }
  function getFile(o, s, p, view) {
    ticket().then(function (t) {
      var f = document.createElement('form'); f.method = 'POST'; f.target = view ? '_blank' : 'bk-dl'; f.action = t.endpoint + '?act=get';
      [['k', t.ticket], ['owner', o], ['set', s], ['p', p], ['view', view ? '1' : '0']].forEach(function (v) { var i = document.createElement('input'); i.type = 'hidden'; i.name = v[0]; i.value = v[1]; f.appendChild(i); });
      document.body.appendChild(f); f.submit(); f.remove(); if (!view) C.toast('내려받기를 시작합니다.');
    }).catch(function (e) { C.toast(e.message); });
  }

  if (!C.live) { C.main.innerHTML = '<h1>HDD 백업</h1><p class="adm-empty">연결 뒤에 쓸 수 있습니다.</p>'; return; }
  C.main.innerHTML = '<h1>HDD 백업</h1><p class="adm-empty">불러오는 중…</p>';
  Promise.race([ticket(), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('서버 응답이 늦습니다. 잠시 뒤 다시 눌러 주세요.')); }, 15000); })]).then(function () { go(SEL ? 'ex' : 'new'); }).catch(function (e) { C.main.innerHTML = '<h1>HDD 백업</h1><p class="adm-empty">' + esc(e.message) + '</p>'; });
};
