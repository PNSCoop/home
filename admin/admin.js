/* 사람과세상 관리자 화면 (3단계: 화면과 동작)
   - 저장은 API 연결 전까지 '저장 대기'에 쌓입니다. 4단계에서 Cloudflare 중계 프로그램을 통해 GitHub에 한 번에 저장합니다.
   - API.mode: 'preview'(연결 전) | 'live'(연결 후) */
(function () {
  'use strict';
  var ROOT = '../';
  var MEDIA = 'https://pnscoop.github.io/home-media/';
  /* API.mode: 'preview'(github.io에서 열었을 때) | 'live'(Cloudflare에서 로그인했을 때) */
  var TODAY = new Date().toISOString().slice(0, 10);
  var BOARDS = {
    notice: { name: '공지사항', cats: ['공지', '모집'] },
    news:   { name: '사회연대경제 소식', cats: ['공통', '사회적기업', '협동조합', '사회적가치', '창업', '기타'] },
    data:   { name: '자료실', cats: ['기관', '사회적기업', '협동조합', '소셜벤처'] },
    blog:   { name: '블로그', cats: ['활동', '사회적기업', '협동조합', '사회적가치', '인터뷰', '카드뉴스'] },
    insight: { name: '인사이트 칼럼', cats: ['창업·성장 인사이트', '교육 인사이트', '현장 노트', '정책 읽기', '연구·아티클', '기업 이야기'] },
    press:  { name: '보도자료·뉴스레터', cats: ['보도자료', '언론보도', '뉴스레터'] }
  };
  var VCATS = { cert: '인증·지정 교육', startup: '창업 교육·안내', teams: '창업팀 소개', biz: '사업 안내', story: '현장 이야기', esg: 'ESG', esgc: 'SVI×ESG 강좌' };
  var USER = { email: '', name: '관리자', role: 'super' }; /* 연결되면 로그인한 직원 정보로 바뀝니다 */

  /* ---------- 공통 ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function getJSON(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function toast(m) { var t = $('#adm-toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function main(html) { $('#adm-main').innerHTML = html; window.scrollTo(0, 0); }
  function stamp() { var d = new Date(); function p(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }
  function status(r) {
    if (!r) return null; if (typeof r === 'string') return r;
    if (r.s && TODAY < r.s) return 'soon';
    if (r.e) { if (TODAY > r.e) return 'closed'; return (new Date(r.e) - new Date(TODAY)) / 864e5 <= 3 ? 'urgent' : 'open'; }
    return null;
  }
  var ST = { soon: '모집 예정', open: '모집 중', urgent: '마감 임박', closed: '마감', unknown: '일정 확인' };

  /* ---------- 저장 (API) ---------- */
  var API = {
    mode: 'preview',
    pending: [], /* {path, kind:'json'|'blob'|'delete', data, label} */
    queue: function (path, kind, data, label) {
      API.pending = API.pending.filter(function (x) { return x.path !== path; });
      API.pending.push({ path: path, kind: kind, data: data, label: label, at: new Date().toLocaleString('ko-KR') });
      var n = $('#adm-pending-n'); n.textContent = API.pending.length; n.classList.toggle('on', API.pending.length > 0);
    },
    commit: function (message) {
      if (API.mode === 'preview') { toast('저장 대기에 담았습니다. (미리보기 모드라 홈페이지에는 반영되지 않습니다)'); return Promise.resolve(false); }
      if (API.busy) return API.busy;
      toast('저장하는 중…');
      API.busy = flush(message).then(function (r) {
        API.busy = null; upDone(); API.pending = API.pending.filter(function (x) { return r.sent.indexOf(x) < 0; }); cache = {};
        var n = $('#adm-pending-n'); n.textContent = API.pending.length; n.classList.toggle('on', API.pending.length > 0);
        toast('저장했습니다. 1~2분 뒤 홈페이지에 반영됩니다.'); return true;
      }).catch(function (e) { API.busy = null; upDone(); toast('저장하지 못했습니다: ' + e.message + ' (저장 대기에 남아 있습니다)'); return false; });
      return API.busy;
    }
  };

  function isAdmin() { return USER && (USER.role === 'super' || USER.role === 'admin'); }
  /* ---------- 새 소식 표시: 로그인한 사람이 아직 열어 보지 않은 메뉴에 new ---------- */
  var NEWS = { latest: {}, seen: null };
  function seenKey() { return 'pnsSeen:' + ((USER && USER.email) || 'preview'); }
  function isNew(r) { var l = NEWS.latest[r]; return !!(l && NEWS.seen && String(NEWS.seen[r] || '') < l); }
  function markSeen(r) { if (NEWS.seen && NEWS.latest[r] && isNew(r)) { NEWS.seen[r] = NEWS.latest[r]; try { localStorage.setItem(seenKey(), JSON.stringify(NEWS.seen)); } catch (e) {} } paintNew(); }
  function paintNew() {
    $$('#adm-nav a[data-r]').forEach(function (a) { var r = a.getAttribute('data-r'), on = isNew(r), e = a.querySelector('.adm-new'); if (on && !e) a.insertAdjacentHTML('beforeend', '<em class="adm-new">new</em>'); else if (!on && e) e.remove(); });
    $$('#adm-nav .adm-grp').forEach(function (g) { g.classList.toggle('has-new', !!g.querySelector('.adm-new')); });
    $$('#adm-main a.adm-stat[href^="#"]').forEach(function (a) { a.classList.toggle('is-new', isNew(a.getAttribute('href').slice(1))); });
    $$('#adm-main [data-new-r]').forEach(function (el) { var r = el.getAttribute('data-new-r'); el.classList.toggle('is-new', !!(NEWS.seen && String(NEWS.seen[r] || '') < el.getAttribute('data-new-at'))); });
  }
  function refreshNew() {
    var ks = Object.keys(BOARDS), jobs = ks.map(function (k) { return board(k).then(function (d) { var m = ''; (d.posts || []).forEach(function (x) { if (x.at && x.at > TODAY) return; var v = String(x.d || '') + ' ' + x.id; if (v > m) m = v; }); NEWS.latest['board/' + k] = m; }).catch(function () {}); });
    if (API.mode === 'live') jobs.push(api('summary').then(function (sm) { if (sm && sm.last) Object.keys(sm.last).forEach(function (k) { if (sm.last[k]) NEWS.latest['inbox/' + k] = sm.last[k]; }); }).catch(function () {}));
    return Promise.all(jobs).then(function () {
      try { NEWS.seen = JSON.parse(localStorage.getItem(seenKey()) || 'null'); } catch (e) { NEWS.seen = null; }
      if (!NEWS.seen) { NEWS.seen = JSON.parse(JSON.stringify(NEWS.latest)); try { localStorage.setItem(seenKey(), JSON.stringify(NEWS.seen)); } catch (e) {} }
      markSeen((location.hash || '#home').slice(1));
    });
  }
  (function navInit() {
    var KEY = 'pnsAdmNavOpen', st = {};
    try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    document.querySelectorAll('#adm-nav .adm-grp').forEach(function (g) {
      var k = g.getAttribute('data-g'); g.open = st[k] !== undefined ? st[k] : (k === 'board' || k === 'inbox');
      g.addEventListener('toggle', function () { st[k] = g.open; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} });
    });
    var q = document.getElementById('adm-nav-q');
    if (q) q.addEventListener('input', function () {
      var v = q.value.trim(), nav = document.getElementById('adm-nav'); nav.classList.toggle('q', !!v);
      document.querySelectorAll('#adm-nav .adm-grp').forEach(function (g) { var any = false; g.querySelectorAll('a').forEach(function (a) { var hit = !v || a.textContent.indexOf(v) >= 0; a.hidden = !hit; if (hit) any = true; }); g.hidden = !any; if (v && any) g.open = true; });
    });
  })();
  function api(path, opt) {
    return fetch('../api/' + path, Object.assign({ credentials: 'same-origin' }, opt || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; });
    });
  }
  function b64(blob) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.onerror = rej; fr.readAsDataURL(blob); }); }
  /* 나스로 바로 올리기: 4MB 조각으로 나눠 보내므로 파일 크기 제한이 없습니다 */
  function nasSign(act, paths) { return api('nas-sign', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ act: act, paths: paths }) }); }
  function nasUrl(base, path) { return base + '/' + path.split('/').map(encodeURIComponent).join('/'); }
  function nasPut(file, item, endpoint, onProg) {
    var CH = 4 * 1024 * 1024, off = 0, size = file.size, tries = 0;
    function step() {
      var q = '?act=put&path=' + encodeURIComponent(item.path) + '&off=' + off + '&exp=' + item.exp + '&sig=' + item.sig;
      return fetch(endpoint + q, { method: 'POST', body: file.slice(off, Math.min(off + CH, size)) }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('나스 오류 ' + r.status)); return d; });
      }).then(function (d) { tries = 0; off = d.size; if (onProg) onProg(Math.min(1, off / (size || 1))); return off < size ? step() : d; }, function (e) {
        if (++tries > 3) throw e; /* 조각 하나가 실패하면 3번까지 잠깐 쉬었다 다시 보냄 */
        return new Promise(function (r) { setTimeout(r, 1500 * tries); }).then(step);
      });
    }
    return size ? step() : fetch(endpoint + '?act=put&path=' + encodeURIComponent(item.path) + '&off=0&exp=' + item.exp + '&sig=' + item.sig, { method: 'POST', body: '' });
  }
  function nasDel(path) {
    return nasSign('del', [path]).then(function (s) {
      var it = s.items[0];
      return fetch(s.endpoint + '?act=del&path=' + encodeURIComponent(it.path) + '&exp=' + it.exp + '&sig=' + it.sig, { method: 'POST' }).then(function (r) { if (!r.ok) throw new Error('나스에서 지우지 못했습니다 ' + r.status); });
    });
  }
  function safeName(n) { return String(n).replace(/[\\/:*?"<>|#%]/g, '_').replace(/\.{2,}/g, '.').replace(/^\.+/, '_').slice(-150); }
  function repoName(n) { return safeName(n).replace(/[^\w\-.가-힣]/g, '_').replace(/_+/g, '_').replace(/\.{2,}/g, '.'); }
  /* json 안의 모든 files 배열을 돌며 첨부 항목에 fn 적용 (글 첨부, 임팩트 보고서 등) */
  function eachFile(o, fn, d) {
    if (!o || typeof o !== 'object' || (d || 0) > 6) return;
    if (Array.isArray(o)) { o.forEach(function (x) { eachFile(x, fn, (d || 0) + 1); }); return; }
    Object.keys(o).forEach(function (k) { if (k === 'files' && Array.isArray(o[k])) o[k].forEach(function (f) { if (f && typeof f === 'object') fn(f); }); else if (o[k] && typeof o[k] === 'object') eachFile(o[k], fn, (d || 0) + 1); });
  }
  /* 올리는 중 표시: 화면에 #ib-drop(임팩트 보고서 칸)이 있으면 진행 상황을 보여 줌 */
  var UP = null, UPQ = null;
  function drawQ() {
    var box = document.getElementById('ib-q'); if (!box) return;
    if (!UPQ) { box.innerHTML = ''; var d0 = document.getElementById('ib-drop'); if (d0) d0.classList.remove('busy'); return; }
    var n = UPQ.length, ok = UPQ.filter(function (q) { return q.st === 'ok'; }).length, bad = UPQ.filter(function (q) { return q.st === 'fail'; }).length, dz = document.getElementById('ib-drop');
    if (dz) { dz.classList.toggle('busy', !UPQ.done); dz.querySelector('b').textContent = UPQ.done ? '올리기 완료 · ' + ok + '개' + (bad ? ' · 실패 ' + bad + '개' : '') + ' — 또 놓으면 이어서 올립니다' : '올리는 중 ' + (ok + bad) + ' / ' + n + ' — 창을 닫거나 새로 고치지 마세요'; }
    box.innerHTML = '<ul class="ib-q">' + UPQ.map(function (q, i) { return '<li class="' + q.st + '"><span>' + esc(q.f.name) + ' <small>' + Math.round(q.f.size / 1048576 * 10) / 10 + 'MB</small></span><em>' + (q.st === 'ok' ? '✓ 업로드 완료' : q.st === 'fail' ? '✕ 실패' + (q.err ? ': ' + esc(q.err) : '') + (UPQ.done ? ' <button type="button" class="adm-btn sm" data-rt="' + i + '">재시도</button>' : '') : q.st === 'up' ? '올리는 중 ' + Math.round(q.pc * 100) + '%' : '대기') + '</em><i style="width:' + Math.round((q.st === 'ok' ? 1 : q.pc) * 100) + '%"></i></li>'; }).join('') + '</ul>';
    var fails = UPQ.filter(function (q) { return q.st === 'fail'; });
    if (UPQ.done && fails.length) box.insertAdjacentHTML('beforeend', '<p class="ib-retry"><button type="button" class="adm-btn" id="ib-retry">실패한 파일 ' + fails.length + '개 다시 올리기</button></p>');
    box.querySelectorAll('[data-rt]').forEach(function (b) { b.onclick = function () { var q = UPQ[+b.getAttribute('data-rt')]; if (q && window.PNSImpactUpload) window.PNSImpactUpload([q.f]); }; });
    var rb = document.getElementById('ib-retry'); if (rb) rb.onclick = function () { if (window.PNSImpactUpload) window.PNSImpactUpload(fails.map(function (q) { return q.f; })); };
  }
  function upProg(i, n, name, pc) { UP = { i: i, n: n, name: name, pc: pc }; window.onbeforeunload = function () { return '파일을 올리는 중입니다.'; }; var d = document.getElementById('ib-drop'); if (!d) return; d.classList.add('busy'); d.querySelector('b').textContent = '올리는 중 ' + (i + 1) + ' / ' + n + ' · ' + Math.round(pc * 100) + '%'; d.querySelector('span').textContent = name + ' — 다 올라갈 때까지 이 창을 닫거나 새로 고치지 마세요. 그동안 놓은 파일은 받지 않습니다.'; }
  function upDone() { UP = null; window.onbeforeunload = null; var d = document.getElementById('ib-drop'); if (!d) return; d.classList.remove('busy'); d.querySelector('b').textContent = '결과보고서를 끌어다 놓으면 바로 올라갑니다'; d.querySelector('span').textContent = 'PDF·한글·엑셀·PPT 모두 됩니다 · 여러 개 한꺼번에 · 연도·사업명은 적지 않아도 됩니다(Claude가 보고서를 읽고 채웁니다)'; }
  function flush(message) {
    var P = API.pending.slice();
    /* 1) 첨부파일을 먼저 나스(첨부파일/new/글번호/)에 올리고 주소를 글에 넣음 */
    var ups = P.filter(function (x) { return x.kind === 'blob' && /^files\//.test(x.path); });
    var paths = ups.map(function (x) { var a = x.path.split('/'); if (a[1] === 'impact') return 'new/임팩트보고서/' + a.slice(2, -1).map(safeName).join('/') + '/' + safeName(a[a.length - 1]); return 'new/' + a[1] + '/' + safeName(a.slice(2).join('/')); });
    return (ups.length ? nasSign('put', paths).catch(function (e) { if (ups.every(function (x) { return /^files\/impact\//.test(x.path); })) return { items: paths.map(function () { return {}; }), endpoint: '', base: '' }; throw e; }) : Promise.resolve(null)).then(function (sg) {
      return ups.reduce(function (pr, x, i) {
        return pr.then(function () {
          toast('첨부 올리는 중 ' + (i + 1) + '/' + ups.length + ': ' + x.data.name); upProg(i, ups.length, x.data.name, 0);
          return nasPut(x.data, sg.items[i], sg.endpoint, function (pc) { upProg(i, ups.length, x.data.name, pc); }).then(function () {
            var url = nasUrl(sg.base, paths[i]);
            P.forEach(function (y) { if (y.kind === 'json' && y.data) eachFile(y.data, function (f) { if (f.pendingUpload === x.path) { f.url = url; delete f.pendingUpload; } }); });
          }).catch(function (err) {
            if (!/^files\/impact\//.test(x.path)) throw err;
            /* 나스에 못 올리면 임팩트 보고서는 비공개 저장소에 대신 저장 */
            var pp = 'impact-reports/' + x.path.replace(/^files\/impact\//, '');
            P.push({ path: 'private:' + pp, kind: 'blob', data: x.data, label: x.label });
            P.forEach(function (y) { if (y.kind === 'json' && y.data) eachFile(y.data, function (f) { if (f.pendingUpload === x.path) { f.private = pp; delete f.pendingUpload; } }); });
          });
        });
    }, Promise.resolve()).then(function () {
      /* 2) 나머지를 한 번에 GitHub에 저장 */
      return Promise.all(P.filter(function (x) { return !/^files\//.test(x.path); }).map(function (x) {
        var target = 'home', path = x.path;
        if (/^home-media:/.test(path)) { target = 'media'; path = path.replace(/^home-media:/, ''); }
        else if (/^private:/.test(path)) { target = 'private'; path = path.replace(/^private:/, ''); }
        else if (/^review:/.test(path)) { target = 'private'; path = 'reviews/' + path.replace(/^review:/, '') + '.json'; }
        if (x.kind === 'delete') return { target: target, path: path, delete: true };
        if (x.kind === 'blob') return b64(x.data).then(function (c) { return { target: target, path: path, base64: c }; });
        return { target: target, path: path, text: JSON.stringify(x.data, null, path.indexOf('data/posts/') === 0 ? 0 : 1) };
      }));
    });
    }).then(function (files) { return api('commit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: message, files: files }) }); }).then(function (r) { r.sent = P; return r; });
  }

  /* ---------- 데이터 ---------- */
  var cache = {};
  function board(b) { return cache[b] ? Promise.resolve(cache[b]) : getJSON(ROOT + 'data/' + b + '.json').then(function (d) { cache[b] = d; return d; }); }
  function post(b, id) {
    var pend = API.pending.filter(function (x) { return x.path === 'data/posts/' + b + '/' + id + '.json'; })[0];
    if (pend) return Promise.resolve(pend.data);
    return getJSON(ROOT + 'data/posts/' + b + '/' + encodeURIComponent(id) + '.json');
  }

  /* ---------- 라우터 ---------- */
  var editor = null, blobs = {}; /* blob URL -> {path, blob} */
  function route() {
    var h = location.hash.replace(/^#/, '') || 'home', parts = h.split('/');
    $$('#adm-nav a').forEach(function (a) { a.toggleAttribute('aria-current', false); if (h.indexOf(a.getAttribute('data-r')) === 0 && a.getAttribute('data-r') !== 'home' || (h === 'home' && a.getAttribute('data-r') === 'home')) a.setAttribute('aria-current', 'page'); });
    $('#adm-nav').classList.remove('open');
    markSeen(h);
    $$('#adm-nav .adm-grp').forEach(function (g) { var cur = !!g.querySelector('a[aria-current]'); g.classList.toggle('has-cur', cur); if (cur) g.open = true; });
    if (editor && editor.destroy) { try { editor.destroy(); } catch (e) {} editor = null; }
    var v = parts[0];
    if (v === 'board' && parts[1] === 'archive') return viewArchive();
    if (v === 'board' && BOARDS[parts[1]]) return viewBoard(parts[1]);
    if (v === 'write' && BOARDS[parts[1]]) return viewWrite(parts[1], parts[2]);
    if (v === 'banners') return viewBanners();
    if (v === 'videos') return viewVideos();
    if (v === 'partners') return viewPartners();
    if (v === 'impact' && parts[1] === 'docs') return viewImpactDocs();
    if (v === 'impact') return viewImpact();
    if (v === 'chatbot') return viewChatbot();
    if (v === 'settings') return viewSettings();
    if (v === 'share') return viewShare();
    if (v === 'backup') { if (USER.role === 'guest') { main('<p class="adm-empty">정식 직원만 쓸 수 있는 메뉴입니다.</p>'); return; } return window.PNSBackup({ main: main, api: api, esc: esc, toast: toast, live: API.mode === 'live' }); }
    if (v === 'jandi') return window.PNSJandi({ main: main, api: api, esc: esc, toast: toast, live: API.mode === 'live' });
    if (v === 'templates') { if (USER.role === 'guest') { main('<p class="adm-empty">정식 직원만 볼 수 있는 메뉴입니다.</p>'); return; } return window.PNSTemplates({ main: main, api: api, esc: esc, toast: toast, live: API.mode === 'live' }); }
    if (v === 'newsletter') return window.PNSNewsletter({ main: main, api: api, esc: esc, toast: toast, live: API.mode === 'live', isAdmin: isAdmin() });
    if (v === 'staff') return viewStaff();
    if (v === 'pending') return viewPending();
    if (v === 'stats') return viewStats();
    if (v === 'report') return viewReport();
    if (v === 'reports') return viewReports(parts[1]);
    if (v === 'inbox' && (parts[1] === 'apply' || parts[1] === 'donate' || parts[1] === 'pool' || parts[1] === 'check' || parts[1] === 'partner')) return viewInbox(parts[1]);
    if (v === 'inbox' && parts[1] === 'subscribe') return viewSubs();
    return viewHome();
  }

  /* ---------- 방문 통계 ---------- */
  var C1 = '#2f5f9e', C2 = '#c98a06';
  var REG = { 'Seoul': '서울', 'Gyeonggi-do': '경기', 'Incheon': '인천', 'Busan': '부산', 'Daegu': '대구', 'Gwangju': '광주', 'Daejeon': '대전', 'Ulsan': '울산', 'Sejong': '세종', 'Sejong-si': '세종', 'Gangwon-do': '강원', 'Gangwon': '강원', 'Chungcheongbuk-do': '충북', 'North Chungcheong': '충북', 'Chungcheongnam-do': '충남', 'South Chungcheong': '충남', 'Jeollabuk-do': '전북', 'Jeonbuk State': '전북', 'North Jeolla': '전북', 'Jeollanam-do': '전남', 'South Jeolla': '전남', 'Gyeongsangbuk-do': '경북', 'North Gyeongsang': '경북', 'Gyeongsangnam-do': '경남', 'South Gyeongsang': '경남', 'Jeju-do': '제주', 'Jeju': '제주' };
  var SRC = { direct: '직접 방문·즐겨찾기', 'naver-search': '네이버 검색', naver: '네이버(블로그·카페 등)', google: '구글', daum: '다음', kakao: '카카오톡·카카오', bing: '빙', facebook: '페이스북', instagram: '인스타그램', youtube: '유튜브', newsletter: '뉴스레터(스티비)', blog: '블로그', other: '그 밖의 사이트' };
  var EVN = { download: '첨부파일 내려받기', outbound: '바깥 사이트로 이동', banner: '배너 누름', click: '버튼 누름', tel: '전화 걸기', mail: '메일 보내기', 'form-start': '신청서 작성 시작', 'form-ok': '신청서 제출', '404': '없는 주소로 들어옴 (고칠 링크 확인)' };
  var CITY = {"Tongjin": "김포 통진읍", "Gimpo-si": "김포시", "Bongdam": "화성 봉담읍", "Hyangnam": "화성 향남읍", "Namyang": "화성 남양읍", "Jinjeop": "남양주 진접읍", "Hwado": "남양주 화도읍", "Opo": "광주 오포읍", "Gwangtan": "파주 광탄면", "Munsan": "파주 문산읍", "Suwon": "수원", "Seongnam": "성남", "Goyang": "고양", "Yongin": "용인", "Bucheon": "부천", "Ansan": "안산", "Anyang": "안양", "Hwaseong": "화성", "Namyangju": "남양주", "Uijeongbu": "의정부", "Siheung": "시흥", "Pyeongtaek": "평택", "Gimpo": "김포", "Gwangmyeong": "광명", "Paju": "파주", "Gunpo": "군포", "Gwangju-si": "광주", "Hanam": "하남", "Osan": "오산", "Icheon": "이천", "Anseong": "안성", "Uiwang": "의왕", "Yangju": "양주", "Guri": "구리", "Pocheon": "포천", "Dongducheon": "동두천", "Gwacheon": "과천", "Yeoju": "여주", "Yangpyeong": "양평", "Gapyeong": "가평", "Yeoncheon": "연천", "Chuncheon": "춘천", "Wonju": "원주", "Gangneung": "강릉", "Donghae": "동해", "Taebaek": "태백", "Sokcho": "속초", "Samcheok": "삼척", "Hongcheon": "홍천", "Hoengseong": "횡성", "Yeongwol": "영월", "Pyeongchang": "평창", "Jeongseon": "정선", "Cheorwon": "철원", "Hwacheon": "화천", "Yanggu": "양구", "Inje": "인제", "Goseong": "고성", "Yangyang": "양양", "Cheongju": "청주", "Chungju": "충주", "Jecheon": "제천", "Boeun": "보은", "Okcheon": "옥천", "Yeongdong": "영동", "Jeungpyeong": "증평", "Jincheon": "진천", "Goesan": "괴산", "Eumseong": "음성", "Danyang": "단양", "Cheonan": "천안", "Gongju": "공주", "Boryeong": "보령", "Asan": "아산", "Seosan": "서산", "Nonsan": "논산", "Gyeryong": "계룡", "Dangjin": "당진", "Geumsan": "금산", "Buyeo": "부여", "Seocheon": "서천", "Cheongyang": "청양", "Hongseong": "홍성", "Yesan": "예산", "Taean": "태안", "Jeonju": "전주", "Gunsan": "군산", "Iksan": "익산", "Jeongeup": "정읍", "Namwon": "남원", "Gimje": "김제", "Wanju": "완주", "Jinan": "진안", "Muju": "무주", "Jangsu": "장수", "Imsil": "임실", "Sunchang": "순창", "Gochang": "고창", "Buan": "부안", "Mokpo": "목포", "Yeosu": "여수", "Suncheon": "순천", "Naju": "나주", "Gwangyang": "광양", "Damyang": "담양", "Gokseong": "곡성", "Gurye": "구례", "Goheung": "고흥", "Boseong": "보성", "Hwasun": "화순", "Jangheung": "장흥", "Gangjin": "강진", "Haenam": "해남", "Yeongam": "영암", "Muan": "무안", "Hampyeong": "함평", "Yeonggwang": "영광", "Jangseong": "장성", "Wando": "완도", "Jindo": "진도", "Sinan": "신안", "Pohang": "포항", "Gyeongju": "경주", "Gimcheon": "김천", "Andong": "안동", "Gumi": "구미", "Yeongju": "영주", "Yeongcheon": "영천", "Sangju": "상주", "Mungyeong": "문경", "Gyeongsan": "경산", "Gunwi": "군위", "Uiseong": "의성", "Cheongsong": "청송", "Yeongyang": "영양", "Yeongdeok": "영덕", "Cheongdo": "청도", "Goryeong": "고령", "Seongju": "성주", "Chilgok": "칠곡", "Yecheon": "예천", "Bonghwa": "봉화", "Uljin": "울진", "Ulleung": "울릉", "Changwon": "창원", "Jinju": "진주", "Tongyeong": "통영", "Sacheon": "사천", "Gimhae": "김해", "Miryang": "밀양", "Geoje": "거제", "Yangsan": "양산", "Uiryeong": "의령", "Haman": "함안", "Changnyeong": "창녕", "Namhae": "남해", "Hadong": "하동", "Sancheong": "산청", "Hamyang": "함양", "Geochang": "거창", "Hapcheon": "합천", "Seoul": "서울", "Busan": "부산", "Daegu": "대구", "Incheon": "인천", "Gwangju": "광주", "Daejeon": "대전", "Ulsan": "울산", "Sejong": "세종", "Jeju": "제주", "Jeju City": "제주시", "Seogwipo": "서귀포", "Gangnam": "강남", "Gangdong": "강동", "Gangbuk": "강북", "Gangseo": "강서", "Gwanak": "관악", "Gwangjin": "광진", "Guro": "구로", "Geumcheon": "금천", "Nowon": "노원", "Dobong": "도봉", "Dongdaemun": "동대문", "Dongjak": "동작", "Mapo": "마포", "Seodaemun": "서대문", "Seocho": "서초", "Seongdong": "성동", "Seongbuk": "성북", "Songpa": "송파", "Yangcheon": "양천", "Yeongdeungpo": "영등포", "Yongsan": "용산", "Eunpyeong": "은평", "Jongno": "종로", "Jung": "중", "Jungnang": "중랑", "Dong": "동", "Seo": "서", "Nam": "남", "Buk": "북", "Suseong": "수성", "Dalseo": "달서", "Dalseong": "달성", "Haeundae": "해운대", "Busanjin": "부산진", "Dongnae": "동래", "Saha": "사하", "Geumjeong": "금정", "Yeonje": "연제", "Suyeong": "수영", "Sasang": "사상", "Gijang": "기장", "Yeongdo": "영도", "Michuhol": "미추홀", "Yeonsu": "연수", "Namdong": "남동", "Bupyeong": "부평", "Gyeyang": "계양", "Ganghwa": "강화", "Ongjin": "옹진", "Gwangsan": "광산", "Yuseong": "유성", "Daedeok": "대덕", "Ulju": "울주", "Bundang": "분당", "Sujeong": "수정", "Jungwon": "중원", "Ilsan": "일산", "Ilsandong": "일산동", "Ilsanseo": "일산서", "Deogyang": "덕양", "Giheung": "기흥", "Suji": "수지", "Cheoin": "처인", "Paldal": "팔달", "Yeongtong": "영통", "Gwonseon": "권선", "Jangan": "장안", "Danwon": "단원", "Sangnok": "상록", "Manan": "만안", "Dongan": "동안", "Wonmi": "원미", "Sosa": "소사", "Ojeong": "오정", "Heungdeok": "흥덕", "Seowon": "서원", "Sangdang": "상당", "Cheongwon": "청원", "Dongnam": "동남", "Seobuk": "서북", "Wansan": "완산", "Deokjin": "덕진", "Uichang": "의창", "Seongsan": "성산", "Masanhappo": "마산합포", "Masanhoewon": "마산회원", "Jinhae": "진해", "Nam-gu": "남구", "Buk-gu": "북구"};
  /* 매큔-라이샤워식 표기(Yangp'yŏng 등)를 지금 표기로 맞춤 */
  function rom(k) { return String(k || '').replace(/ŏ/g, 'eo').replace(/Ŏ/g, 'Eo').replace(/ŭ/g, 'eu').replace(/Ŭ/g, 'Eu').replace(/[’'`]/g, '').replace(/[\u0300-\u036f]/g, ''); }
  var GUN = '양평 가평 연천 홍천 횡성 영월 평창 정선 철원 화천 양구 인제 고성 양양 보은 옥천 영동 증평 진천 괴산 음성 단양 금산 부여 서천 청양 홍성 예산 태안 완주 진안 무주 장수 임실 순창 고창 부안 담양 곡성 구례 고흥 보성 화순 장흥 강진 해남 영암 무안 함평 영광 장성 완도 진도 신안 군위 의성 청송 영양 영덕 청도 고령 성주 칠곡 예천 봉화 울진 울릉 의령 함안 창녕 남해 하동 산청 함양 거창 합천'.split(' ');
  function cityKo(k) { k = rom(k); if (!k) return k; if (CITY[k]) return CITY[k]; var m = k.match(/^(.*?)[- ](si|gun|gu|City)$/i), b = m ? m[1] : k, suf = m ? ({ si: '시', gun: '군', gu: '구', city: '시' })[m[2].toLowerCase()] : ''; b = b.replace(/[- ]/g, ''); var hit = CITY[b] || CITY[b.charAt(0).toUpperCase() + b.slice(1).toLowerCase()]; return hit ? hit + suf : k; }
  var DEV = { pc: 'PC', mobile: '휴대폰', tablet: '태블릿' };
  var CN = { KR: '한국', US: '미국', JP: '일본', CN: '중국', VN: '베트남', DE: '독일', GB: '영국', CA: '캐나다', AU: '호주', SG: '싱가포르', TW: '대만', HK: '홍콩', FR: '프랑스', PH: '필리핀', TH: '태국', ID: '인도네시아', IN: '인도' };
  /* 시·군 단위로 묶기: 광역시·특별시는 시 이름 하나로, 일반 시의 구·읍·면은 그 시로 */
  var METRO = { 'Seoul': '서울', 'Busan': '부산', 'Daegu': '대구', 'Incheon': '인천', 'Gwangju': '광주', 'Daejeon': '대전', 'Ulsan': '울산', 'Sejong': '세종', 'Sejong-si': '세종' };
  var PARENT = { Bundang: '성남시', Sujeong: '성남시', Jungwon: '성남시', Paldal: '수원시', Yeongtong: '수원시', Gwonseon: '수원시', Jangan: '수원시', Ilsandong: '고양시', Ilsanseo: '고양시', Deogyang: '고양시', Ilsan: '고양시', Giheung: '용인시', Suji: '용인시', Cheoin: '용인시', Danwon: '안산시', Sangnok: '안산시', Manan: '안양시', Dongan: '안양시', Wonmi: '부천시', Sosa: '부천시', Ojeong: '부천시', Heungdeok: '청주시', Seowon: '청주시', Sangdang: '청주시', Cheongwon: '청주시', Dongnam: '천안시', Seobuk: '천안시', Wansan: '전주시', Deokjin: '전주시', Uichang: '창원시', Seongsan: '창원시', Masanhappo: '창원시', Masanhoewon: '창원시', Jinhae: '창원시', Tongjin: '김포시', Bongdam: '화성시', Hyangnam: '화성시', Namyang: '화성시', Jinjeop: '남양주시', Hwado: '남양주시', Opo: '광주시', Gwangtan: '파주시', Munsan: '파주시' };
  function sigun(r) {
    r = { r: r.r, k: rom(r.k), v: r.v };
    if (METRO[r.r]) { var g = String(r.k || ''), gb = g.replace(/[- ](gu|gun)$/i, '').replace(/[- ]/g, ''), gk = CITY[gb]; if (gk && gk !== METRO[r.r] && !METRO[g]) return METRO[r.r] + ' ' + gk.replace(/[구군]$/, '') + (/gun$/i.test(g) ? '군' : '구'); return METRO[r.r]; }
    var k = String(r.k || ''), base = k.replace(/[- ](si|gun|gu|eup|myeon|City)$/i, '').replace(/[- ]/g, '');
    var reg = REG[r.r] || r.r;
    if (PARENT[base]) return reg + ' ' + PARENT[base];
    if (/(-|\s)gu$/i.test(k) && r.r === 'Gyeongsangbuk-do') return reg + ' 포항시';
    var ko = cityKo(k), suf = (/gun$/i.test(k) || GUN.indexOf(String(ko).replace(/[시군구]$/, '')) >= 0) ? '군' : '시';
    if (ko === k) return reg + ' ' + k;
    ko = ko.replace(/[시군구]$/, '');
    return reg + ' ' + ko + suf;
  }
  function sigunList(list) { var M = {}; (list || []).forEach(function (r) { if (r.k === '알 수 없음') return; var k = sigun(r); M[k] = (M[k] || 0) + r.v; }); return Object.keys(M).map(function (k) { return { k: k, v: M[k] }; }).sort(function (a, b) { return b.v - a.v; }); }
  var REGSEL = '경기';
  function regCols(kreg, cities) {
    var C = {}; sigunList(cities).forEach(function (r) { var sp = r.k.indexOf(' '), g = sp > 0 ? r.k.slice(0, sp) : r.k, c = sp > 0 ? r.k.slice(sp + 1) : ''; if (c) (C[g] = C[g] || []).push({ k: c, v: r.v }); });
    regCols.C = C; regCols.K = kreg;
    if (!kreg.some(function (r) { return r.k === REGSEL; }) && kreg.length) REGSEL = kreg[0].k;
    var mx = Math.max.apply(null, kreg.map(function (r) { return r.v; }).concat([1]));
    var col2 = kreg.length ? '<div class="st-bars st-pick">' + kreg.map(function (r) { var on = r.k === REGSEL; return '<div class="st-bar can' + (on ? ' on' : '') + '" role="button" tabindex="0" aria-pressed="' + on + '" data-reg="' + esc(r.k) + '" title="' + esc(r.k) + ': ' + n0(r.v) + '"><span class="l">' + esc(r.k) + (C[r.k] ? ' <small>' + C[r.k].length + '곳 ›</small>' : '') + '</span><span class="t"><i style="width:' + Math.max(2, r.v / mx * 100) + '%"></i></span><span class="v">' + n0(r.v) + '</span></div>'; }).join('') + '</div>' : '<p class="adm-empty">아직 기록이 없습니다.</p>';
    return '<div class="st-reg3"><div><h3 class="st-h3">나라별</h3>%NATION%</div><div><h3 class="st-h3">광역 <small>누르면 오른쪽에 기초가 나옵니다</small></h3>' + col2 + '</div><div><h3 class="st-h3" id="st-kid-h">기초 (시·군·구)</h3><div id="st-kid">' + kidHTML() + '</div></div></div>';
  }
  function n0(x) { return Number(x || 0).toLocaleString(); }
  function kidHTML() {
    var ch = (regCols.C || {})[REGSEL] || [], tot = ((regCols.K || []).filter(function (r) { return r.k === REGSEL; })[0] || {}).v || 0;
    var rest = tot - ch.reduce(function (a, x) { return a + x.v; }, 0), L = ch.slice();
    var SN = REGSEL === '서울' ? '<p class="st-note">서울의 구는 방문 기기의 대략적 위치(IP)로 추정하며, 2026-12-18부터 기록합니다. 위치를 서울까지만 알 수 있는 방문은 \'세부 지역 모름\'으로 셉니다.</p>' : '';
    if (!L.length) return '<p class="adm-empty">' + esc(REGSEL) + '의 시·군·구 정보가 아직 없습니다.' + '</p>' + SN;
    if (rest > 0) L.push({ k: '세부 지역 모름', v: rest });
    var mx = Math.max.apply(null, L.map(function (x) { return x.v; })) || 1;
    return '<p class="st-kid-t">' + esc(REGSEL) + ' · ' + n0(tot) + '</p><div class="st-bars">' + L.map(function (x) { return '<div class="st-bar sub" title="' + esc(x.k) + ': ' + n0(x.v) + '"><span class="l">' + esc(x.k) + '</span><span class="t"><i style="width:' + Math.max(2, x.v / mx * 100) + '%"></i></span><span class="v">' + n0(x.v) + ' <small>' + (tot ? Math.round(x.v / tot * 100) : 0) + '%</small></span></div>'; }).join('') + '</div>' + SN;
  }
  function bindTree() {
    $$('.st-pick [data-reg]').forEach(function (el) {
      function t() { REGSEL = el.getAttribute('data-reg'); $$('.st-pick [data-reg]').forEach(function (x) { var on = x === el; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); $('#st-kid').innerHTML = kidHTML(); }
      el.onclick = t; el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } };
    });
  }
  function viewStats() {
    var st = viewStats.st || (viewStats.st = { days: 30, g: 'day' });
    function kday(off) { var d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(d.getUTCDate() + off); return d.toISOString().slice(0, 10); }
    function n(x) { return Number(x || 0).toLocaleString(); }
    function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
    function dur(s) { s = Math.round(s || 0); return s >= 60 ? Math.floor(s / 60) + '분 ' + (s % 60) + '초' : s + '초'; }
    function delta(a, b, inv) { if (!b) return '<span class="st-d">이전 기간 기록 없음</span>'; var d = Math.round((a - b) / b * 100); var up = d >= 0; return '<span class="st-d ' + ((up !== !!inv) ? 'up' : 'down') + '">' + (up ? '▲ ' : '▼ ') + Math.abs(d) + '% <small>이전 ' + st.n + '일 대비</small></span>'; }
    function bars(list, lab, val, max, fmt) {
      if (!list.length) return '<p class="adm-empty">아직 기록이 없습니다.</p>';
      var m = max || Math.max.apply(null, list.map(val)) || 1;
      return '<div class="st-bars">' + list.map(function (r) { var v = val(r); return '<div class="st-bar" title="' + esc(lab(r)) + ': ' + n(v) + '"><span class="l">' + esc(lab(r)) + '</span><span class="t"><i style="width:' + Math.max(2, v / m * 100) + '%"></i></span><span class="v">' + (fmt ? fmt(r) : n(v)) + '</span></div>'; }).join('') + '</div>';
    }
    function group(series, g) {
      if (g === 'day') return series.map(function (r) { return { k: r.day.slice(5).replace('-', '.'), pv: r.pv, v: r.v }; });
      var M = {}, L = [];
      series.forEach(function (r) {
        var k;
        if (g === 'month') k = r.day.slice(0, 7).replace('-', '.');
        else { var d = new Date(r.day + 'T00:00:00Z'); var w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); k = d.toISOString().slice(5, 10).replace('-', '.') + '주'; }
        if (!M[k]) { M[k] = { k: k, pv: 0, v: 0 }; L.push(M[k]); }
        M[k].pv += r.pv; M[k].v += r.v;
      });
      return L;
    }
    function line(pts) {
      if (!pts.length) return '<p class="adm-empty">아직 기록이 없습니다. 통계는 연결한 날부터 쌓입니다.</p>';
      var W = 760, H = 220, L = 44, R = 12, T = 12, B = 28, iw = W - L - R, ih = H - T - B;
      var mx = Math.max.apply(null, pts.map(function (p) { return Math.max(p.pv, p.v); })) || 1;
      var step = Math.pow(10, Math.floor(Math.log10(mx))); var top = Math.ceil(mx / step) * step; if (top / step > 6) step *= 2;
      var X = function (i) { return L + (pts.length === 1 ? iw / 2 : i * iw / (pts.length - 1)); }, Y = function (v) { return T + ih - v / top * ih; };
      var grid = ''; for (var g = 0; g <= top; g += step) grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" class="g"/><text x="' + (L - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end">' + n(g) + '</text>';
      var every = Math.ceil(pts.length / 10), xl = pts.map(function (p, i) { return (i % every === 0 || i === pts.length - 1) ? '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(p.k) + '</text>' : ''; }).join('');
      var path = function (key) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p[key]).toFixed(1); }).join(''); };
      var hits = pts.map(function (p, i) { var w = iw / Math.max(pts.length - 1, 1); return '<rect class="h" x="' + (X(i) - w / 2) + '" y="' + T + '" width="' + w + '" height="' + ih + '" data-i="' + i + '"/>'; }).join('');
      return '<div class="st-line"><div class="st-leg"><span><i style="background:' + C1 + '"></i>페이지뷰</span><span><i style="background:' + C2 + '"></i>방문</span></div><svg viewBox="0 0 ' + W + ' ' + H + '">' + grid + xl +
        '<path d="' + path('pv') + '" fill="none" stroke="' + C1 + '" stroke-width="2"/><path d="' + path('v') + '" fill="none" stroke="' + C2 + '" stroke-width="2"/>' +
        '<line class="xh" x1="0" x2="0" y1="' + T + '" y2="' + (T + ih) + '" style="display:none"/><circle class="d1" r="4" fill="' + C1 + '" style="display:none"/><circle class="d2" r="4" fill="' + C2 + '" style="display:none"/>' + hits + '</svg><div class="st-tip" hidden></div></div>';
    }
    function bindLine(pts) {
      var box = $('.st-line'); if (!box) return;
      var svg = box.querySelector('svg'), tip = box.querySelector('.st-tip'), xh = svg.querySelector('.xh'), d1 = svg.querySelector('.d1'), d2 = svg.querySelector('.d2');
      $$('.st-line rect.h').forEach(function (r) {
        r.addEventListener('mouseenter', function () {
          var i = +r.getAttribute('data-i'), x = +r.getAttribute('x') + +r.getAttribute('width') / 2, p = pts[i];
          var ys = svg.querySelectorAll('path');
          xh.setAttribute('x1', x); xh.setAttribute('x2', x); xh.style.display = '';
          var y1 = ys[0].getPointAtLength ? null : null;
          [[d1, 'pv', ys[0]], [d2, 'v', ys[1]]].forEach(function (a) { var segs = a[2].getAttribute('d').split(/[ML]/).filter(Boolean)[i].split(' '); a[0].setAttribute('cx', segs[0]); a[0].setAttribute('cy', segs[1]); a[0].style.display = ''; });
          tip.hidden = false; tip.innerHTML = '<b>' + esc(p.k) + '</b><br>페이지뷰 ' + n(p.pv) + '<br>방문 ' + n(p.v);
          tip.style.left = Math.min(x / 760 * 100, 82) + '%';
        });
      });
      svg.addEventListener('mouseleave', function () { tip.hidden = true; xh.style.display = d1.style.display = d2.style.display = 'none'; });
    }
    function heat(rows) {
      var M = {}, mx = 1; rows.forEach(function (r) { M[r.dow + '-' + r.hour] = r.c; if (r.c > mx) mx = r.c; });
      var dn = ['일', '월', '화', '수', '목', '금', '토'], order = [1, 2, 3, 4, 5, 6, 0], h = '<div class="st-heat"><div></div>';
      for (var x = 0; x < 24; x++) h += '<div class="hx">' + (x % 3 === 0 ? x : '') + '</div>';
      order.forEach(function (d) { h += '<div class="hy">' + dn[d] + '</div>'; for (var x = 0; x < 24; x++) { var c = M[d + '-' + x] || 0; h += '<div class="hc" title="' + dn[d] + '요일 ' + x + '시: ' + n(c) + '뷰" style="background:' + (c ? 'color-mix(in srgb,' + C1 + ' ' + Math.round(12 + c / mx * 88) + '%,#fff)' : 'var(--st-empty,#f3f4f6)') + '"></div>'; } });
      return h + '</div><p class="st-note">진할수록 많이 본 시간입니다. 공지·모집 글을 올릴 때 참고하세요.</p>';
    }
    function insights(d, kreg) {
      var c = d.cur, p = d.prevTotals, L = [];
      if (!c.pv) return '';
      if (c.pv < 30) L.push('아직 기록이 적어(페이지뷰 ' + n(c.pv) + ') 아래 숫자는 참고용입니다. 2~4주 쌓이면 흐름이 보입니다.');
      if (p.pv >= 30) { var dd = Math.round((c.pv - p.pv) / p.pv * 100); L.push('페이지뷰가 이전 ' + st.n + '일보다 <b>' + Math.abs(dd) + '% ' + (dd >= 0 ? '늘었습니다' : '줄었습니다') + '</b> (' + n(p.pv) + ' → ' + n(c.pv) + ').'); }
      var dn = ['일', '월', '화', '수', '목', '금', '토'], byD = {}, byH = {};
      (d.heat || []).forEach(function (r) { byD[r.dow] = (byD[r.dow] || 0) + r.c; byH[r.hour] = (byH[r.hour] || 0) + r.c; });
      var topD = Object.keys(byD).sort(function (a, b) { return byD[b] - byD[a]; })[0], topH = Object.keys(byH).sort(function (a, b) { return byH[b] - byH[a]; })[0];
      if (topD != null) L.push('가장 많이 보는 때는 <b>' + dn[topD] + '요일 · ' + topH + '시대</b>입니다. 공지·모집 글은 이 시간 전에 올리면 좋습니다.');
      var kt = kreg.reduce(function (a, r) { return a + r.v; }, 0);
      if (kreg.length && kt) { var top2 = kreg.slice(0, 2); L.push('국내 방문은 <b>' + top2.map(function (r) { return r.k + ' ' + pct(r.v, kt) + '%'; }).join(', ') + '</b> 순입니다.'); }
      var ci = sigunList(d.cities)[0];
      if (ci) L.push('시·군 중에서는 <b>' + ci.k + '</b>에서 가장 많이 왔습니다.');
      var src = (d.sources || []), stot = src.reduce(function (a, r) { return a + r.c; }, 0);
      if (src.length && stot) { var s0 = src[0], se = src.filter(function (r) { return /search|google|daum|bing/.test(r.k); }).reduce(function (a, r) { return a + r.c; }, 0); L.push('가장 많이 들어온 길은 <b>' + (SRC[s0.k] || s0.k) + '(' + pct(s0.c, stot) + '%)</b>이고, 검색으로 들어온 방문은 ' + pct(se, stot) + '%입니다.'); }
      var pg = (d.pages || []).filter(function (r) { return !/^\/(home\/)?(index\.html)?$/.test(r.k); })[0];
      if (pg) L.push('첫 화면 다음으로 많이 본 페이지는 <b>' + esc(pg.t || pg.k) + '</b>(페이지뷰 ' + n(pg.pv) + ')입니다.');
      var dv = d.devices || [], dvt = dv.reduce(function (a, r) { return a + r.v; }, 0), mob = dv.filter(function (r) { return r.k !== 'pc'; }).reduce(function (a, r) { return a + r.v; }, 0);
      if (dvt) L.push('방문의 <b>' + pct(mob, dvt) + '%가 휴대폰·태블릿</b>입니다.' + (pct(mob, dvt) >= 60 ? ' 글과 배너는 휴대폰 화면에서 먼저 확인하세요.' : ''));
      var kk = (d.browsers || []).filter(function (r) { return r.k === '카카오톡'; })[0];
      if (kk && dvt && pct(kk.v, dvt) >= 10) L.push('카카오톡 안에서 연 방문이 ' + pct(kk.v, dvt) + '%입니다. 단톡방 공유가 주요 통로입니다.');
      if (c.visits >= 20) { var sp = pct(c.single, c.visits); if (sp >= 60) L.push('한 페이지만 보고 나간 방문이 ' + sp + '%로 높습니다. 첫 화면에서 다음 페이지로 이어지는 링크를 점검해 보세요.'); }
      (d.funnel || []).forEach(function (r) { if (r.a >= 10) L.push((r.f === 'recruit' ? '채용' : '후원') + ' 페이지 방문 ' + n(r.a) + '회 중 <b>' + n(r.c) + '건 제출</b>(' + pct(r.c, r.a) + '%)' + (r.b && r.c < r.b / 2 ? ', 작성을 시작하고 그만둔 경우가 많습니다.' : '.')); });
      var ms = (d.miss || []).reduce(function (a, r) { return a + r.c; }, 0);
      if (ms) L.push('챗봇이 답을 못 찾은 질문이 <b>' + n(ms) + '회</b> 있습니다. 아래 목록을 챗봇 답변에 추가하면 좋습니다.');
      return '<section class="adm-card st-ins"><h2>한눈에 보기 <small>' + esc(d.from) + ' ~ ' + esc(d.to) + '</small></h2><ul>' + L.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></section>';
    }
    function card(t, body, wide) { return '<section class="adm-card st-card' + (wide ? ' wide' : '') + '"><h2>' + t + '</h2>' + body + '</section>'; }
    function draw(d) {
      var c = d.cur, p = d.prevTotals, pts = group(d.series || [], st.g);
      var kreg = (d.regions || []).map(function (r) { return { k: REG[r.k] || r.k, v: r.v }; });
      var kregM = {}; kreg.forEach(function (r) { kregM[r.k] = (kregM[r.k] || 0) + r.v; }); kreg = Object.keys(kregM).map(function (k) { return { k: k, v: kregM[k] }; }).sort(function (a, b) { return b.v - a.v; });
      var ev = {}; (d.events || []).forEach(function (r) { (ev[r.ev] = ev[r.ev] || []).push(r); });
      var srcTot = (d.sources || []).reduce(function (a, r) { return a + r.c; }, 0);
      var search = (d.sources || []).filter(function (r) { return /search|google|daum|bing/.test(r.k); }).reduce(function (a, r) { return a + r.c; }, 0);
      var f = {}; (d.funnel || []).forEach(function (r) { f[r.f] = r; });
      var fun = function (r, t) { r = r || { a: 0, b: 0, c: 0 }; return '<div class="st-fun"><b>' + t + '</b><div><span>페이지 방문</span><em>' + n(r.a) + '</em></div><div><span>작성 시작</span><em>' + n(r.b) + ' <small>' + pct(r.b, r.a) + '%</small></em></div><div><span>제출</span><em>' + n(r.c) + ' <small>' + pct(r.c, r.a) + '%</small></em></div></div>'; };
      $('#st-body').innerHTML = insights(d, kreg) +
        '<div class="st-kpi">' +
        '<div><span>페이지뷰</span><b>' + n(c.pv) + '</b>' + delta(c.pv, p.pv) + '</div>' +
        '<div><span>방문 <small>(하루 기준 고유 방문)</small></span><b>' + n(c.visits) + '</b>' + delta(c.visits, p.visits) + '</div>' +
        '<div><span>방문당 페이지</span><b>' + (c.visits ? (c.pv / c.visits).toFixed(1) : '0') + '</b>' + delta(c.visits ? c.pv / c.visits : 0, p.visits ? p.pv / p.visits : 0) + '</div>' +
        '<div><span>평균 머문 시간 <small>(페이지당)</small></span><b>' + dur(c.dur) + '</b>' + delta(c.dur, p.dur) + '</div>' +
        '<div><span>처음 온 방문 비율</span><b>' + pct(c.newv, c.visits) + '%</b><span class="st-d">이 기기에서 처음 연 방문</span></div>' +
        '<div><span>한 페이지만 보고 나감</span><b>' + pct(c.single, c.visits) + '%</b>' + delta(pct(c.single, c.visits), pct(p.single, p.visits), true) + '</div></div>' +
        '<div class="st-grid">' +
        card('페이지뷰·방문 추이 <span class="st-seg">' + ['day:일', 'week:주', 'month:월'].map(function (x) { x = x.split(':'); return '<button type="button" data-g="' + x[0] + '"' + (st.g === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span>', line(pts), true) +
        card('요일·시간대별 방문', heat(d.heat || []), true) +
        card('지역별 방문', regCols(kreg, d.cities).replace('%NATION%', '<div id="st-nation">' + nationHTML(d.countries || [], null) + '</div>'), true) +
        card('어떻게 들어왔나 <small>검색으로 온 비율 ' + pct(search, srcTot) + '%</small>', bars((d.sources || []).slice(0, 12), function (r) { return SRC[r.k] || r.k; }, function (r) { return r.c; }, 0, function (r) { return n(r.c) + ' · ' + pct(r.c, srcTot) + '%'; })) +
        card('많이 본 페이지 <small>페이지뷰 · 방문</small>', d.pages && d.pages.length ? '<ol class="st-pages" style="--rows:' + Math.ceil(d.pages.length / 4) + '">' + d.pages.map(function (r, k) { var t = String(r.t || r.k).replace(/\s*[|·]\s*(사회적협동조합\s*)?사람과세상$/, '').replace(/\s*·\s*People & Society.*$/, ''); return '<li title="' + esc(r.k) + '"><span class="rk">' + (k + 1) + '</span><span class="tt"><b>' + esc(t) + '</b><small>' + esc(r.k) + '</small></span><span class="nm"><b>' + n(r.pv) + '</b><small>' + n(r.v) + '</small></span><a class="go" href="' + esc((/^\/home\//.test(r.k) ? 'https://pnscoop.github.io' : 'https://www.pns.or.kr') + r.k) + '" target="_blank" rel="noopener" title="새 창으로 열기" aria-label="' + esc(t) + ' 새 창으로 열기">↗</a></li>'; }).join('') + '</ol>' : '<p class="adm-empty">아직 기록이 없습니다.</p>', true) +
        card('신청 전환 <small>페이지 방문 → 작성 시작 → 제출</small>', fun(f.recruit, '입사 지원서') + fun(f.give, '후원 신청')) +
        card('방문자가 누른 것', Object.keys(EVN).filter(function (k) { return ev[k]; }).map(function (k) { return '<h3 class="st-h3">' + EVN[k] + ' <small>' + n(ev[k].reduce(function (a, r) { return a + r.c; }, 0)) + '회</small></h3>' + bars(ev[k].slice(0, 6), function (r) { return ({ apply: '입사 지원서', donate: '후원 신청' })[r.label] || r.label || '-'; }, function (r) { return r.c; }); }).join('') || '<p class="adm-empty">아직 기록이 없습니다.</p>') +
        card('챗봇에 많이 물은 질문', bars(d.chat || [], function (r) { return r.k; }, function (r) { return r.c; })) +
        card('챗봇이 답을 못 찾은 질문 <small>챗봇 답변 보강에 쓰세요</small>', bars(d.miss || [], function (r) { return r.k; }, function (r) { return r.c; })) +
        card('기기·브라우저', '<h3 class="st-h3">기기</h3>' + bars(d.devices || [], function (r) { return DEV[r.k] || r.k; }, function (r) { return r.v; }) + '<h3 class="st-h3">브라우저·앱</h3>' + bars((d.browsers || []).slice(0, 6), function (r) { return r.k; }, function (r) { return r.v; })) +
        (d.campaigns && d.campaigns.length ? card('캠페인 링크(utm)로 온 방문', bars(d.campaigns, function (r) { return r.k; }, function (r) { return r.c; })) : '') +
        '</div><div id="st-search"></div><p class="st-note">기록 시작: ' + esc(d.since || '-') + ' · 기간 ' + esc(d.from) + ' ~ ' + esc(d.to) + ' · 이름·IP·쿠키는 남기지 않으며, 같은 기기는 하루 단위로만 한 명으로 셉니다. 검색로봇은 빼고 셉니다.</p>';
      $$('[data-g]').forEach(function (b) { b.onclick = function () { st.g = b.getAttribute('data-g'); draw(d); }; });
      LASTD = d; bindLine(pts); bindTree(); searchBox();
    }
    /* 검색엔진 노출 (Google·Bing API 또는 웹마스터 도구에서 옮긴 스냅숏) */
    var SRCH = null, LASTD = null, SE = { google: 'Google', bing: 'Bing', naver: '네이버', daum: '다음' };
    var SE_URL = { google: 'https://search.google.com/search-console', bing: 'https://www.bing.com/webmasters', naver: 'https://searchadvisor.naver.com/console/board', daum: 'https://webmaster.daum.net' };
    var C3 = { kor: '한국', usa: '미국', jpn: '일본', chn: '중국', deu: '독일', gbr: '영국', fra: '프랑스', can: '캐나다', ind: '인도', bra: '브라질', vnm: '베트남', phl: '필리핀', arg: '아르헨티나', aus: '호주', sgp: '싱가포르', twn: '대만', hkg: '홍콩', idn: '인도네시아', tha: '태국', civ: '코트디부아르' };
    var DV = { DESKTOP: '데스크톱', MOBILE: '모바일', TABLET: '태블릿' };
    var PN = { '/': '홈', '/sse/': '사회연대경제', '/edu/': '교육지원', '/startup/': '창업지원', '/growth/': '성장지원', '/board/': '소통공간', '/recruit/': '인재모집', '/partner/': '사업제휴', '/about/': '기관소개', '/impact/': '임팩트', '/give/': '후원하기', '/report/': '보고서' };
    var BN = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', press: '보도자료', blog: '블로그' };
    var OLD = null, POSTS = {};
    function needPages(list) {
      var need = { map: false, boards: {} };
      list.forEach(function (r) { var u; try { u = new URL(r.k, 'https://www.pns.or.kr'); } catch (e) { return; } var q = u.searchParams; if (q.get('com_board_idx')) need.map = true; else if (/\/board\/view/.test(u.pathname) && q.get('b')) need.boards[q.get('b')] = 1; });
      var ps = [];
      if (need.map && !OLD) ps.push(getJSON(ROOT + 'data/old-map.json').then(function (m) { OLD = m; Object.keys(m).forEach(function (k) { need.boards[m[k][0]] = 1; }); }).catch(function () { OLD = {}; }));
      return Promise.all(ps).then(function () {
        if (OLD) list.forEach(function (r) { try { var q = new URL(r.k, 'https://www.pns.or.kr').searchParams, m = OLD[q.get('com_board_id') + '-' + q.get('com_board_idx')]; if (m) need.boards[m[0]] = 1; } catch (e) {} });
        return Promise.all(Object.keys(need.boards).filter(function (b) { return !POSTS[b]; }).map(function (b) { return getJSON(ROOT + 'data/' + b + '.json').then(function (d) { var M = {}; (d.posts || []).forEach(function (x) { M[x.id] = x.t; }); POSTS[b] = M; }).catch(function () { POSTS[b] = {}; }); }));
      });
    }
    function pageInfo(k) {
      if (!/^(https?:|\/)/.test(String(k))) return { name: k, href: '', old: /옛/.test(k) };
      var u; try { u = new URL(k, 'https://www.pns.or.kr'); } catch (e) { return { name: k, href: k }; }
      var q = u.searchParams, path = u.pathname, en = /^\/en\//.test(path), base = en ? path.slice(3) : path;
      if (q.get('com_board_idx')) {
        var m = OLD && OLD[q.get('com_board_id') + '-' + q.get('com_board_idx')];
        if (m) return { name: (BN[m[0]] || m[0]) + ' · ' + ((POSTS[m[0]] || {})[m[1]] || m[1]), href: 'https://www.pns.or.kr/board/view?b=' + m[0] + '&id=' + encodeURIComponent(m[1]), old: true };
        return { name: '옛 홈페이지 주소 (옮긴 글을 찾지 못함)', href: u.href.replace(/ \(.*$/, ''), old: true };
      }
      if (/\/board\/view/.test(path) && q.get('b')) { var b = q.get('b'), id = q.get('id'); return { name: (en ? '영문 · ' : '') + (BN[b] || b) + ' · ' + ((POSTS[b] || {})[id] || id), href: u.href }; }
      var sub = /^(\/[^/]+\/)check\/$/.exec(base);
      return { name: (en ? '영문 · ' : '') + (PN[base] || (sub && PN[sub[1]] ? PN[sub[1]] + ' 자가진단' : path)), href: u.href };
    }
    function cname(k) { return C3[k] || CN[k] || k; }
    var CQ = null, NSEL = null;
    function nationHTML(vis, srch) {
      var M = {}, L = [];
      var get = function (nm) { if (!M[nm]) { M[nm] = { k: nm, v: 0, en: 0, c: 0, i: 0 }; L.push(M[nm]); } return M[nm]; };
      (vis || []).forEach(function (r) { var o = get(CN[r.k] || r.k); o.v += r.v; o.en += r.en || 0; });
      var ab = (vis || []).filter(function (r) { return r.k !== 'KR' && r.k !== '??'; }), abV = ab.reduce(function (a, r) { return a + r.v; }, 0), abE = ab.reduce(function (a, r) { return a + (r.en || 0); }, 0);
      (srch || []).forEach(function (r) { var o = get(cname(r.k)); o.c += r.clicks || 0; o.i += r.impr || 0; });
      if (!L.length) return '<p class="adm-empty">아직 기록이 없습니다.</p>';
      L.sort(function (a, b) { return (b.v + b.c) - (a.v + a.c) || b.i - a.i; });
      var has = function (k) { return CQ && CQ[k] && CQ[k].length; };
      var detail = '';
      if (NSEL && has(NSEL)) detail = '<h3 class="st-h3">' + esc(NSEL) + '에서 찾은 검색어 <small>검색엔진 합산</small></h3><table class="st-tbl"><tr><th></th><th>클릭</th><th>노출</th></tr>' + CQ[NSEL].slice(0, 20).map(function (r) { return '<tr><td>' + esc(r.k) + '</td><td>' + n(r.clicks) + '</td><td>' + n(r.impr) + '</td></tr>'; }).join('') + '</table>';
      return (abV ? '<p class="st-abroad">해외 방문 <b>' + n(abV) + '</b> 중 영문 페이지를 본 방문 <b>' + n(abE) + '</b> <span>(' + pct(abE, abV) + '%)</span></p>' : '') + '<table class="st-tbl st-ntbl"><tr><th></th><th>방문</th><th title="영문 페이지(/en/)를 한 쪽이라도 본 방문">영문 본 방문</th>' + (srch ? '<th>검색 클릭</th><th>검색 노출</th>' : '') + '</tr>' + L.slice(0, 15).map(function (r) { var c = has(r.k); return '<tr' + (c ? ' class="can' + (NSEL === r.k ? ' on' : '') + '" data-nat="' + esc(r.k) + '" title="누르면 이 나라의 검색어를 봅니다"' : '') + '><td>' + esc(r.k) + (c ? ' <small>검색어 ›</small>' : '') + '</td><td>' + n(r.v) + '</td><td>' + (r.v ? n(r.en) + ' <small class="st-mut">' + pct(r.en, r.v) + '%</small>' : '-') + '</td>' + (srch ? '<td>' + n(r.c) + '</td><td>' + n(r.i) + '</td>' : '') + '</tr>'; }).join('') + '</table>' + detail +
        (srch ? '<p class="st-note">방문은 위에서 고른 기간, 검색 클릭·노출은 아래 검색엔진 표와 같은 기간입니다.' + (CQ ? '' : ' 나라별 검색어는 Google 자동 연결(GSC_KEY) 뒤에 나옵니다.') + '</p>' : '');
    }
    function bindNation(vis, srch) {
      $$('#st-nation [data-nat]').forEach(function (tr) { tr.onclick = function () { var k = tr.getAttribute('data-nat'); NSEL = NSEL === k ? null : k; $('#st-nation').innerHTML = nationHTML(vis, srch); bindNation(vis, srch); }; });
    }
    function searchBox() {
      var box = $('#st-search'); if (!box) return;
      if (SRCH && SRCH.key === F + T) return paintAll(SRCH.d);
      box.innerHTML = card('검색엔진에서 본 우리 홈페이지', '<p class="adm-empty">불러오는 중…</p>', true);
      api('search?from=' + F + '&to=' + T).then(function (d) { SRCH = { key: F + T, d: d }; paintAll(d); })
        .catch(function (e) { box.innerHTML = card('검색엔진에서 본 우리 홈페이지', '<p class="adm-empty">' + esc(e.message) + '</p>', true); });
    }
    function merge(E, field) {
      var M = {}, L = [];
      Object.keys(E).forEach(function (k) { ((E[k] && E[k][field]) || []).forEach(function (r) { var key = field === 'queries' ? String(r.k).toLowerCase().replace(/\s+/g, ' ') : r.k; var o = M[key]; if (!o) { o = M[key] = { k: r.k, clicks: 0, impr: 0, se: [] }; L.push(o); } o.clicks += r.clicks || 0; o.impr += r.impr || 0; if (o.se.indexOf(SE[k]) < 0) o.se.push(SE[k]); }); });
      return L.sort(function (a, b) { return b.clicks - a.clicks || b.impr - a.impr; });
    }
    function paintAll(d) {
      var E = d.engines || {}, nat = [];
      Object.keys(E).forEach(function (k) { (E[k].countries || []).forEach(function (r) { nat.push(r); }); });
      CQ = null; Object.keys(E).forEach(function (k) { var m = E[k].countryQueries; if (!m) return; CQ = CQ || {}; Object.keys(m).forEach(function (c) { var nm = cname(c), L = CQ[nm] = CQ[nm] || []; m[c].forEach(function (r) { var o = L.filter(function (x) { return x.k === r.k; })[0]; if (!o) { o = { k: r.k, clicks: 0, impr: 0 }; L.push(o); } o.clicks += r.clicks || 0; o.impr += r.impr || 0; }); }); });
      if (CQ) Object.keys(CQ).forEach(function (c) { CQ[c].sort(function (a, b) { return b.clicks - a.clicks || b.impr - a.impr; }); });
      var nb = $('#st-nation'); if (nb && LASTD) { nb.innerHTML = nationHTML(LASTD.countries || [], nat); bindNation(LASTD.countries || [], nat); }
      var pages = []; Object.keys(E).forEach(function (k) { (E[k].pages || []).forEach(function (r) { pages.push(r); }); });
      needPages(pages).then(function () { paintSearch($('#st-search'), d); }, function () { paintSearch($('#st-search'), d); });
    }
    function paintSearch(box, d) {
      if (!box) return;
      var E = d.engines || {};
      var sel = paintSearch.sel && (paintSearch.sel === 'all' || E[paintSearch.sel]) ? paintSearch.sel : 'all';
      var tabs = '<button type="button" data-se="all"' + (sel === 'all' ? ' class="on"' : '') + '>전체</button>' + Object.keys(SE).map(function (k) { return '<button type="button" data-se="' + k + '"' + (k === sel ? ' class="on"' : '') + (E[k] ? '' : ' disabled title="아직 데이터 없음"') + '>' + SE[k] + '</button>'; }).join('');
      var qrows = function (list, withSe) { if (!list || !list.length) return '<p class="adm-empty">아직 데이터가 없습니다.</p>'; var hasPos = list[0].pos != null && !withSe; return '<table class="st-tbl"><tr><th></th>' + (withSe ? '<th class="l">검색엔진</th>' : '') + '<th>클릭</th><th>노출</th>' + (hasPos ? '<th>평균 순위</th>' : '') + '</tr>' + list.map(function (r) { return '<tr><td title="' + esc(r.k) + '">' + esc(DV[r.k] || r.k) + '</td>' + (withSe ? '<td class="l"><small>' + esc(r.se.join('·')) + '</small></td>' : '') + '<td>' + n(r.clicks) + '</td><td>' + n(r.impr) + '</td>' + (hasPos ? '<td>' + r.pos + '</td>' : '') + '</tr>'; }).join('') + '</table>'; };
      var prows = function (list, withSe) { if (!list || !list.length) return '<p class="adm-empty">아직 데이터가 없습니다.</p>'; return '<table class="st-tbl st-ptbl"><tr><th></th>' + (withSe ? '<th class="l">검색엔진</th>' : '') + '<th>클릭</th><th>노출</th><th></th></tr>' + list.map(function (r) { var p = pageInfo(r.k); return '<tr><td title="' + esc(r.k) + '">' + esc(p.name) + (p.old ? ' <span class="st-badge">옛 주소</span>' : '') + '</td>' + (withSe ? '<td class="l"><small>' + esc(r.se.join('·')) + '</small></td>' : '') + '<td>' + n(r.clicks) + '</td><td>' + n(r.impr) + '</td><td>' + (p.href ? '<a class="adm-btn sm" href="' + esc(p.href) + '" target="_blank" rel="noopener">바로보기 ↗</a>' : '') + '</td></tr>'; }).join('') + '</table>'; };
      var srcLine = function (k) { var e = E[k]; if (!e) return '<span class="st-badge off">아직 없음</span>'; return e.source === 'api' ? '<span class="st-badge ok">자동 연결</span> ' + esc(e.from) + ' ~ ' + esc(e.to) : '<span class="st-badge">도구에서 옮긴 값</span> ' + (e.from ? esc(e.from) + ' ~ ' + esc(e.to || '') + ' ' : '') + '<small>(' + esc(e.taken || '') + ' 기준)</small>'; };
      var body;
      if (sel === 'all') {
        var tot = { c: 0, i: 0 };
        var rows = Object.keys(SE).map(function (k) { var e = E[k], t = (e && e.totals) || {}, has = e && e.totals; if (has) { tot.c += t.clicks || 0; tot.i += t.impr || 0; } return '<tr><td><b>' + SE[k] + '</b></td><td class="l">' + srcLine(k) + (e && e.diag && !e.totals ? ' <small>사이트 진단만</small>' : '') + '</td><td>' + (has ? n(t.clicks) : '-') + '</td><td>' + (has ? n(t.impr) : '-') + '</td><td>' + (has && t.ctr != null ? t.ctr + '%' : '-') + '</td><td>' + (has && t.pos ? t.pos : '-') + '</td><td><a class="adm-btn sm" href="' + SE_URL[k] + '" target="_blank" rel="noopener">도구 열기 ↗</a></td></tr>'; }).join('');
        body = '<div class="st-kpi sm"><div><span>검색 클릭 (전체)</span><b>' + n(tot.c) + '</b></div><div><span>검색 노출 (전체)</span><b>' + n(tot.i) + '</b></div><div><span>클릭률</span><b>' + (tot.i ? Math.round(tot.c / tot.i * 1000) / 10 : 0) + '%</b></div><div><span>데이터가 들어온 검색엔진</span><b>' + Object.keys(E).length + ' / 4</b></div></div>' +
          '<table class="st-tbl st-etbl"><tr><th></th><th class="l">데이터</th><th>클릭</th><th>노출</th><th>클릭률</th><th>평균 순위</th><th></th></tr>' + rows + '</table>' +
          '<div class="st-scols"><div><h3 class="st-h3">검색어 <small>검색엔진 합산</small></h3>' + qrows(merge(E, 'queries').slice(0, 20), true) + '</div><div><h3 class="st-h3">검색으로 들어온 페이지 <small>검색엔진 합산</small></h3>' + prows(merge(E, 'pages').slice(0, 12), true) + '</div></div>';
      } else {
        var e = E[sel], t = e.totals || {};
        var diag = e.diag ? '<h3 class="st-h3">사이트 진단 <small>' + esc(SE[sel]) + ' 업데이트 ' + esc(e.diag.updated || '') + '</small></h3><table class="st-tbl"><tr><th class="l">유형</th><th class="l">상태</th><th>페이지 수</th></tr>' + e.diag.items.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="l">' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</table>' + (e.note ? '<p class="st-note">' + esc(e.note) + '</p>' : '') : '';
        if (!e.totals) body = '<p class="st-src">' + srcLine(sel) + ' · <a href="' + SE_URL[sel] + '" target="_blank" rel="noopener">' + SE[sel] + ' 도구 열기 ↗</a></p>' + diag;
        else body = '<p class="st-src">' + srcLine(sel) + (e.error ? ' · <span class="st-err">자동 연결 오류: ' + esc(e.error) + '</span>' : '') + ' · <a href="' + SE_URL[sel] + '" target="_blank" rel="noopener">' + SE[sel] + ' 도구 열기 ↗</a></p>' +
          '<div class="st-kpi sm"><div><span>클릭</span><b>' + n(t.clicks) + '</b></div><div><span>노출</span><b>' + n(t.impr) + '</b></div><div><span>클릭률</span><b>' + (t.ctr != null ? t.ctr : 0) + '%</b></div><div><span>평균 순위</span><b>' + (t.pos || '-') + '</b></div></div>' +
          '<div class="st-scols"><div><h3 class="st-h3">검색어</h3>' + qrows((e.queries || []).slice(0, 15)) + (e.devices && e.devices.length ? '<h3 class="st-h3">기기</h3>' + qrows(e.devices) : '') + '</div><div><h3 class="st-h3">페이지</h3>' + prows((e.pages || []).slice(0, 12)) + '</div></div>' + diag;
      }
      var missing = Object.keys(SE).filter(function (k) { return !E[k]; }).map(function (k) { return SE[k]; });
      var note = '<p class="st-note">' + (!d.setup || !d.setup.google || !d.setup.bing ? 'Google·Bing은 Cloudflare 비밀값 GSC_KEY·BING_KEY를 넣으면 고른 기간의 값이 자동으로 나옵니다. ' : '') + '네이버·다음은 자동 연결 방법이 없어 각 도구에서 확인한 값을 옮겨 둡니다.' + (missing.length ? ' 아직 데이터가 없는 곳: ' + missing.join(', ') + '.' : '') + ' 나라별 검색 값은 위 \'지역별 방문\'의 나라별 표에 합쳐 보여 줍니다.</p>';
      box.innerHTML = card('검색엔진에서 본 우리 홈페이지 <small>검색 결과에 보인 횟수(노출)와 누른 횟수(클릭)</small> <span class="st-seg">' + tabs + '</span>', body + note, true);
      $$('[data-se]').forEach(function (b) { b.onclick = function () { paintSearch.sel = b.getAttribute('data-se'); paintSearch(box, d); }; });
    }
    main('<h1>방문 통계</h1><p class="lead">홈페이지 방문 흐름을 봅니다. 언제·어디서·무엇을 보러 오는지, 신청까지 이어지는지 확인하세요.</p>' +
      '<div class="adm-bar st-range">' + [[7, '7일'], [30, '30일'], [90, '90일'], [365, '1년']].map(function (x) { return '<button class="adm-btn sm' + (st.days === x[0] ? ' pri' : '') + '" type="button" data-days="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span class="st-custom"><input type="date" id="st-from" value="' + (st.from || kday(-(st.days - 1))) + '"> ~ <input type="date" id="st-to" value="' + (st.to || kday(0)) + '"><button class="adm-btn sm' + (st.days === 0 ? ' pri' : '') + '" type="button" id="st-go">기간 조회</button><button class="adm-btn sm" type="button" id="st-all">전체</button></span>' + '<button class="adm-btn sm st-print" type="button" onclick="window.print()">A4로 인쇄 · PDF 저장</button></div><div class="st-ptitle">사회적협동조합 사람과세상 · 홈페이지 방문 통계</div><div id="st-body"><p class="adm-empty">불러오는 중…</p></div>');
    $$('[data-days]').forEach(function (b) { b.onclick = function () { st.days = +b.getAttribute('data-days'); st.from = st.to = null; st.g = st.days >= 180 ? 'week' : 'day'; viewStats(); }; });
    function custom(f, t) { if (!f || !t) return toast('시작일과 끝일을 고르세요.'); if (f > t) { var x = f; f = t; t = x; } st.days = 0; st.from = f; st.to = t; var len = Math.round((new Date(t) - new Date(f)) / 864e5) + 1; st.g = len > 730 ? 'month' : len >= 180 ? 'week' : 'day'; viewStats(); }
    $('#st-go').onclick = function () { custom($('#st-from').value, $('#st-to').value); };
    $('#st-all').onclick = function () { custom('2026-12-01', kday(0)); };
    if (API.mode !== 'live') { $('#st-body').innerHTML = '<p class="adm-empty">로그인한 뒤에 볼 수 있습니다.</p>'; return; }
    var F = st.days ? kday(-(st.days - 1)) : st.from, T = st.days ? kday(0) : st.to; st.n = Math.round((new Date(T) - new Date(F)) / 864e5) + 1;
    api('stats?from=' + F + '&to=' + T).then(function (d) {
      if (d.setup) { $('#st-body').innerHTML = '<div class="adm-card"><h2>통계 저장소 연결이 필요합니다</h2><p>Cloudflare에서 D1 데이터베이스를 만들고 pns-home 프로젝트에 <b>STATS</b> 이름으로 연결하면 그날부터 기록이 쌓입니다.</p></div>'; return; }
      draw(d);
    }).catch(function (e) { $('#st-body').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }

  /* ---------- 월간 보고서 ---------- */
  function viewReport() {
    var now = new Date(Date.now() + 9 * 3600e3), months = [];
    for (var i = 0; i < 24; i++) { var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)); months.push(d.toISOString().slice(0, 7)); }
    var M = viewReport.m || months[now.getUTCDate() <= 7 ? 1 : 0];
    function last(m) { var d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return d.toISOString().slice(0, 10); }
    function n(x) { return Number(x || 0).toLocaleString(); }
    function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
    function chg(a, b) { if (!b) return ''; var d = Math.round((a - b) / b * 100); return ' <small class="rp-chg ' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '▲' : '▼') + Math.abs(d) + '%</small>'; }
    main('<h1>월간 보고서</h1><p class="lead">한 달의 방문·게시글·접수를 A4 한두 장으로 정리합니다. 이사회·운영위원회 보고에 쓰세요.</p><div class="adm-bar st-range"><select class="adm-sel" id="rp-m">' + months.map(function (m) { return '<option' + (m === M ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select><button class="adm-btn sm st-print" type="button" onclick="window.print()">A4로 인쇄 · PDF 저장</button></div><div id="rp-body" class="rp"><p class="adm-empty">불러오는 중…</p></div>');
    $('#rp-m').onchange = function () { viewReport.m = this.value; viewReport(); };
    var F = M + '-01', T = last(M), y = +M.slice(0, 4), mo = +M.slice(5);
    var keys = Object.keys(BOARDS);
    Promise.all([
      API.mode === 'live' ? api('stats?from=' + F + '&to=' + T).catch(function () { return {}; }) : Promise.resolve({}),
      API.mode === 'live' ? api('summary?month=' + M).catch(function () { return {}; }) : Promise.resolve({}),
      Promise.all(keys.map(board))
    ]).then(function (r) {
      var st = r[0] || {}, sm = r[1] || {}, B = r[2], c = st.cur || {}, p = st.prevTotals || {};
      var posts = keys.map(function (k, i) { return { k: k, name: BOARDS[k].name, L: B[i].posts.filter(function (x) { return String(x.d || '').slice(0, 7) === M; }) }; });
      var totalPosts = posts.reduce(function (a, b) { return a + b.L.length; }, 0);
      var kreg = {}; (st.regions || []).forEach(function (x) { var k = REG[x.k] || x.k; kreg[k] = (kreg[k] || 0) + x.v; });
      var regs = Object.keys(kreg).map(function (k) { return [k, kreg[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var rt = regs.reduce(function (a, x) { return a + x[1]; }, 0), stot = (st.sources || []).reduce(function (a, x) { return a + x.c; }, 0);
      var S = [];
      if (c.pv) S.push('홈페이지 방문 ' + n(c.visits) + '회, 페이지뷰 ' + n(c.pv) + '회' + (p.pv ? '로 지난달보다 ' + Math.abs(Math.round((c.pv - p.pv) / p.pv * 100)) + '% ' + (c.pv >= p.pv ? '늘었습니다.' : '줄었습니다.') : '였습니다.'));
      if (totalPosts) S.push('새 글 ' + totalPosts + '건을 올렸습니다 (' + posts.filter(function (x) { return x.L.length; }).map(function (x) { return x.name + ' ' + x.L.length; }).join(', ') + ').');
      if (sm.can) S.push('입사 지원 ' + sm.apply.month + '건, 후원 신청 ' + sm.donate.month + '건' + (sm.donate.amount ? '(신청 금액 ' + n(sm.donate.amount) + '원)' : '') + ', 모집 알림 신청 ' + sm.subscribe.month + '명을 받았습니다.');
      if (regs.length) S.push('방문 지역은 ' + regs.slice(0, 3).map(function (x) { return x[0] + ' ' + pct(x[1], rt) + '%'; }).join(', ') + ' 순입니다.');
      function tbl(head, rows) { return rows.length ? '<table class="rp-t"><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i ? ' class="n"' : '') + '>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p class="rp-none">기록 없음</p>'; }
      var notable = posts.filter(function (x) { return x.k === 'notice' || x.k === 'blog' || x.k === 'press'; }).map(function (x) { return x.L.slice(0, 6).map(function (q) { return [esc(x.name), esc(q.d.slice(5)), esc(q.t)]; }); }).reduce(function (a, b) { return a.concat(b); }, []);
      $('#rp-body').innerHTML =
        '<div class="rp-h"><div><b>사회적협동조합 사람과세상</b><h2>' + y + '년 ' + mo + '월 홈페이지 운영 보고</h2></div><small>기간 ' + F + ' ~ ' + T + '<br>작성 ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) + '</small></div>' +
        '<section class="rp-s"><h3>요약</h3>' + (S.length ? '<ul>' + S.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<p class="rp-none">이 달의 기록이 없습니다.</p>') + '</section>' +
        '<section class="rp-s"><h3>1. 방문</h3><div class="rp-kpi"><div><span>방문</span><b>' + n(c.visits) + chg(c.visits, p.visits) + '</b></div><div><span>페이지뷰</span><b>' + n(c.pv) + chg(c.pv, p.pv) + '</b></div><div><span>방문당 페이지</span><b>' + (c.visits ? (c.pv / c.visits).toFixed(1) : '0') + '</b></div><div><span>평균 머문 시간</span><b>' + (c.dur >= 60 ? Math.floor(c.dur / 60) + '분 ' + (c.dur % 60) + '초' : n(c.dur) + '초') + '</b></div><div><span>휴대폰 비율</span><b>' + pct((st.devices || []).filter(function (x) { return x.k !== 'pc'; }).reduce(function (a, x) { return a + x.v; }, 0), (st.devices || []).reduce(function (a, x) { return a + x.v; }, 0)) + '%</b></div></div>' +
        '<div class="rp-2">' + '<div><h4>지역 (시·도)</h4>' + tbl(['지역', '방문', '비율'], regs.slice(0, 6).map(function (x) { return [x[0], n(x[1]), pct(x[1], rt) + '%']; })) + '</div>' +
        '<div><h4>들어온 경로</h4>' + tbl(['경로', '방문', '비율'], (st.sources || []).slice(0, 6).map(function (x) { return [SRC[x.k] || x.k, n(x.c), pct(x.c, stot) + '%']; })) + '</div></div>' +
        '<h4>많이 본 페이지</h4>' + tbl(['페이지', '페이지뷰', '방문'], (st.pages || []).slice(0, 8).map(function (x) { return [esc(x.t || x.k), n(x.pv), n(x.v)]; })) + '</section>' +
        '<section class="rp-s"><h3>2. 게시글</h3>' + tbl(['게시판', '새 글'], posts.map(function (x) { return [x.name, n(x.L.length)]; }).concat([['<b>합계</b>', '<b>' + n(totalPosts) + '</b>']])) + (notable.length ? '<h4>주요 글</h4>' + tbl(['게시판', '날짜', '제목'], notable).replace(/<td class="n">([^<]{12,})<\/td><\/tr>/g, '<td>$1</td></tr>') : '') + '</section>' +
        (sm.can ? '<section class="rp-s"><h3>3. 접수</h3>' + tbl(['구분', '이 달 접수', '처리 대기(현재)'], [['입사 지원서', n(sm.apply.month), n(sm.apply.new)], ['후원 신청', n(sm.donate.month) + (sm.donate.amount ? ' (' + n(sm.donate.amount) + '원)' : ''), n(sm.donate.new)], ['모집 알림 신청', n(sm.subscribe.month), '받는 중 ' + n(sm.subscribe.on) + '명']]) + '</section>' : '') +
        ((st.chat || []).length || (st.miss || []).length ? '<section class="rp-s"><h3>4. 챗봇 상담</h3><div class="rp-2"><div><h4>많이 물은 질문</h4>' + tbl(['질문', '횟수'], (st.chat || []).slice(0, 5).map(function (x) { return [esc(x.k), n(x.c)]; })) + '</div><div><h4>답을 못 찾은 질문</h4>' + tbl(['질문', '횟수'], (st.miss || []).slice(0, 5).map(function (x) { return [esc(x.k), n(x.c)]; })) + '</div></div></section>' : '') +
        '<p class="rp-foot">방문 수는 같은 기기를 하루 단위로 한 번 센 값이며, 이름·IP·쿠키는 남기지 않습니다. 방문 통계는 ' + esc(st.since || '2026-12-08') + '부터 기록했습니다.</p>';
    });
  }

  /* ---------- 월간 리포트 (공개용, 한글·영문) ---------- */
  function viewReports(m) {
    var now = new Date(Date.now() + 9 * 3600e3), cur = now.toISOString().slice(0, 7), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    var KIND = { activity: '교육·행사', call: '모집', press: '언론 보도', newsletter: '뉴스레터', plan: '계획' };
    if (!m) {
      main('<h1>월간 리포트</h1><p class="lead">지난달 활동과 이번 달 계획을 한글·영문으로 홈페이지(<a href="../report/" target="_blank">한글</a> · <a href="../en/report/" target="_blank">영문</a>)에 공개합니다. 매달 1일 아침 지난달 초안이 자동으로 만들어지고, 여기서 고친 뒤 [공개]를 눌러야 홈페이지에 나옵니다.</p>' +
        '<div class="adm-bar"><select class="adm-sel" id="rr-m"><option>' + prev + '</option><option>' + cur + '</option></select><button class="adm-btn pri" type="button" id="rr-new">초안 만들기</button></div><div id="rr-l"><p class="adm-empty">불러오는 중…</p></div>');
      if (API.mode !== 'live') { $('#rr-l').innerHTML = '<p class="adm-empty">로그인한 뒤에 볼 수 있습니다.</p>'; return; }
      api('reports').then(function (d) {
        var L = d.items || [];
        $('#rr-l').innerHTML = L.length ? '<table class="adm-table"><thead><tr><th>달</th><th>상태</th><th>영문</th><th>마지막 저장</th><th></th></tr></thead><tbody>' + L.map(function (x) { return '<tr><td class="t"><a href="#reports/' + x.m + '">' + x.m + '</a></td><td><span class="adm-chip ' + (x.status === 'published' ? 'live' : 'off') + '">' + (x.status === 'published' ? '공개 중' : '초안') + '</span></td><td>' + (x.en ? '있음' : '<small>비어 있음</small>') + '</td><td class="n"><small>' + esc((x.updated || x.made || '').slice(0, 16).replace('T', ' ')) + (x.by ? ' · ' + esc(x.by) : '') + '</small></td><td class="n"><a class="adm-btn sm" href="#reports/' + x.m + '">열기</a></td></tr>'; }).join('') + '</tbody></table>' : '<p class="adm-empty">아직 초안이 없습니다. 위에서 달을 고르고 [초안 만들기]를 누르세요.</p>';
      }).catch(function (e) { $('#rr-l').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
      $('#rr-new').onclick = function () { location.hash = '#reports/' + $('#rr-m').value; };
      return;
    }
    main('<h1>월간 리포트 · ' + esc(m) + '</h1><p class="lead" id="rr-sub">불러오는 중…</p><div id="rr-ed"></div>');
    var keys = ['notice', 'blog', 'press'];
    Promise.all([api('reports?m=' + m), Promise.all(keys.map(board))]).then(function (r) {
      var R = r[0].item, fresh = !R;
      if (!R) { var B = {}; keys.forEach(function (k, i) { B[k] = r[1][i].posts; }); R = window.PNSReport.build(B, m); }
      $('#rr-sub').innerHTML = fresh ? '홈페이지 글로 새 초안을 만들었습니다. 고친 뒤 [초안 저장] 또는 [공개]를 누르세요.' : (R.status === 'published' ? '<span class="adm-chip live">공개 중</span> 고친 뒤 [공개]를 다시 누르면 홈페이지에 반영됩니다.' : '<span class="adm-chip off">초안</span> 아직 홈페이지에 나오지 않습니다.');
      draw(R);
    }).catch(function (e) { $('#rr-sub').textContent = e.message; });
    function inp(id, v, ph, en) { return '<input class="adm-in' + (en ? ' rr-en' : '') + '" data-k="' + id + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '">'; }
    function ta(id, v, ph, en) { return '<textarea class="adm-in' + (en ? ' rr-en' : '') + '" rows="3" data-k="' + id + '" placeholder="' + esc(ph || '') + '">' + esc(v || '') + '</textarea>'; }
    function draw(R) {
      R.en = R.en || {}; ['done', 'next', 'plan'].forEach(function (k) { R.ko[k] = R.ko[k] || []; R.en[k] = R.en[k] || []; });
      var row = function (sec, x, i) { var e = R.en[sec][i] || {}; return '<div class="rr-item' + (x.on === false ? ' off' : '') + '"><label class="rr-on"><input type="checkbox" data-on="' + sec + '.' + i + '"' + (x.on === false ? '' : ' checked') + '></label><div class="rr-meta"><span class="adm-chip off">' + (KIND[x.kind] || '항목') + '</span><small>' + esc(x.d || x.when || '') + '</small></div><div class="rr-txt">' + inp(sec + '.' + i + '.ko', x.t, '한글') + inp(sec + '.' + i + '.en', e.t, 'English', true) + (sec === 'plan' ? inp(sec + '.' + i + '.when', x.when, '시기 (예: 1월 셋째 주)') : '') + '</div>' + (sec === 'plan' ? '<button class="adm-btn sm del" type="button" data-rm="' + i + '">빼기</button>' : '') + '</div>'; };
      $('#rr-ed').innerHTML =
        '<div class="adm-card rr"><h2>제목·요약</h2><div class="rr-2">' + inp('title.ko', R.ko.title, '제목') + inp('title.en', R.en.title, 'Title (English)', true) + ta('summary.ko', R.ko.summary, '요약') + ta('summary.en', R.en.summary, 'Summary (English)', true) + '</div></div>' +
        '<div class="adm-card rr"><h2>' + esc(m.slice(5).replace(/^0/, '')) + '월 활동 <small>체크를 끄면 공개 리포트에서 빠집니다</small></h2>' + (R.ko.done.length ? R.ko.done.map(function (x, i) { return row('done', x, i); }).join('') : '<p class="adm-empty">이 달에 올라온 활동 글이 없습니다.</p>') + '</div>' +
        '<div class="adm-card rr"><h2>이번 달 계획 <small>리포트가 나가는 달(' + esc(String(+m.slice(5) % 12 + 1)) + '월)의 계획</small></h2><h3 class="st-h3">공지사항에서 가져온 모집 일정</h3>' + (R.ko.next.length ? R.ko.next.map(function (x, i) { return row('next', x, i); }).join('') : '<p class="adm-empty">다음 달 모집 기간이 있는 공지가 없습니다.</p>') +
        '<h3 class="st-h3">직접 적는 계획</h3>' + R.ko.plan.map(function (x, i) { return row('plan', x, i); }).join('') + '<button class="adm-btn sm" type="button" id="rr-add">+ 계획 한 줄 더하기</button></div>' +
        '<div class="adm-card rr"><h2>남기는 말 <small>선택</small></h2><div class="rr-2">' + ta('note.ko', R.ko.note, '예: 새해에도 함께해 주세요') + ta('note.en', R.en.note, 'Note (English)', true) + '</div></div>' +
        '<div class="adm-inline" style="justify-content:flex-end;gap:8px"><a class="adm-btn" href="#reports">목록</a>' + (R.status === 'published' ? '<button class="adm-btn del" type="button" id="rr-unpub">공개 내리기</button>' : '') + '<button class="adm-btn" type="button" id="rr-save">초안 저장</button><button class="adm-btn pri" type="button" id="rr-pub">공개</button></div>';
      function read() {
        $$('#rr-ed [data-k]').forEach(function (el) {
          var k = el.getAttribute('data-k').split('.'), v = el.value.trim();
          if (k.length === 2) (k[1] === 'en' ? R.en : R.ko)[k[0]] = v;
          else { var sec = k[0], i = +k[1], f = k[2]; if (f === 'ko') R.ko[sec][i].t = v; else if (f === 'en') { R.en[sec][i] = R.en[sec][i] || {}; R.en[sec][i].t = v; } else R.ko[sec][i][f] = v; }
        });
        $$('#rr-ed [data-on]').forEach(function (el) { var k = el.getAttribute('data-on').split('.'); R.ko[k[0]][+k[1]].on = el.checked; });
        R.ko.plan = R.ko.plan.filter(function (x, i) { var keep = x.t || (R.en.plan[i] || {}).t; if (!keep) R.en.plan[i] = null; return keep; }); R.en.plan = R.en.plan.filter(function (x) { return x !== null; });
        R.updated = new Date().toISOString(); R.by = USER.name;
      }
      $$('#rr-ed [data-on]').forEach(function (el) { el.onchange = function () { el.closest('.rr-item').classList.toggle('off', !el.checked); }; });
      $('#rr-add').onclick = function () { read(); R.ko.plan.push({ kind: 'plan', t: ' ', when: '', on: true }); R.en.plan.push({ t: '' }); draw(R); R.ko.plan[R.ko.plan.length - 1].t = ''; var ins = $$('#rr-ed [data-k="plan.' + (R.ko.plan.length - 1) + '.ko"]')[0]; if (ins) { ins.value = ''; ins.focus(); } };
      $$('#rr-ed [data-rm]').forEach(function (b) { b.onclick = function () { read(); var i = +b.getAttribute('data-rm'); R.ko.plan.splice(i, 1); R.en.plan.splice(i, 1); draw(R); }; });
      function saveDraft(msg) { API.queue('private:reports/' + m + '.json', 'json', R, '월간 리포트 초안 ' + m); return API.commit(msg); }
      $('#rr-save').onclick = function () { read(); saveDraft('월간 리포트 초안 저장 ' + m).then(function (ok) { if (ok) toast('초안을 저장했습니다. 홈페이지에는 아직 나오지 않습니다.'); }); };
      $('#rr-pub').onclick = function () {
        read();
        var noEn = !R.en.summary || R.ko.done.some(function (x, i) { return x.on !== false && !(R.en.done[i] || {}).t; });
        if (noEn && !confirm('영문이 비어 있는 칸이 있습니다. 비어 있는 영문은 한글 그대로 나옵니다. 그래도 공개할까요?')) return;
        if (!confirm(m + ' 리포트를 홈페이지(한글·영문)에 공개할까요?')) return;
        R.status = 'published'; R.published = R.published || new Date().toISOString();
        var pub = function (lang) {
          var L = R[lang] || {}, K = R.ko, pick = function (sec) { return K[sec].map(function (x, i) { if (x.on === false) return null; var t = lang === 'en' ? ((R.en[sec][i] || {}).t || x.t) : x.t; return { kind: x.kind, d: x.d, when: x.when, t: t, b: x.b, id: x.id, th: x.th }; }).filter(Boolean); };
          return { title: L.title || K.title, summary: L.summary || K.summary, done: pick('done'), next: pick('next').concat(pick('plan')), note: L.note || '' };
        };
        API.queue('data/reports/' + m + '.json', 'json', { m: m, published: R.published, ko: pub('ko'), en: pub('en') }, '월간 리포트 공개 ' + m);
        getJSON(ROOT + 'data/reports/index.json').catch(function () { return []; }).then(function (idx) {
          idx = (idx || []).filter(function (x) { return x.m !== m; }); var nn = {}; R.ko.done.forEach(function (x) { if (x.on !== false) nn[x.kind] = (nn[x.kind] || 0) + 1; }); idx.push({ m: m, ko: R.ko.title, en: R.en.title || R.ko.title, th: (R.ko.done.filter(function (x) { return x.on !== false && x.kind === 'activity' && x.th; })[0] || {}).th || '', n: nn }); idx.sort(function (a, b) { return a.m < b.m ? 1 : -1; });
          API.queue('data/reports/index.json', 'json', idx, '월간 리포트 목록');
          return saveDraft('월간 리포트 공개 ' + m);
        }).then(function (ok) { if (ok) { toast('공개했습니다. 1~2분 뒤 홈페이지에 나옵니다.'); viewReports(m); } });
      };
      if ($('#rr-unpub')) $('#rr-unpub').onclick = function () {
        if (!confirm('홈페이지에서 이 리포트를 내릴까요? 초안은 남습니다.')) return;
        R.status = 'draft';
        API.queue('data/reports/' + m + '.json', 'delete', null, '월간 리포트 내림 ' + m);
        getJSON(ROOT + 'data/reports/index.json').catch(function () { return []; }).then(function (idx) {
          API.queue('data/reports/index.json', 'json', (idx || []).filter(function (x) { return x.m !== m; }), '월간 리포트 목록');
          return saveDraft('월간 리포트 내림 ' + m);
        }).then(function (ok) { if (ok) { toast('홈페이지에서 내렸습니다.'); viewReports(m); } });
      };
    }
  }

  /* ---------- 대시보드 ---------- */
  function viewHome() {
    main('<h1>대시보드</h1><p class="lead">' + esc(USER.name) + '님, 안녕하세요. 자주 하는 일을 바로 시작할 수 있습니다.</p>' +
      '<div class="adm-bar"><a class="adm-btn pri" href="#write/notice">공지 쓰기</a><a class="adm-btn" href="#write/news">소식 쓰기</a><a class="adm-btn" href="#write/blog">블로그 쓰기</a><a class="adm-btn" href="#banners">배너 걸기</a></div>' +
      '<div class="adm-card h-now" id="h-now" hidden><h2>오늘의 현황</h2><div class="adm-grid" id="h-nowg"></div><div id="h-recent"></div></div>' +
      '<div class="adm-grid" id="h-stats"></div>' +
      '<div class="adm-card" style="margin-top:16px"><h2>지금 모집 중인 글</h2><div id="h-open"><p class="adm-empty">불러오는 중…</p></div></div>' +
      '<div class="adm-card"><h2>노출 중인 배너</h2><div id="h-ban"></div></div>');
    var keys = Object.keys(BOARDS);
    Promise.all(keys.map(board)).then(function (L) {
      $('#h-stats').innerHTML = L.map(function (d, i) { return '<a class="adm-stat" href="#board/' + keys[i] + '"><b>' + d.posts.length.toLocaleString() + '</b><span>' + BOARDS[keys[i]].name + '</span></a>'; }).join('');
      paintNew();
      var open = [];
      L.forEach(function (d, i) { d.posts.forEach(function (p) { var s = status(p.r); if (s === 'open' || s === 'urgent' || s === 'soon') open.push([keys[i], p, s]); }); });
      $('#h-open').innerHTML = open.length ? '<table class="adm-table"><tbody>' + open.map(function (x) { return '<tr><td class="n"><span class="adm-chip live">' + ST[x[2]] + '</span></td><td class="t"><a href="#write/' + x[0] + '/' + encodeURIComponent(x[1].id) + '">' + esc(x[1].t) + '</a></td><td class="n" data-rl="' + esc(x[1].id) + '"></td><td class="n">~' + esc(x[1].r.e || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="adm-empty">지금 모집 중인 글이 없습니다. 모집 글을 쓸 때 모집 기간을 넣으면 여기에 나옵니다.</p>';
      if (open.length && API.mode === 'live') api('recruit-links').then(function (d) { var L = d.links || {}; $$('#h-open [data-rl]').forEach(function (td) { var x = L[td.getAttribute('data-rl')]; td.innerHTML = x && x.url ? '<a class="adm-btn sm pri" href="' + esc(x.url) + '" target="_blank" rel="noopener">신청 결과 보기</a>' : '<a class="adm-btn sm" href="#write/notice/' + encodeURIComponent(td.getAttribute('data-rl')) + '">결과 링크 넣기</a>'; }); }).catch(function () {});
    });
    if (API.mode === 'live') {
      var k0 = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), k7 = new Date(Date.now() + 9 * 3600e3 - 6 * 864e5).toISOString().slice(0, 10);
      Promise.all([api('summary').catch(function () { return {}; }), api('stats?from=' + k7 + '&to=' + k0).catch(function () { return {}; })]).then(function (r) {
        var sm = r[0] || {}, st = r[1] || {}, today = (st.series || []).filter(function (x) { return x.day === k0; })[0] || { pv: 0, v: 0 }, T = [];
        if (st.cur) { T.push(['#stats', today.v, '오늘 방문', '페이지뷰 ' + Number(today.pv).toLocaleString()]); T.push(['#stats', st.cur.visits, '최근 7일 방문', '페이지뷰 ' + Number(st.cur.pv).toLocaleString()]); }
        if (sm.can) {
          T.push(['#inbox/apply', sm.apply.new, '새 입사 지원서', '전체 ' + sm.apply.total + '건', sm.apply.new]);
          T.push(['#inbox/donate', sm.donate.new, '새 후원 신청', '전체 ' + sm.donate.total + '건', sm.donate.new]);
          if (sm.check) T.push(['#inbox/check', sm.check.new, '새 자가진단 결과', '전체 ' + sm.check.total + '건', sm.check.new]);
          if (sm.partner) T.push(['#inbox/partner', sm.partner.new, '새 사업제휴 신청', '전체 ' + sm.partner.total + '건', sm.partner.new]);
          if (sm.pool) T.push(['#inbox/pool', sm.pool.new, '새 전문가 풀 등록', '전체 ' + sm.pool.total + '명', sm.pool.new]);
          T.push(['#inbox/subscribe', sm.subscribe.on, '모집 알림 신청자', '그만 받음 ' + sm.subscribe.off + '명']);
        }
        if (!T.length) return;
        $('#h-now').hidden = false;
        $('#h-nowg').innerHTML = T.map(function (t) { return '<a class="adm-stat' + (t[4] ? ' hot' : '') + '" href="' + t[0] + '"><b>' + Number(t[1] || 0).toLocaleString() + '</b><span>' + t[2] + '</span><small>' + t[3] + '</small></a>'; }).join('');
        var rc = sm.can ? sm.apply.recent.filter(function (x) { return x.status === 'new'; }).map(function (x) { return ['#inbox/apply', '입사 지원', x.name + ' · ' + (x.field || ''), x.at]; }).concat((sm.check ? sm.check.recent : []).filter(function (x) { return x.status === 'new'; }).map(function (x) { return ['#inbox/check', '자가진단', x.name + ' · ' + (x.top || ''), x.at]; })).concat((sm.partner ? sm.partner.recent : []).filter(function (x) { return x.status === 'new'; }).map(function (x) { return ['#inbox/partner', '사업제휴', x.name + ' · ' + (x.top || ''), x.at]; })).concat((sm.pool ? sm.pool.recent : []).filter(function (x) { return x.status === 'new'; }).map(function (x) { return ['#inbox/pool', '전문가 풀', x.name + ' · ' + (x.top || ''), x.at]; })).concat(sm.donate.recent.filter(function (x) { return x.status === 'new'; }).map(function (x) { return ['#inbox/donate', '후원 신청', x.name + ' · ' + (x.kind || ''), x.at]; })) : [];
        $('#h-recent').innerHTML = rc.length ? '<h3 class="st-h3">처리를 기다리는 접수</h3><table class="adm-table"><tbody>' + rc.map(function (x) { return '<tr data-new-r="' + x[0].slice(1) + '" data-new-at="' + esc(x[3] || '') + '"><td class="n"><span class="adm-chip live">' + x[1] + '</span></td><td class="t"><a href="' + x[0] + '">' + esc(x[2]) + '</a></td><td class="n"><small>' + esc(x[3]) + '</small></td></tr>'; }).join('') + '</tbody></table>' : '';
        paintNew();
      });
    }
    var live = (window.BANNERS || []).filter(function (b) { return bannerState(b) === 'live'; });
    $('#h-ban').innerHTML = live.length ? live.map(function (b) { return '<p>• ' + esc(b.title) + (b.basic ? ' <span class="adm-chip off">일반</span>' : '') + '</p>'; }).join('') : '<p class="adm-empty">노출 중인 배너가 없습니다.</p>';
  }

  /* ---------- 게시판 목록 ---------- */
  function viewBoard(b) {
    main('<h1>' + BOARDS[b].name + '</h1><p class="lead">글을 눌러 고치거나, 새 글을 씁니다.</p>' +
      '<div class="adm-bar"><a class="adm-btn pri" href="#write/' + b + '">새 글 쓰기</a><span class="sp"></span>' +
      '<select class="adm-sel" id="f-cat"><option value="">말머리 전체</option>' + BOARDS[b].cats.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>' +
      '<input class="adm-in" id="f-q" type="search" placeholder="제목 검색"></div>' +
      '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>말머리</th><th>제목</th><th>상태</th><th>날짜</th><th></th></tr></thead><tbody id="f-list"><tr><td colspan="5" class="adm-empty">불러오는 중…</td></tr></tbody></table></div><div class="adm-pages" id="f-pages"></div>');
    var page = 1;
    board(b).then(function (d) {
      function draw() {
        var cat = $('#f-cat').value, q = $('#f-q').value.trim().toLowerCase();
        var L = d.posts.filter(function (p) { return (!cat || p.c === cat) && (!q || p.t.toLowerCase().indexOf(q) >= 0); });
        var per = 20, pages = Math.max(1, Math.ceil(L.length / per)); page = Math.min(page, pages);
        $('#f-list').innerHTML = L.slice((page - 1) * per, page * per).map(function (p) {
          var s = status(p.r), flags = (p.pin ? '<span class="adm-chip wait">고정</span> ' : '') + (p.at && p.at > TODAY ? '<span class="adm-chip wait">예약 ' + esc(p.at) + '</span> ' : '') + (s ? '<span class="adm-chip ' + (s === 'closed' ? 'off' : 'live') + '">' + ST[s] + '</span>' : '');
          return '<tr><td class="n"><span class="adm-chip">' + esc(p.c) + '</span></td><td class="t"><a href="#write/' + b + '/' + encodeURIComponent(p.id) + '">' + esc(p.t) + '</a>' + (p.f ? ' <small>📎' + p.f + '</small>' : '') + '</td><td class="n">' + flags + '</td><td class="n">' + esc(p.a ? p.d.slice(0, 4) : p.d) + '</td><td class="n"><a class="adm-btn sm" href="../board/view.html?b=' + b + '&id=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">보기</a></td></tr>';
        }).join('') || '<tr><td colspan="5" class="adm-empty">글이 없습니다.</td></tr>';
        var pg = ''; var s0 = Math.max(1, page - 4), e0 = Math.min(pages, s0 + 9);
        for (var i = s0; i <= e0; i++) pg += '<button type="button" data-p="' + i + '"' + (i === page ? ' aria-current="true"' : '') + '>' + i + '</button>';
        $('#f-pages').innerHTML = pages > 1 ? pg : '';
      }
      $('#f-cat').onchange = function () { page = 1; draw(); };
      $('#f-q').oninput = function () { page = 1; draw(); };
      $('#f-pages').onclick = function (e) { var p = e.target.getAttribute('data-p'); if (p) { page = +p; draw(); } };
      draw();
    });
  }

  /* ---------- 글쓰기·고치기 ---------- */
  function viewWrite(b, id) {
    var isNew = !id;
    main('<h1>' + BOARDS[b].name + ' · ' + (isNew ? '새 글' : '글 고치기') + '</h1><p class="lead" id="w-sub">' + (isNew ? '' : '불러오는 중…') + '</p>' +
      '<form class="adm-card adm-form" id="w-form" autocomplete="off">' +
      '<div class="adm-row"><label for="w-board">게시판</label><div><select class="adm-sel" id="w-board">' + Object.keys(BOARDS).map(function (k) { return '<option value="' + k + '"' + (k === b ? ' selected' : '') + '>' + BOARDS[k].name + '</option>'; }).join('') + '</select>' + (isNew ? '' : '<div class="hint">게시판을 바꾸면 글이 그 게시판으로 옮겨집니다.</div>') + '</div></div>' +
      '<div class="adm-row"><label for="w-cat">말머리</label><div><select class="adm-sel" id="w-cat"></select></div></div>' +
      '<div class="adm-row" id="w-outlet-row" hidden><label for="w-outlet">언론사</label><div><div class="adm-inline"><select class="adm-sel" id="w-outlet"><option value="">언론사 고르기</option></select><input class="adm-in" id="w-outlet-in" placeholder="언론사 이름" maxlength="20" hidden></div><div class="hint">고르면 언론사 이름으로 썸네일이 자동으로 만들어지고(아래 검색·공유 미리보기에서 확인), 저장할 때 제목 앞에 (언론사)가 붙습니다. 목록에 없으면 맨 아래 \'직접 입력…\'을 고르고 이름을 쓰세요.</div></div></div>' +
      '<div class="adm-row"><label for="w-title">제목</label><div><input class="adm-in" id="w-title" style="width:100%" required maxlength="150"></div></div>' +
      '<div class="adm-row" id="w-ins-row" hidden><label>필자·요약</label><div><div class="adm-inline"><select class="adm-sel" id="w-wt" aria-label="필자 구분"><option value="staff">임직원</option><option value="org">법인</option><option value="guest">객원</option></select><select class="adm-sel" id="w-person" aria-label="임직원 고르기"><option value="">임직원 고르기</option></select><input class="adm-in" id="w-au" placeholder="필자 이름" maxlength="40"><input class="adm-in" id="w-role" placeholder="직함·소속 (예: 창업육성본부장)" maxlength="40"></div><input class="adm-in" id="w-bio" style="width:100%;margin-top:6px" placeholder="필자 한 줄 소개 (글 끝에 나옵니다)" maxlength="120"><textarea class="adm-in" id="w-sum" rows="2" style="width:100%;margin-top:6px" placeholder="목록에 보일 요약 2~3줄 (비우면 본문 앞부분)" maxlength="200"></textarea><div class="hint">본문에 사진이 없고 썸네일도 넣지 않으면, 저장할 때 제목과 분류로 썸네일을 자동으로 만듭니다.</div></div></div>' +
      '<div class="adm-row"><label for="w-date" id="w-date-lb">게시일</label><div><div class="adm-inline"><input class="adm-in" id="w-date" type="date" required><label class="adm-inline"><input type="checkbox" id="w-pin"> 목록 맨 위에 고정</label></div><div class="hint">오늘 이후 날짜를 넣으면 그날부터 보입니다(예약 게시).</div></div></div>' +
      '<div class="adm-row" id="w-rec-row"><label>모집 기간</label><div><div class="adm-inline"><label class="adm-inline"><input type="checkbox" id="w-rec"> 모집 글입니다</label><input class="adm-in" id="w-rs" type="date" aria-label="모집 시작일"> ~ <input class="adm-in" id="w-re" type="date" aria-label="모집 마감일"></div><div class="hint">마감일이 지나면 \'마감\'으로, 마감 3일 전부터 \'마감 임박\'으로 자동으로 바뀝니다.</div></div></div>' +
      '<div class="adm-row" id="w-ap-row"><label>신청 링크</label><div><input class="adm-in" id="w-apply" type="url" style="width:100%" placeholder="신청서 주소 (예: 구글폼·네이버폼) — 글에 [신청하기] 버튼으로 나옵니다"><input class="adm-in" id="w-result" type="url" style="width:100%;margin-top:6px" placeholder="신청 결과 보기 주소 (예: 응답 시트) — 관리자만 봅니다"><div class="hint">신청 결과 주소는 홈페이지에 공개되지 않고 비공개 저장소에만 저장됩니다. 관리자 대시보드 \'지금 모집 중인 글\'에서 [신청 결과 보기]로 열 수 있습니다.</div></div></div>' +
      '<div class="adm-row" id="w-psum-row" hidden><label for="w-psum">요약글</label><div><textarea class="adm-in" id="w-psum" rows="4" style="width:100%" maxlength="400" placeholder="기사 앞부분 2~3줄 (전문은 넣지 않습니다)"></textarea><div class="hint">기사 저작권은 언론사에 있어 전문을 옮기지 않습니다. 끝에 \'기사 원문 보기\' 링크가 자동으로 붙습니다.</div></div></div>' +
      '<div class="adm-row" id="w-link-row" hidden><label for="w-link">원문 기사 링크</label><div><input class="adm-in" id="w-link" type="url" style="width:100%" placeholder="https://"></div></div>' +
      '<div class="adm-row" id="w-body-row"><label>본문</label><div><div id="adm-editor"></div><div class="hint">사진은 끌어다 놓거나 붙여 넣으면 들어갑니다. 가로 1600px로 줄이고 위치정보는 지워서 올립니다.</div></div></div>' +
      '<div class="adm-row" id="w-thumb-row" hidden><label>썸네일</label><div><div class="adm-thumb-box"><span class="adm-thumb-prev" id="w-thumb-prev"></span><div><label class="adm-drop sm" id="w-thumb-drop"><input type="file" id="w-thumb-file" accept="image/*" hidden><b>썸네일 사진을 끌어다 놓으세요</b><span>안 넣으면 본문 첫 사진을 자동으로 씁니다</span></label><button class="adm-btn sm" type="button" id="w-thumb-clear" hidden>자동으로 되돌리기</button> <button type="button" class="adm-btn sm" id="w-thumb-gen" hidden>제목으로 썸네일 만들기</button></div></div></div></div>' +
      '<div class="adm-row" id="w-file-row"><label>첨부파일</label><div><ul class="adm-files" id="w-files"></ul><label class="adm-drop" id="w-drop"><input type="file" id="w-file" multiple hidden><b>파일을 여기로 끌어다 놓으세요</b><span>여러 개를 한 번에 놓을 수 있습니다 · 또는 눌러서 고르기</span></label><div class="hint">첨부는 나스에 올라가고 글에는 내려받기 링크가 붙습니다.</div></div></div>' +
      '<div class="adm-row"><label>검색·공유 미리보기</label><div><div class="adm-seo" id="w-seo"></div><div class="hint">구글·네이버 검색 결과와 카카오톡·페이스북에 주소를 붙였을 때 대략 이렇게 보입니다. 저장하면 검색엔진에 새 글이 있다고 바로 알립니다.</div></div></div>' +
      '<div class="adm-row"><label>페이스북</label><div><label class="adm-inline"><input type="checkbox" id="w-fb"' + (isNew && /notice|blog|press/.test(b) ? ' checked' : '') + '> 저장할 때 법인 페이스북에도 올리기</label><div class="hint" id="w-fb-hint">제목·본문 앞부분·글 주소가 올라갑니다. 예약 게시 글은 올리지 않습니다.</div></div></div>' +
      '<div class="adm-inline" style="justify-content:flex-end"><a class="adm-btn" href="#board/' + b + '">취소</a>' + (isNew ? '' : '<button class="adm-btn del" type="button" id="w-del">삭제</button>') + '<button class="adm-btn" type="button" id="w-preview">미리보기</button><button class="adm-btn pri" type="submit">' + (isNew ? '게시' : '저장') + '</button></div>' +
      '</form>');
    var files = [];
    function fillCats(k, cur) { $('#w-cat').innerHTML = BOARDS[k].cats.map(function (c) { return '<option' + (c === cur ? ' selected' : '') + '>' + c + '</option>'; }).join('') + (cur && BOARDS[k].cats.indexOf(cur) < 0 ? '<option selected>' + esc(cur) + '</option>' : ''); }
    function linkRow() { var on = $('#w-board').value === 'press' && $('#w-cat').value === '언론보도'; $('#w-link-row').hidden = $('#w-psum-row').hidden = !on; ['#w-rec-row', '#w-ap-row', '#w-body-row', '#w-file-row'].forEach(function (q) { if ($(q)) $(q).hidden = on; }); $('#w-date-lb').textContent = on ? '보도일' : '게시일'; $('#w-title').placeholder = on ? '기사 제목 (언론사는 위에서 고르세요)' : ''; }
    PRESS_BODY = function () { if (!$('#w-psum') || !($('#w-board').value === 'press' && $('#w-cat').value === '언론보도')) return null; var t = $('#w-psum').value.trim(), l = $('#w-link').value.trim(); return (t ? t.split(/\n+/).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') : '') + (l ? '<p><a href="' + esc(l) + '" target="_blank" rel="noopener">기사 원문 보기</a></p>' : ''); };
    function recState() { var on = $('#w-rec').checked; $('#w-rs').disabled = $('#w-re').disabled = !on; $('#w-ap-row').hidden = !on; }
    function drawFiles() { $('#w-files').innerHTML = files.map(function (f, i) { return '<li>📎 ' + esc(f.name) + (f.bytes ? ' <small>' + (f.bytes > 1048576 ? (f.bytes / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(f.bytes / 1024)) + 'KB') + '</small>' : '') + (f.file ? ' <span class="adm-chip wait">새 파일</span>' : '') + ' <button class="adm-btn sm del" type="button" data-i="' + i + '">빼기</button></li>'; }).join(''); }
    $('#w-board').onchange = function () { fillCats(this.value); linkRow(); thumbRow(); };
    $('#w-cat').addEventListener('change', function () { linkRow(); thumbRow(); if (thumb && thumb.auto) { thumb = null; drawThumb(); } });
    $('#w-outlet').onchange = outletChanged; $('#w-outlet-in').onchange = outletChanged; $('#w-psum').addEventListener('input', function () { seo(); }); $('#w-date').addEventListener('change', function () { if (pressNews() && outletName()) genThumb().catch(function () {}); });
    $('#w-cat').onchange = linkRow;
    $('#w-rec').onchange = recState;
    $('#w-files').onclick = function (e) { var i = e.target.getAttribute('data-i'); if (i != null) { files.splice(+i, 1); drawFiles(); } };
    function addFiles(list) {
      var added = 0;
      Array.prototype.forEach.call(list, function (f) {
        if (!f.size && !f.type) return; /* 폴더는 건너뜀 */
        if (files.some(function (x) { return x.name === f.name && x.bytes === f.size; })) return;
        files.push({ name: f.name, bytes: f.size, file: f }); added++;
      });
      if (added) toast('첨부 ' + added + '개를 넣었습니다.');
      drawFiles();
    }
    $('#w-file').onchange = function () { addFiles(this.files); this.value = ''; };
    var dz = $('#w-drop');
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
    dz.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });

    var thumb = null; /* 직접 넣은 썸네일 경로 (media/...) */
    function pressNews() { return $('#w-board').value === 'press' && $('#w-cat').value === '언론보도'; }
    var OUTLETS = ['경기일보', '경인일보', '경제뉴스 TV', '공감신문', '국민일보', '더파워뉴스', '데일리경제', '동아일보', '뉴시스', '뉴스1', '매일경제', '머니투데이', '맘스커리어', '시선뉴스', '연합뉴스', '이로운넷', '이데일리', '중부일보', '사회적경제뉴스', '중앙일보', '피앤피뉴스', '한국경제', '헤럴드경제'];
    function titleOutlet() { var m = /^\s*\(([^)]+)\)/.exec($('#w-title').value); return m ? m[1].trim() : ''; }
    function outletName() { var v = $('#w-outlet').value; if (v === '_') v = $('#w-outlet-in').value.trim(); return v || titleOutlet(); }
    function fillOutlets(cur) {
      var list = OUTLETS.slice(); if (cur && list.indexOf(cur) < 0) list.push(cur); list.sort(function (a, b) { return a.localeCompare(b, 'ko'); });
      $('#w-outlet').innerHTML = '<option value="">언론사 고르기</option>' + list.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '<option value="_">직접 입력…</option>';
      $('#w-outlet-in').hidden = true;
    }
    function outletChanged() { $('#w-outlet-in').hidden = $('#w-outlet').value !== '_'; if (outletName()) genThumb().catch(function () {}); }
    function thumbRow() { var k = $('#w-board').value; $('#w-thumb-row').hidden = !(k === 'blog' || k === 'data' || k === 'insight' || k === 'press') || pressNews(); $('#w-ins-row').hidden = k !== 'insight'; $('#w-thumb-gen').hidden = !(k === 'insight' || pressNews()); $('#w-outlet-row').hidden = !pressNews(); $('#w-thumb-gen').textContent = pressNews() ? '언론사 이름으로 썸네일 만들기' : '제목으로 썸네일 만들기'; }
    function genThumb() { if (pressNews() && !outletName()) { toast('언론사를 먼저 골라 주세요.'); return Promise.reject(); } return (pressNews() ? pressThumb(outletName(), ($('#w-date').value || TODAY).replace(/-/g, '.')) : insThumb($('#w-title').value.trim() || '제목', $('#w-cat').value)).then(function (bl) { return shrink(bl, 1200); }).then(function (r) { thumb = { path: blobs[r.url].path, view: r.url, auto: 1 }; drawThumb(); }); }
    $('#w-thumb-gen').onclick = function () { genThumb().then(function () { toast('썸네일을 만들었습니다.'); }).catch(function () {}); };
    function firstImg() { var m = bodyHTML(false).match(/src="(media\/[^"]+)"/); return m ? m[1] : null; }
    function drawThumb() {
      var src = thumb ? thumb.view : null, auto = !thumb;
      if (auto) { var f = firstImg(); src = f ? MEDIA + f.replace(/^media\//, '') : null; Object.keys(blobs).forEach(function (u) { if (f && blobs[u].path === f) src = u; }); }
      $('#w-thumb-prev').innerHTML = (src ? '<img src="' + esc(src) + '" alt="">' : '<em>사진 없음</em>') + '<small>' + (auto ? '자동(본문 첫 사진)' : '직접 넣은 썸네일') + '</small>';
      $('#w-thumb-clear').hidden = auto;
    }
    /* 검색·공유 미리보기: 서버(functions/_og.js)가 실제로 넣는 제목·설명·사진과 같은 규칙 */
    function seo() {
      var box = $('#w-seo'); if (!box) return;
      var k = $('#w-board').value, t = $('#w-title').value.trim() || '(제목)';
      var txt = function (h) { var d = document.createElement('div'); d.innerHTML = h; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
      var sum = k === 'insight' && $('#w-sum') ? $('#w-sum').value.trim() : '';
      var desc = (sum || txt(bodyHTML(true))).slice(0, 150);
      var src = thumb ? thumb.view : null; if (!src) { var f = firstImg(); if (f) { src = MEDIA + f.replace(/^media\//, ''); Object.keys(blobs).forEach(function (u) { if (blobs[u].path === f) src = u; }); } }
      var warn = [];
      if (t.length > 40) warn.push('제목이 ' + t.length + '자입니다. 검색 결과에서는 40자 안팎에서 잘립니다. 중요한 낱말을 앞쪽에 두세요.');
      if (desc.length < 40) warn.push('본문(또는 요약)이 짧아 검색 결과 설명이 비어 보일 수 있습니다.');
      if (!src) warn.push('사진이 없어 공유할 때 기관 로고 그림이 나옵니다. 본문에 사진을 넣거나 썸네일을 넣으면 눈에 더 잘 띕니다.');
      box.innerHTML = '<div class="seo-g"><small>www.pns.or.kr › board › ' + esc(BOARDS[k].name) + '</small><b>' + esc(t.length > 42 ? t.slice(0, 42) + '…' : t) + ' | 사람과세상</b><p>' + esc(desc || '(설명 없음)') + '</p></div>' +
        '<div class="seo-k">' + (src ? '<img src="' + esc(src) + '" alt="">' : '<img src="' + ROOT + 'assets/ci/og-image.png" alt="">') + '<b>' + esc(t) + '</b><p>' + esc(desc.slice(0, 80)) + '</p><small>www.pns.or.kr</small></div>' +
        (warn.length ? '<ul class="seo-w">' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '<p class="seo-ok">좋습니다. 검색·공유에 필요한 제목·설명·사진이 모두 있습니다.</p>');
    }
    function setThumb(file) {
      if (!file || !/^image\//.test(file.type)) { toast('사진 파일만 넣을 수 있습니다.'); return; }
      shrink(file, 800).then(function (r) { thumb = { path: blobs[r.url].path, view: r.url }; drawThumb(); toast('썸네일을 넣었습니다.'); });
    }
    $('#w-thumb-file').onchange = function () { setThumb(this.files[0]); this.value = ''; };
    var tz = $('#w-thumb-drop');
    ['dragenter', 'dragover'].forEach(function (t) { tz.addEventListener(t, function (e) { e.preventDefault(); tz.classList.add('on'); }); });
    ['dragleave', 'drop'].forEach(function (t) { tz.addEventListener(t, function (e) { e.preventDefault(); tz.classList.remove('on'); }); });
    tz.addEventListener('drop', function (e) { setThumb(e.dataTransfer.files[0]); });
    $('#w-thumb-clear').onclick = function () { thumb = null; drawThumb(); };
    function start(p) {
      fillCats(b, p.cat); $('#w-psum').value = p.body ? p.body.split(/<\/p>/).filter(function (x) { return x.indexOf('기사 원문 보기') < 0; }).map(function (x) { var d = document.createElement('div'); d.innerHTML = x; return d.textContent.trim(); }).filter(Boolean).join('\n') : ''; $('#w-title').value = (p.title || '').replace(/^\s*\([^)]*\)\s*/, p.cat === '언론보도' ? '' : '$&'); $('#w-date').value = p.date || TODAY; fillOutlets((/^\s*\(([^)]+)\)/.exec(p.title || '') || [])[1] ? (/^\s*\(([^)]+)\)/.exec(p.title || ''))[1].trim() : '');
      $('#w-pin').checked = !!p.pin; $('#w-link').value = p.link || '';
      window.__pnsOldRec = p.recruit && p.recruit.status ? p.recruit.status : p.recruit;
      var r = p.recruit && typeof p.recruit === 'object' && !p.recruit.status ? p.recruit : null;
      $('#w-rec').checked = !!(r || (p.recruit && p.recruit.status)); $('#w-rs').value = (r && (r.s || r.start)) || ''; $('#w-re').value = (r && (r.e || r.end)) || '';
      $('#w-apply').value = p.apply || ''; $('#w-result').value = '';
      if (p.id && API.mode === 'live') api('recruit-links').then(function (d) { var x = (d.links || {})[p.id]; if (x) $('#w-result').value = x.url || ''; window.__pnsRL = d.links || {}; }).catch(function () {}); else if (API.mode === 'live') api('recruit-links').then(function (d) { window.__pnsRL = d.links || {}; }).catch(function () {});
      recState(); linkRow();
      files = (p.files || []).slice(); drawFiles();
      makeEditor(p.body || '');
      thumb = p.thumb ? { path: p.thumb, view: /^\//.test(p.thumb) ? ROOT + p.thumb.slice(1) : MEDIA + String(p.thumb).replace(/^media\//, '') } : null;
      $('#w-wt').value = p.wt || 'staff'; $('#w-au').value = p.author || USER.name;
      getJSON(ROOT + 'data/people.json').then(function (L) { window.PEOPLE = L; $('#w-person').innerHTML = '<option value="">임직원 고르기</option>' + L.map(function (x) { return '<option value="' + x.k + '">' + esc(x.name + ' · ' + x.role) + '</option>'; }).join(''); $('#w-person').value = p.person || ''; $('#w-person').hidden = $('#w-wt').value !== 'staff'; }).catch(function () { $('#w-person').hidden = true; });
      $('#w-person').onchange = function () { var x = (window.PEOPLE || []).filter(function (y) { return y.k === this.value; }, this)[0]; if (!x) return; $('#w-au').value = x.name; $('#w-role').value = x.role; if (!$('#w-bio').value) $('#w-bio').value = x.meta; };
      $('#w-wt').onchange = function () { $('#w-person').hidden = this.value !== 'staff'; if (this.value !== 'staff') $('#w-person').value = ''; if (this.value === 'org') { $('#w-au').value = '사회적협동조합 사람과세상'; $('#w-role').value = ''; } else if ($('#w-au').value === '사회적협동조합 사람과세상') $('#w-au').value = this.value === 'staff' ? USER.name : ''; }; $('#w-role').value = p.role || ''; $('#w-bio').value = p.bio || ''; $('#w-sum').value = p.summary || '';
      thumbRow(); drawThumb(); seo();
      ['#w-title', '#w-sum', '#w-board', '#w-cat'].forEach(function (k) { if ($(k)) $(k).addEventListener('input', seo); });
      clearInterval(window._seoT); window._seoT = setInterval(function () { if ($('#w-seo')) seo(); else clearInterval(window._seoT); }, 3000);
      if (editor && editor.on) editor.on('change', function () { if (!thumb) drawThumb(); });
      else if ($('#adm-fallback')) $('#adm-fallback').oninput = function () { if (!thumb) drawThumb(); };
      if (!isNew) $('#w-sub').textContent = (p.old ? '옛 홈페이지에서 옮긴 글입니다. ' : '') + '마지막 저장: ' + (p.updated || p.date);
    }
    if (API.mode === 'live') api('fb-post').then(function (d) { if (!d.ready) { $('#w-fb').checked = false; $('#w-fb').disabled = true; $('#w-fb-hint').textContent = '아직 페이스북이 연결되지 않았습니다. 연결하면 이 칸을 쓸 수 있습니다.'; } else $('#w-fb-hint').textContent = '"' + d.page + '" 페이지에 올라갑니다. 제목·본문 앞부분·글 주소가 올라가고, 예약 게시 글은 올리지 않습니다.'; }).catch(function () {});
    if (isNew) start({}); else post(b, id).then(start).catch(function () { $('#w-sub').textContent = '글을 불러오지 못했습니다.'; });

    $('#w-preview').onclick = function () {
      var w = window.open('', '_blank'); if (!w) return;
      w.document.write('<meta charset="utf-8"><link rel="stylesheet" href="' + new URL('../assets/site.css', location.href) + '"><div class="wrap narrow" style="padding:30px 16px"><h1>' + esc($('#w-title').value) + '</h1><div class="pv-body">' + bodyHTML(true) + '</div></div>');
    };
    if ($('#w-del')) $('#w-del').onclick = function () {
      if (!confirm('이 글을 삭제할까요? 홈페이지에서 바로 사라집니다.')) return;
      board(b).then(function (d) {
        d.posts = d.posts.filter(function (x) { return x.id !== id; });
        API.queue('data/posts/' + b + '/' + id + '.json', 'delete', null, '글 삭제: ' + id);
        queueIndex(b, d).then(function () { API.commit('글 삭제'); }); location.hash = '#board/' + b;
      });
    };
    $('#w-form').onsubmit = function (e) {
      e.preventDefault();
      var nb = $('#w-board').value, title = $('#w-title').value.trim();
      if (pressNews() && outletName() && title && titleOutlet() !== outletName()) { title = '(' + outletName() + ')' + title.replace(/^\s*\([^)]*\)\s*/, ''); $('#w-title').value = title; }
      if (!title) { toast('제목을 넣어 주세요.'); return; }
      if (pressNews()) { if (!outletName()) { toast('언론사를 골라 주세요.'); return; } if (!$('#w-psum').value.trim()) { toast('요약글을 넣어 주세요.'); return; } if (!$('#w-link').value.trim()) { toast('원문 기사 링크를 넣어 주세요.'); return; } }
      if (nb === 'insight' && !thumb && !/src="media\//.test(bodyHTML(false))) { var fm = this; genThumb().then(function () { fm.onsubmit(e); }); return; }
      if (pressNews() && !thumb && outletName()) { var fp = this; genThumb().then(function () { fp.onsubmit(e); }); return; }
      var oldRec = window.__pnsOldRec;
      if ($('#w-rec').checked && !$('#w-re').value && !(typeof oldRec === 'string')) { toast('모집 마감일을 넣어 주세요.'); return; }
      var nid = id || 'n' + stamp();
      var fb = $('#w-fb') && $('#w-fb').checked && !$('#w-fb').disabled;
      var p = { id: nid, board: nb, cat: $('#w-cat').value, title: title, date: $('#w-date').value || TODAY, author: USER.name, updated: new Date().toISOString(), body: bodyHTML(false) };
      if ($('#w-pin').checked) p.pin = 1;
      if (thumb) p.thumb = thumb.path;
      if (nb === 'insight') { p.wt = $('#w-wt').value; if (p.wt === 'staff' && $('#w-person').value) p.person = $('#w-person').value; else delete p.person; p.author = $('#w-au').value.trim() || (p.wt === 'org' ? '사회적협동조합 사람과세상' : USER.name); ['role', 'bio'].forEach(function (k) { var v = $('#w-' + k).value.trim(); if (v) p[k] = v; }); var sm = $('#w-sum').value.trim(); if (!sm) { var tx0 = document.createElement('div'); tx0.innerHTML = p.body; sm = (tx0.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 140); } p.summary = sm; }
      if ($('#w-rec').checked) p.recruit = $('#w-re').value ? { s: $('#w-rs').value || undefined, e: $('#w-re').value } : oldRec;
      if ($('#w-rec').checked && $('#w-apply').value.trim()) p.apply = $('#w-apply').value.trim();
      var resU = $('#w-rec').checked ? $('#w-result').value.trim() : '', RL = window.__pnsRL;
      if (resU && !RL) toast('신청 결과 링크는 저장하지 못했습니다. 글을 다시 열어 저장해 주세요.');
      if (RL && (resU || RL[nid])) { if (resU) RL[nid] = { url: resU, t: title, e: $('#w-re').value || '' }; else delete RL[nid]; API.queue('private:recruit-links.json', 'json', RL, '모집 신청 결과 링크'); }
      if ($('#w-link').value && !$('#w-link-row').hidden) p.link = $('#w-link').value.trim();
      p.files = files.map(function (f) {
        if (!f.file) return { name: f.name, url: f.url, bytes: f.bytes };
        var path = 'files/' + nid + '/' + f.name; API.queue(path, 'blob', f.file, '첨부: ' + f.name);
        return { name: f.name, url: '', bytes: f.bytes, pendingUpload: path };
      });
      var imgs = (p.body.match(/src="media\/[^"]+"/g) || []).map(function (s) { return s.slice(5, -1); });
      var Ps = [board(nb)]; if (!isNew && nb !== b) Ps.push(board(b));
      Promise.all(Ps).then(function (ds) {
        var d = ds[0];
        if (!isNew && nb !== b) { ds[1].posts = ds[1].posts.filter(function (x) { return x.id !== nid; }); API.queue('data/posts/' + b + '/' + nid + '.json', 'delete', null, '옮기기 전 위치 삭제'); }
        var row = { id: nid, t: p.title, d: p.date, c: p.cat };
        if (p.files.length) row.f = p.files.length;
        if (p.recruit) row.r = typeof p.recruit === 'string' ? p.recruit : { s: p.recruit.s, e: p.recruit.e };
        if (p.pin) row.pin = 1;
        if (p.date > TODAY) row.at = p.date;
        var oldRow = d.posts.filter(function (x) { return x.id === nid; })[0] || {};
        var th = thumb ? thumb.path : (imgs[0] || (nb === 'press' ? oldRow.th : ''));
        if ((nb === 'blog' || nb === 'data' || nb === 'insight' || nb === 'press') && th) row.th = th.replace(/^media\//, '');
        if (nb === 'insight') { row.s = p.summary; row.w = (p.wt === 'guest' ? '객원 ' : '') + p.author; if (p.person) row.pk = p.person; if (p.role) row.wr = p.role.split(' · ')[0]; }
        d.posts = d.posts.filter(function (x) { return x.id !== nid; }); d.posts.push(row);
        d.posts.sort(function (a, c) { return (c.d + c.id).localeCompare(a.d + a.id); });
        if (!isNew) { var old = cache.__old && cache.__old[nid]; }
        API.queue('data/posts/' + nb + '/' + nid + '.json', 'json', p, (isNew ? '새 글: ' : '고침: ') + p.title);
        var q2 = (!isNew && nb !== b) ? queueIndex(b, ds[1]) : Promise.resolve();
        q2.then(function () { return queueIndex(nb, d); }).then(function () { return API.commit((isNew ? '새 글' : '글 수정') + ': ' + p.title); }).then(function (ok) {
          if (!ok || !fb) return;
          if (p.date > TODAY) return toast('예약 게시 글이라 페이스북에는 올리지 않았습니다.');
          var tx = document.createElement('div'); tx.innerHTML = p.body;
          api('fb-post', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ board: nb, id: nid, title: p.title, text: (tx.textContent || '').trim() }) }).then(function () { toast('페이스북에도 올렸습니다.'); }).catch(function (e) { toast('홈페이지에는 저장했지만 페이스북에 올리지 못했습니다: ' + e.message); });
        });
        location.hash = '#board/' + nb;
      });
    };
  }
  function queueIndex(b, d) {
    d.updated = TODAY;
    API.queue('data/' + b + '.json', 'json', d, BOARDS[b].name + ' 목록');
    /* 메인 최근 소식 */
    return Promise.all(Object.keys(BOARDS).map(board)).then(function (L) {
      var latest = {};
      Object.keys(BOARDS).forEach(function (k, i) {
        latest[k] = L[i].posts.filter(function (p) { return !p.at || p.at <= TODAY; }).slice(0, k === 'blog' ? 2 : 4);
      });
      API.queue('data/latest.json', 'json', latest, '메인 최근 소식');
    });
  }

  /* 편집기 */
  function makeEditor(html) {
    var box = $('#adm-editor'); blobs = {};
    var view = String(html).replace(/src="media\/([^"]+)"/g, function (_, m) { return 'src="' + MEDIA + m + '"'; });
    if (window.toastui && toastui.Editor) {
      editor = new toastui.Editor({
        el: box, height: '520px', initialEditType: 'wysiwyg', previewStyle: 'vertical', language: 'ko-KR', usageStatistics: false,
        toolbarItems: [['heading', 'bold', 'italic', 'strike'], ['hr', 'quote'], ['ul', 'ol'], ['table', 'image', 'link'], ['scrollSync']],
        hooks: { addImageBlobHook: function (blob, cb) { shrink(blob).then(function (r) { cb(r.url, ''); }).catch(function () { toast('사진을 처리하지 못했습니다.'); }); } }
      });
      editor.setHTML(view);
      imgSizer(box);
    } else {
      box.innerHTML = '<textarea class="adm-fallback" id="adm-fallback"></textarea><div class="hint">편집기를 불러오지 못해 HTML 입력칸으로 보여 줍니다.</div>';
      $('#adm-fallback').value = view;
    }
  }
  /* 본문 사진을 누르면 위에 크기 막대가 뜸. 크기는 사진 주소 끝 #w=숫자 로 저장 */
  var SIZES = [50, 75, 100, 125, 150];
  function imgSizer(box) {
    var bar = document.createElement('div'); bar.className = 'adm-imgsz'; bar.hidden = true;
    bar.innerHTML = '<span>사진 크기</span>' + SIZES.map(function (s) { return '<button type="button" data-s="' + s + '">' + s + '%</button>'; }).join('') + '<button type="button" data-s="0" title="처음 크기로">원래대로</button>';
    box.style.position = 'relative'; box.appendChild(bar);
    var cur = null;
    function wwView() { try { return editor.wwEditor && editor.wwEditor.view; } catch (e) { return null; } }
    function place() {
      if (!cur || !cur.isConnected) { bar.hidden = true; cur = null; return; }
      var b = box.getBoundingClientRect(), r = cur.getBoundingClientRect();
      bar.hidden = false;
      var top = r.top - b.top - bar.offsetHeight - 6; if (top < 4) top = r.top - b.top + 6;
      var left = Math.max(4, Math.min(r.left - b.left + r.width / 2 - bar.offsetWidth / 2, b.width - bar.offsetWidth - 4));
      bar.style.top = top + 'px'; bar.style.left = left + 'px';
      var m = (cur.getAttribute('src') || '').match(/#w=(\d+)$/), now = m ? +m[1] : 0;
      [].forEach.call(bar.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', +x.dataset.s === now ? 'true' : 'false'); });
    }
    box.addEventListener('click', function (e) {
      if (bar.contains(e.target)) return;
      var img = e.target.closest && e.target.closest('.ProseMirror img:not(.ProseMirror-separator)');
      if (img) { cur = img; place(); } else { cur = null; bar.hidden = true; }
    });
    bar.addEventListener('mousedown', function (e) { e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn || !cur) return;
      var v = wwView(); if (!v) { toast('편집기 화면(위지윅)에서만 크기를 바꿀 수 있습니다.'); return; }
      var pos; try { pos = v.posAtDOM(cur, 0); } catch (er) { return; }
      var node = v.state.doc.nodeAt(pos);
      if (!node || node.type.name !== 'image') { pos = pos - 1; node = v.state.doc.nodeAt(pos); }
      if (!node || node.type.name !== 'image') return;
      var s = +btn.dataset.s, url = String(node.attrs.imageUrl).replace(/#w=\d+$/, '') + (s ? '#w=' + s : '');
      v.dispatch(v.state.tr.setNodeMarkup(pos, null, Object.assign({}, node.attrs, { imageUrl: url })));
      var dom = v.nodeDOM(pos); cur = dom && dom.tagName === 'IMG' ? dom : (dom && dom.querySelector ? dom.querySelector('img') : null);
      setTimeout(place, 30);
    });
    window.addEventListener('scroll', function () { if (cur) place(); }, true);
  }
  var PRESS_BODY = null;
  function bodyHTML(forPreview) {
    if (PRESS_BODY) { var pb = PRESS_BODY(); if (pb !== null) return pb; }
    var h = editor ? editor.getHTML() : ($('#adm-fallback') ? $('#adm-fallback').value : '');
    h = h.split(MEDIA).join('media/');
    Object.keys(blobs).forEach(function (u) { h = h.split(u).join(forPreview ? u : blobs[u].path); });
    return h;
  }
  /* 인사이트 칼럼: 사진 없는 글의 썸네일을 제목·분류로 그림 (홈페이지 아치·점 모티프) */
  var INS_PAL = { '창업·성장 인사이트': ['#1f3b5c', '#ffffff', '#d99a12', '#8cc63f'], '현장 노트': ['#f6efe2', '#1f2427', '#e0a52a', '#8cc63f'], '교육 인사이트': ['#1f3b5c', '#ffffff', '#f5b324', '#8cc63f'], '정책 읽기': ['#1f6b45', '#ffffff', '#f0c75a', '#cfe8a0'], '연구·아티클': ['#2b3440', '#ffffff', '#7fa6d9', '#f0b43a'], '기업 이야기': ['#f3c75a', '#1f2427', '#ffffff', '#1f6b45'] };
  function insThumb(title, cat) {
    var FN = '"Pretendard Variable", Pretendard, sans-serif';
    return (document.fonts ? Promise.all([document.fonts.load('800 60px ' + FN, title), document.fonts.load('700 30px ' + FN, cat)]).catch(function () {}) : Promise.resolve()).then(function () {
      var W = 1200, H = 750, P = INS_PAL[cat] || INS_PAL['현장 노트'], c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'); g.fillStyle = P[0]; g.fillRect(0, 0, W, H);
      var k = 0.72, lw = 34 * k, cx = W - 250, base = H + 60;
      [[-170, 150], [0, 170], [170, 150]].forEach(function (a, i) {
        var x = cx + a[0] * k, r = a[1] * k, top = base - 560 * k + (i === 1 ? 0 : 70 * k);
        g.strokeStyle = P[2]; g.lineWidth = lw; g.beginPath(); g.moveTo(x - r + lw / 2, base); g.lineTo(x - r + lw / 2, top + r); g.arc(x, top + r, r - lw / 2, Math.PI, 0); g.lineTo(x + r - lw / 2, base); g.stroke();
        var hr = (i === 1 ? 62 : 54) * k; g.fillStyle = i === 1 ? P[3] : P[2]; g.beginPath(); g.arc(x, top - hr - 40 * k, hr, 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = P[1]; g.strokeStyle = P[1]; g.lineWidth = 3; g.textBaseline = 'middle';
      g.font = '700 30px ' + FN; var tw = g.measureText(cat).width;
      g.beginPath(); if (g.roundRect) g.roundRect(80, 80, tw + 44, 56, 28); else g.rect(80, 80, tw + 44, 56); g.stroke(); g.fillText(cat, 102, 108);
      var fs = 60, lines;
      function wrap() { g.font = '800 ' + fs + 'px ' + FN; var out = [], cur = ''; title.split(' ').forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (g.measureText(nx).width <= 620 || !cur) cur = nx; else { out.push(cur); cur = w; } }); if (cur) out.push(cur); return out; }
      lines = wrap(); if (lines.length > 4) { fs = 50; lines = wrap(); }
      g.textBaseline = 'top'; lines.slice(0, 5).forEach(function (ln, i) { g.fillText(ln, 80, 190 + i * fs * 1.32); });
      g.font = '600 26px ' + FN; g.textBaseline = 'alphabetic'; g.fillText('사람과세상 인사이트 칼럼', 80, H - 80);
      return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.9); });
    });
  }
  function pressThumb(name, date) {
    var FN = '"Pretendard Variable", Pretendard, sans-serif';
    var logo = new Image(); logo.src = ROOT + 'assets/ci/pns-horizontal-white.png';
    var ready = Promise.all([document.fonts ? document.fonts.load('800 80px ' + FN, name).catch(function () {}) : 0, new Promise(function (r) { logo.onload = logo.onerror = r; })]);
    return ready.then(function () {
      /* 목록 썸네일(4:3)로 양옆이 잘려도 보이도록 왼쪽 여백 80 */
      var S = 2, X = 80 * S, W = 640 * S, H = 400 * S, c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'); g.fillStyle = '#1f3a5c'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#27466d'; g.font = '800 ' + 260 * S + 'px ' + FN; g.textBaseline = 'top'; g.fillText('\u201C', W - 200 * S, 0);
      g.fillStyle = '#2f8f4e'; g.beginPath(); if (g.roundRect) g.roundRect(X, 44 * S, 124 * S, 46 * S, 23 * S); else g.rect(X, 44 * S, 124 * S, 46 * S); g.fill();
      g.fillStyle = '#fff'; g.font = '700 ' + 22 * S + 'px ' + FN; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('언론보도', X + 62 * S, 68 * S); g.textAlign = 'left';
      var fs = 80; g.font = '800 ' + fs * S + 'px ' + FN; while (fs > 28 && g.measureText(name).width > W - 2 * X) { fs -= 2; g.font = '800 ' + fs * S + 'px ' + FN; }
      var y = H / 2 - 14 * S; g.fillText(name, X, y);
      g.fillStyle = '#b9c7d8'; g.font = '500 ' + 28 * S + 'px ' + FN; g.textBaseline = 'top'; g.fillText(date, X, y + fs * S * 0.62 + 22 * S);
      g.strokeStyle = '#3a5679'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, H - 86 * S); g.lineTo(W - X, H - 86 * S); g.stroke();
      if (logo.naturalWidth) { var lh = 40 * S; g.drawImage(logo, X, H - 64 * S, logo.naturalWidth * lh / logo.naturalHeight, lh); }
      return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.9); });
    });
  }
  function shrink(file, maxW) {
    var max = maxW || 1600, n = Object.keys(blobs).length + 1, ym = TODAY.slice(0, 7).replace('-', '/');
    var mk = window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }) : Promise.reject();
    return mk.then(function (bmp) {
      var w = bmp.width, h = bmp.height; if (w > max) { h = Math.round(h * max / w); w = max; }
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
      return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.82); });
    }).then(function (b) {
      var path = 'media/new/' + ym + '/' + stamp() + '_' + n + '.jpg', url = URL.createObjectURL(b);
      blobs[url] = { path: path, blob: b };
      API.queue('home-media:' + path.replace(/^media\//, ''), 'blob', b, '사진 ' + Math.round(b.size / 1024) + 'KB');
      return { url: url };
    });
  }

  /* ---------- 옛 게시판 ---------- */
  function viewArchive() {
    var OB = { '1': '공지사항', '2': '자료실', '8': '뉴스레터', '9': '보도자료', '21': '사회연대경제 소식 (공고·모집)', '23': '사회연대경제 소식', '24': '창업 소식', '28': '블로그' };
    main('<h1>옛 게시판</h1><p class="lead">옛 홈페이지(pns.or.kr) 게시판 글을 원래 게시판별로 모아 봅니다. 글은 지금 홈페이지의 새 게시판으로 옮겨져 있고, 제목을 누르면 홈페이지 글이, [고치기]를 누르면 편집 화면이 열립니다. QnA·국유림영림단 게시판은 백업하지 않았습니다.</p><div class="adm-bar"><select class="adm-sel" id="ar-b"></select><input class="adm-in" id="ar-q" type="search" placeholder="제목 찾기"><span id="ar-n" class="adm-muted"></span></div><div id="ar-l"><p class="adm-empty">불러오는 중…</p></div>');
    var MAP = {}, IDX = {}, cur = '1', PER = 50, page = 1;
    getJSON(ROOT + 'data/old-map.json').then(function (m) {
      MAP = m; var bs = {}; Object.keys(m).forEach(function (k) { var o = k.split('-')[0]; (bs[o] = bs[o] || []).push(k); });
      $('#ar-b').innerHTML = Object.keys(bs).sort(function (a, b) { return a - b; }).map(function (o) { return '<option value="' + o + '">' + esc(OB[o] || ('옛 게시판 ' + o + '번')) + ' (' + bs[o].length + ')</option>'; }).join('');
      var need = {}; Object.keys(m).forEach(function (k) { need[m[k][0]] = 1; });
      return Promise.all(Object.keys(need).map(function (b) { return getJSON(ROOT + 'data/' + b + '.json').then(function (d) { (d.posts || []).forEach(function (x) { IDX[b + '/' + x.id] = x; }); }); }));
    }).then(function () { draw(); }).catch(function () { $('#ar-l').innerHTML = '<p class="adm-empty">옛 게시판 목록을 불러오지 못했습니다.</p>'; });
    function draw() {
      cur = $('#ar-b').value || cur; var q = $('#ar-q').value.trim();
      var L = Object.keys(MAP).filter(function (k) { return k.split('-')[0] === cur; }).map(function (k) { var t = MAP[k], x = IDX[t[0] + '/' + t[1]] || {}; return { b: t[0], id: t[1], t: x.t || t[1], d: x.d || '', c: x.c || '' }; })
        .filter(function (x) { return !q || x.t.indexOf(q) >= 0; }).sort(function (a, c) { return (c.d + c.id).localeCompare(a.d + a.id); });
      var pages = Math.max(1, Math.ceil(L.length / PER)); page = Math.min(page, pages);
      $('#ar-n').textContent = L.length.toLocaleString() + '개';
      $('#ar-l').innerHTML = L.length ? '<table class="adm-table"><tbody>' + L.slice((page - 1) * PER, page * PER).map(function (x) { return '<tr><td class="n">' + esc(x.d) + '</td><td class="n"><span class="adm-chip off">' + esc(BOARDS[x.b] ? BOARDS[x.b].name : x.b) + (x.c ? ' · ' + esc(x.c) : '') + '</span></td><td class="t"><a href="' + ROOT + 'board/view.html?b=' + x.b + '&id=' + encodeURIComponent(x.id) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a></td><td class="n"><a class="adm-btn sm" href="#write/' + x.b + '/' + encodeURIComponent(x.id) + '">고치기</a></td></tr>'; }).join('') + '</tbody></table>' +
        (pages > 1 ? '<div class="adm-bar" style="justify-content:center;margin-top:12px">' + Array.from({ length: pages }, function (_, i) { return '<button type="button" class="adm-btn sm' + (i + 1 === page ? ' pri' : '') + '" data-pg="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>' : '') : '<p class="adm-empty">글이 없습니다.</p>';
      $$('#ar-l [data-pg]').forEach(function (b) { b.onclick = function () { page = +b.getAttribute('data-pg'); draw(); window.scrollTo(0, 0); }; });
    }
    $('#ar-b').onchange = function () { page = 1; draw(); }; $('#ar-q').oninput = function () { page = 1; draw(); };
  }

  /* ---------- 배너 ---------- */
  function bannerState(b) { if (b.end && b.end < TODAY) return 'off'; if (b.start && b.start > TODAY) return 'wait'; return 'live'; }
  function viewBanners() {
    var L = (window.BANNERS || []).slice();
    function draw() {
      var groups = { live: '노출 중', wait: '예정', off: '종료' };
      main('<h1>배너</h1><p class="lead">메인 화면 위쪽 배너입니다. 모집공고 같은 특별 배너가 하나라도 걸리면 일반 배너는 숨겨집니다.</p>' +
        '<div class="adm-bar"><button class="adm-btn pri" type="button" id="b-new">배너 추가</button></div>' +
        Object.keys(groups).map(function (g) {
          var G = L.map(function (b, i) { return [b, i]; }).filter(function (x) { return bannerState(x[0]) === g; });
          return '<div class="adm-card"><h2>' + groups[g] + ' <small>(' + G.length + ')</small></h2>' + (G.length ? '<table class="adm-table"><tbody>' + G.map(function (x) { var b = x[0]; return '<tr><td class="n"><span class="adm-chip ' + (b.basic ? 'off' : 'live') + '">' + (b.basic ? '일반' : '특별') + '</span></td><td class="t"><b>' + esc(b.title) + '</b><br><small>' + esc(b.sub || '') + '</small></td><td class="n">' + esc((b.start || '항상') + ' ~ ' + (b.end || '')) + '</td><td class="n"><button class="adm-btn sm" type="button" data-e="' + x[1] + '">고치기</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="adm-empty">없음</p>') + '</div>';
        }).join('') + '<div id="b-form"></div>');
      $('#b-new').onclick = function () { form(null); };
      $$('[data-e]').forEach(function (bt) { bt.onclick = function () { form(+bt.getAttribute('data-e')); }; });
    }
    function form(i) {
      var b = i == null ? { tag: '모집 중', title: '', sub: '', link: '', theme: 'main', start: TODAY, end: '' } : L[i];
      $('#b-form').innerHTML = '<form class="adm-card adm-form" id="bf"><h2>' + (i == null ? '배너 추가' : '배너 고치기') + '</h2>' +
        row('머리말', '<input class="adm-in" name="tag" value="' + esc(b.tag) + '">') +
        row('제목', '<input class="adm-in" name="title" style="width:100%" required value="' + esc(b.title) + '">') +
        row('설명', '<input class="adm-in" name="sub" style="width:100%" value="' + esc(b.sub) + '"><div class="hint">기간과 신청 방법을 적으면 좋습니다.</div>') +
        row('링크', '<input class="adm-in" name="link" style="width:100%" value="' + esc(b.link) + '" placeholder="board/view.html?b=notice&id=… 또는 https://…">') +
        row('버튼 글자', '<input class="adm-in" name="btn" value="' + esc(b.btn || '') + '" placeholder="비우면 자세히 보기">') +
        row('배너 모양', '<div class="adm-inline"><label class="adm-inline"><input type="radio" name="kind" value="text"' + (b.img ? '' : ' checked') + '> 글자 배너</label><label class="adm-inline"><input type="radio" name="kind" value="img"' + (b.img ? ' checked' : '') + '> 이미지 배너(포스터)</label></div>') +
        '<div class="adm-row" id="bf-color"><label>색</label><div><input type="hidden" name="theme" value="' + esc(b.theme || 'main') + '"><div class="adm-sw" id="bf-sw"></div></div></div>' +
        '<div class="adm-row" id="bf-bg"><label>배경·무늬</label><div><div class="adm-bgs" id="bf-bgs"></div><div class="hint">\'색만\'을 고르면 사진 없이 색 배경입니다. 직접 올린 사진은 가로로 줄여 저장합니다.</div></div></div>' +
        '<div class="adm-row" id="bf-img" hidden><label>배너 이미지</label><div><label class="adm-drop sm" id="bf-img-drop"><input type="file" accept="image/*" hidden id="bf-img-file"><b>배너 이미지를 끌어다 놓으세요</b><span>가로 3 : 세로 1 비율(예: 1500×500)이 가장 잘 맞습니다. 글자는 크게.</span></label></div></div>' +
        '<div class="adm-row"><label>미리보기</label><div><div class="banner adm-bprev" id="bf-prev"></div></div></div>' +
        row('기간', '<div class="adm-inline"><input class="adm-in" type="date" name="start" value="' + esc(b.start) + '"> ~ <input class="adm-in" type="date" name="end" value="' + esc(b.end) + '"></div><div class="hint">마감일이 지나면 자동으로 내려갑니다. 비우면 계속 보입니다.</div>') +
        row('종류', '<label class="adm-inline"><input type="checkbox" name="basic"' + (b.basic ? ' checked' : '') + '> 일반 배너(특별 배너가 없을 때만 보임)</label>') +
        '<div class="adm-inline" style="justify-content:flex-end">' + (i == null ? '' : '<button class="adm-btn del" type="button" id="bf-del">삭제</button>') + '<button class="adm-btn pri" type="submit">저장</button></div></form>';
      $('#b-form').scrollIntoView({ behavior: 'smooth' });
      var PB = window.PNSBanner || { presets: [], slide: null }, f0 = $('#bf');
      var st = { bg: b.bg || '', img: b.img || '', bgView: '', imgView: '' };
      function toView(u) { return !u ? '' : /^(https?:)?\/\/|^blob:/.test(u) ? u : ROOT + u; }
      function drawBgs() {
        var cur = st.bg;
        var tiles = [{ id: 'none', name: '색만' }].concat(PB.presets).map(function (p) {
          var look = p.photo ? 'background-image:url(&quot;' + esc(ROOT + p.photo) + '&quot;)' : '';
          var inner = p.pattern ? '<span class="banner-slide t-' + esc(f0.theme.value) + '"><i class="bn-pat bn-pat-' + p.pattern + '"></i></span>' : p.id === 'none' ? '<span class="banner-slide t-' + esc(f0.theme.value) + '"></span>' : '<span style="' + look + '"></span>';
          return '<button type="button" class="adm-bgt' + (p.pattern ? ' pat' : '') + (p.id === 'none' ? ' none' : '') + '" data-bg="' + p.id + '"' + (cur === p.id ? ' aria-pressed="true"' : '') + '>' + inner + '<em>' + esc(p.name) + '</em></button>';
        });
        var custom = cur && cur !== 'none' && !PB.presets.some(function (p) { return p.id === cur; });
        tiles.push('<label class="adm-bgt up"' + (custom ? ' aria-pressed="true"' : '') + '><input type="file" accept="image/*" hidden id="bf-bg-file"><span' + (custom ? ' style="background-image:url(&quot;' + esc(st.bgView || toView(cur)) + '&quot;)"' : '') + '>' + (custom ? '' : '+') + '</span><em>사진 올리기</em></label>');
        $('#bf-bgs').innerHTML = tiles.join('');
        $$('#bf-bgs [data-bg]').forEach(function (t) { t.onclick = function () { st.bg = t.getAttribute('data-bg'); st.bgView = ''; drawBgs(); prev(); }; });
        $('#bf-bg-file').onchange = function () { var fl = this.files[0]; if (!fl) return; shrink(fl, 1600).then(function (r) { st.bg = MEDIA + blobs[r.url].path.replace(/^media\//, ''); st.bgView = r.url; drawBgs(); prev(); }); };
      }
      function drawSw() {
        $('#bf-sw').innerHTML = (PB.themes || []).map(function (t) { return '<button type="button" class="adm-swb t-' + t.id + '" data-th="' + t.id + '"' + (f0.theme.value === t.id ? ' aria-pressed="true"' : '') + ' title="' + t.name + '"><i></i><em>' + t.name + '</em></button>'; }).join('');
        $$('#bf-sw [data-th]').forEach(function (x) { x.onclick = function () { f0.theme.value = x.getAttribute('data-th'); drawSw(); drawBgs(); prev(); }; });
      }
      function kind() { return f0.querySelector('[name=kind]:checked').value; }
      function prev() {
        var isImg = kind() === 'img';
        $('#bf-bg').hidden = isImg; $('#bf-color').hidden = isImg; $('#bf-img').hidden = !isImg;
        var bb = { tag: f0.tag.value, title: f0.title.value || '제목', sub: f0.sub.value, theme: f0.theme.value, bg: st.bgView || st.bg || 'none', img: isImg ? (st.imgView || st.img) : '' };
        var box = $('#bf-prev'); box.innerHTML = '';
        if (isImg && !bb.img) { box.innerHTML = '<p class="adm-empty">배너 이미지를 넣으면 여기에 보입니다.</p>'; return; }
        if (PB.slide) { var el = PB.slide(bb, 0, ROOT); el.removeAttribute('href'); box.appendChild(el); }
      }
      function setImg(fl) { if (!fl || !/^image\//.test(fl.type)) { toast('사진 파일만 넣을 수 있습니다.'); return; } shrink(fl, 1800).then(function (r) { st.img = MEDIA + blobs[r.url].path.replace(/^media\//, ''); st.imgView = r.url; prev(); }); }
      $('#bf-img-file').onchange = function () { setImg(this.files[0]); this.value = ''; };
      var iz = $('#bf-img-drop');
      ['dragenter', 'dragover'].forEach(function (t) { iz.addEventListener(t, function (e) { e.preventDefault(); iz.classList.add('on'); }); });
      ['dragleave', 'drop'].forEach(function (t) { iz.addEventListener(t, function (e) { e.preventDefault(); iz.classList.remove('on'); }); });
      iz.addEventListener('drop', function (e) { setImg(e.dataTransfer.files[0]); });
      f0.addEventListener('input', prev); f0.addEventListener('change', prev);
      if (!b.bg && i != null) st.bg = ''; if (i == null) st.bg = 'seminar';
      drawSw(); drawBgs(); prev();
      if ($('#bf-del')) $('#bf-del').onclick = function () { if (confirm('이 배너를 삭제할까요?')) { L.splice(i, 1); saveB(); } };
      $('#bf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        var nb = { tag: f.tag.value.trim(), title: f.title.value.trim(), sub: f.sub.value.trim(), link: f.link.value.trim(), btn: (f.btn && f.btn.value.trim()) || '', theme: f.theme.value, start: f.start.value, end: f.end.value };
        if (kind() === 'img') { if (!st.img) { toast('배너 이미지를 넣어 주세요.'); return; } nb.img = st.img; } else if (st.bg) nb.bg = st.bg;
        if (f.basic.checked) nb.basic = true;
        if (i == null) L.unshift(nb); else L[i] = nb; saveB();
      };
    }
    function saveB() { window.BANNERS = L; API.queue('data/banners.json', 'json', L, '배너 목록'); API.commit('배너 수정'); draw(); }
    draw();
  }
  function row(l, h) { return '<div class="adm-row"><label>' + l + '</label><div>' + h + '</div></div>'; }

  /* ---------- 파트너 로고(사업제휴 페이지) ---------- */
  function viewPartners() {
    var L = [], views = {};
    function lsrc(p) { return views[p.logo] || (/^(https?:)?\/\//.test(p.logo) ? p.logo : /^assets\//.test(p.logo) ? ROOT + p.logo : MEDIA + String(p.logo).replace(/^media\//, '')); }
    main('<h1>파트너 로고</h1><p class="lead">사업제휴 페이지의 \'함께한 파트너\'에 보이는 기관·기업입니다. 로고가 없으면 이름이 글자로 보입니다.</p>' +
      '<div class="adm-bar"><button class="adm-btn pri" type="button" id="pt-new">파트너 추가</button><span class="sp"></span><a class="adm-btn" href="../partner/#partners-sec" target="_blank" rel="noopener">페이지에서 보기 ↗</a></div>' +
      '<div id="pt-form"></div><div id="pt-list"><p class="adm-empty">불러오는 중…</p></div>');
    getJSON(ROOT + 'data/partners.json').catch(function () { return []; }).then(function (d) { L = d || []; draw(); });
    function draw() {
      $('#pt-list').innerHTML = '<div class="adm-card"><h2>파트너 <small>(' + L.length + ')</small></h2><p class="hint">페이지에는 분류별로 나뉘어, 그 안에서 이 순서대로 보입니다.</p>' + (L.length ? '<div class="adm-scroll"><table class="adm-table"><tbody>' + L.map(function (p, i) {
        return '<tr' + (p.hide ? ' style="opacity:.5"' : '') + '><td class="n"><span class="adm-ptlogo">' + (p.logo ? '<img src="' + esc(lsrc(p)) + '" alt="">' : '<em>로고 없음</em>') + '</span></td><td class="t"><b>' + esc(p.n) + '</b> <small class="muted">' + ({ gov: '정부·지자체', pub: '공공기관', edu: '학계', civ: '사회적경제·시민사회', biz: '기업' }[p.g] || '기타') + '</small>' + (p.url ? '<br><small>' + esc(p.url) + '</small>' : '') + '</td><td class="n"><button class="adm-btn sm" type="button" data-up="' + i + '"' + (i ? '' : ' disabled') + ' title="위로">↑</button> <button class="adm-btn sm" type="button" data-dn="' + i + '"' + (i < L.length - 1 ? '' : ' disabled') + ' title="아래로">↓</button> <button class="adm-btn sm" type="button" data-e="' + i + '">고치기</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="adm-empty">없음</p>') + '</div>';
    }
    function same(i, dir) { var j = i + dir; return j >= 0 && j < L.length ? j : -1; }
    $('#pt-list').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e != null) return form(+b.dataset.e);
      var i = +(b.dataset.up != null ? b.dataset.up : b.dataset.dn), j = same(i, b.dataset.up != null ? -1 : 1);
      if (j < 0) return; var t = L[i]; L[i] = L[j]; L[j] = t; save('파트너 순서');
    };
    $('#pt-new').onclick = function () { form(null); };
    function form(i) {
      var p = i == null ? { n: '', logo: '', url: '' } : Object.assign({}, L[i]);
      $('#pt-form').innerHTML = '<form class="adm-card adm-form" id="ptf"><h2>' + (i == null ? '파트너 추가' : '파트너 고치기') + '</h2>' +
        row('이름', '<input class="adm-in" name="n" style="width:100%" required value="' + esc(p.n) + '">') +
        row('로고', '<div class="adm-inline"><span class="adm-ptlogo lg" id="ptf-prev"></span><label class="adm-drop sm" id="ptf-drop" style="flex:1"><input type="file" accept="image/*" hidden id="ptf-file"><b>로고 파일을 끌어다 놓으세요</b><span>배경이 투명한 PNG가 가장 좋습니다. 가로 400px로 줄여 저장합니다.</span></label></div><div class="adm-inline" style="margin-top:6px"><button class="adm-btn sm" type="button" id="ptf-rm">로고 빼기</button></div>') +
        row('분류', '<select class="adm-in" name="g">' + [['gov', '정부·지자체'], ['pub', '공공기관'], ['edu', '학계'], ['civ', '사회적경제·시민사회'], ['biz', '기업'], ['', '기타']].map(function (o) { return '<option value="' + o[0] + '"' + ((p.g || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') +
        row('링크', '<input class="adm-in" name="url" style="width:100%" value="' + esc(p.url) + '" placeholder="https://… (비우면 눌러도 이동 안 함)">') +
        row('보이기', '<label class="adm-inline"><input type="checkbox" name="hide"' + (p.hide ? ' checked' : '') + '> 잠시 숨기기</label>') +
        '<div class="adm-inline" style="justify-content:flex-end">' + (i == null ? '' : '<button class="adm-btn del" type="button" id="ptf-del">삭제</button>') + '<button class="adm-btn" type="button" id="ptf-x">닫기</button><button class="adm-btn pri" type="submit">저장</button></div></form>';
      $('#pt-form').scrollIntoView({ behavior: 'smooth' });
      function prev() { $('#ptf-prev').innerHTML = p.logo ? '<img src="' + esc(lsrc(p)) + '" alt="">' : '<em>로고 없음</em>'; }
      function setLogo(fl) {
        if (!fl || !/^image\//.test(fl.type)) { toast('사진 파일만 넣을 수 있습니다.'); return; }
        logoPng(fl).then(function (b) {
          var path = 'partners/' + stamp() + '.png', u = URL.createObjectURL(b);
          API.queue('home-media:' + path, 'blob', b, '파트너 로고 ' + Math.round(b.size / 1024) + 'KB');
          p.logo = path; views[path] = u; prev();
        }).catch(function () { toast('로고를 처리하지 못했습니다.'); });
      }
      $('#ptf-file').onchange = function () { setLogo(this.files[0]); this.value = ''; };
      var dz = $('#ptf-drop');
      ['dragenter', 'dragover'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add('on'); }); });
      ['dragleave', 'drop'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove('on'); }); });
      dz.addEventListener('drop', function (e) { setLogo(e.dataTransfer.files[0]); });
      $('#ptf-rm').onclick = function () { p.logo = ''; prev(); };
      $('#ptf-x').onclick = function () { $('#pt-form').innerHTML = ''; };
      if ($('#ptf-del')) $('#ptf-del').onclick = function () { if (confirm('이 파트너를 삭제할까요?')) { L.splice(i, 1); $('#pt-form').innerHTML = ''; save('파트너 삭제'); } };
      $('#ptf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        var np = { n: f.n.value.trim(), logo: p.logo || '', url: f.url.value.trim(), g: f.g.value };
        if (f.hide.checked) np.hide = true;
        if (i == null) L.push(np); else L[i] = np;
        $('#pt-form').innerHTML = ''; save('파트너 ' + (i == null ? '추가' : '수정') + ': ' + np.n);
      };
      prev();
    }
    function save(msg) { API.queue('data/partners.json', 'json', L, '파트너 목록'); API.commit(msg); draw(); }
  }

  /* ---------- 임팩트 출처 ---------- */
  /* ---------- 임팩트 근거 자료 목록 ---------- */
  function viewImpactDocs() {
    main('<h1>임팩트 근거 자료 목록</h1><p class="lead">임팩트 페이지 숫자에 지금 반영된 보고서·자료입니다. 자료별로 어느 연도·사업·항목에 쓰였는지 볼 수 있습니다. 고치거나 새 보고서를 넣을 때는 <a href="#impact">임팩트 출처</a>에서 하세요.</p>' +
      '<div class="adm-bar"><input class="adm-in" id="idc-q" type="search" placeholder="자료·사업·기관 찾기" style="min-width:240px"><select class="adm-sel" id="idc-k"><option value="">모든 종류</option><option>결과보고서</option><option>실적·증명</option><option>제안서·계획서</option><option>연혁·요약</option><option>그 밖의 자료</option></select><select class="adm-sel" id="idc-y"><option value="">모든 연도</option></select><span class="sp"></span><button class="adm-btn" type="button" id="idc-csv">엑셀(CSV)로 받기</button><a class="adm-btn" href="../impact/#numbers" target="_blank" rel="noopener">임팩트 페이지 ↗</a></div><div id="idc-l"><p class="adm-empty">불러오는 중…</p></div>');
    function kind(doc) { return /제안서|계획서|신청서/.test(doc) && !/결과\s*보고/.test(doc) ? '제안서·계획서' : /보고서|보고\b/.test(doc) ? '결과보고서' : /실적|증명|확인서|통계|명단/.test(doc) ? '실적·증명' : /연혁|요약|정리|홈페이지/.test(doc) ? '연혁·요약' : '그 밖의 자료'; }
    var G = [], ML = {};
    getJSON(ROOT + 'data/impact.json').then(function (d) {
      (d.metrics || []).forEach(function (m) { ML[m.k] = m; });
      var by = {};
      (d.reports || []).forEach(function (r) {
        var g = by[r.doc] || (by[r.doc] = { doc: r.doc, kind: kind(r.doc || ''), years: {}, biz: {}, org: {}, metrics: {}, need: false, n: 0 });
        g.n++; g.years[r.y] = 1; g.biz[r.biz] = 1; if (r.org) g.org[r.org] = 1; if (r.need) g.need = true;
        Object.keys(r.v || {}).forEach(function (k) { g.metrics[k] = (g.metrics[k] || 0) + (+r.v[k] || 0); });
      });
      G = Object.keys(by).map(function (k) { var g = by[k]; g.ys = Object.keys(g.years).sort(); return g; }).sort(function (a, b) { return (b.ys[b.ys.length - 1] || '').localeCompare(a.ys[a.ys.length - 1] || '') || a.doc.localeCompare(b.doc); });
      var Y = {}; G.forEach(function (g) { g.ys.forEach(function (y) { Y[y] = 1; }); });
      $('#idc-y').innerHTML += Object.keys(Y).sort().reverse().map(function (y) { return '<option>' + y + '</option>'; }).join('');
      draw();
    }).catch(function () { $('#idc-l').innerHTML = '<p class="adm-empty">data/impact.json을 불러오지 못했습니다.</p>'; });
    function pick() { var q = $('#idc-q').value.trim(), k = $('#idc-k').value, y = $('#idc-y').value; return G.filter(function (g) { return (!k || g.kind === k) && (!y || g.years[y]) && (!q || (g.doc + Object.keys(g.biz).join() + Object.keys(g.org).join()).indexOf(q) >= 0); }); }
    function fv(k, v) { var m = ML[k] || { label: k, unit: '' }; return esc(m.label) + ' ' + Number(v).toLocaleString('ko-KR', { maximumFractionDigits: m.dec || 0 }) + esc(m.unit || ''); }
    function draw() {
      var R = pick(), cnt = {}; G.forEach(function (g) { cnt[g.kind] = (cnt[g.kind] || 0) + 1; });
      $('#idc-l').innerHTML = '<div class="idc-sum">' + ['결과보고서', '실적·증명', '제안서·계획서', '연혁·요약', '그 밖의 자료'].filter(function (k) { return cnt[k]; }).map(function (k) { return '<div><b>' + cnt[k] + '</b><span>' + k + '</span></div>'; }).join('') + '<div><b>' + G.filter(function (g) { return g.need; }).length + '</b><span>원본 보고서 필요</span></div></div>' +
        '<p class="adm-empty" style="margin:6px 0 10px">자료 ' + R.length + '종 (전체 ' + G.length + '종)</p>' +
        (R.length ? '<div class="adm-scroll"><table class="adm-table idc"><thead><tr><th>자료</th><th>종류</th><th>연도</th><th>사업 · 기관</th><th>반영 항목</th></tr></thead><tbody>' + R.map(function (g) {
          return '<tr><td class="t"><b>' + esc(g.doc) + '</b>' + (g.need ? ' <span class="adm-chip" style="border-color:#d33;color:#b32">원본 보고서 필요</span>' : '') + '</td><td><span class="adm-chip">' + g.kind + '</span></td><td class="n">' + (g.ys.length > 2 ? esc(g.ys[0] + '~' + g.ys[g.ys.length - 1]) : esc(g.ys.join(', '))) + '</td><td><small>' + Object.keys(g.biz).map(esc).join('<br>') + (Object.keys(g.org).length ? '<br><span style="color:var(--ink-3)">' + Object.keys(g.org).map(esc).join(', ') + '</span>' : '') + '</small></td><td>' + Object.keys(g.metrics).map(function (k) { return '<span class="adm-chip" style="margin:2px">' + fv(k, g.metrics[k]) + '</span>'; }).join(' ') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="adm-empty">조건에 맞는 자료가 없습니다.</p>');
    }
    $('#idc-q').oninput = draw; $('#idc-k').onchange = draw; $('#idc-y').onchange = draw;
    $('#idc-csv').onclick = function () {
      var rows = [['자료', '종류', '연도', '사업', '기관', '반영 항목', '원본 보고서 필요']].concat(pick().map(function (g) { return [g.doc, g.kind, g.ys.join(' '), Object.keys(g.biz).join(' / '), Object.keys(g.org).join(' / '), Object.keys(g.metrics).map(function (k) { return ((ML[k] || {}).label || k) + ' ' + g.metrics[k]; }).join(' / '), g.need ? '예' : '']; }));
      var csv = '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '임팩트_근거자료_목록.csv'; a.click();
    };
  }

  /* data/impact.json의 reports: 어떤 사업·보고서 값이 어느 연도·항목에 들어갔는지. 저장하면 연도별 숫자(years)를 reports 합계로 다시 계산합니다. */
  var STG = { '01': '조직 발굴', '02': '인큐베이팅(창업지원)', '03': '제도 진입', '04': '액셀러레이팅', '05': '운영 지원', '06': '네트워크·자원', '07': '지역문제 발굴', '08': '정책 제안' };
  function viewImpact() {
    var D = null, M = [], ML = {};
    main('<h1>임팩트 출처</h1><p class="lead">임팩트 페이지 숫자에 어떤 사업의 어떤 보고서가 들어갔는지 정리한 목록입니다. 새 보고서를 넣기 전에 같은 사업·같은 연도가 이미 있는지 확인하세요.</p>' +
      '<div class="adm-bar"><button class="adm-btn pri" type="button" id="im-new">보고서 추가</button><span class="sp"></span><a class="adm-btn" href="../impact/#numbers" target="_blank" rel="noopener">페이지에서 보기 ↗</a></div>' +
      '<div id="im-form"></div><div id="im-inbox"></div><div id="im-warn"></div><div id="im-list"><p class="adm-empty">불러오는 중…</p></div>');
    getJSON(ROOT + 'data/impact.json').then(function (d) { D = d; D.reports = D.reports || []; D.inbox = D.inbox || []; D.reports.forEach(function (r, i) { if (!r.id) r.id = 'r' + String(i + 1).padStart(3, '0'); }); M = D.metrics || []; M.forEach(function (m) { ML[m.k] = m; }); draw(); }).catch(function () { $('#im-list').innerHTML = '<p class="adm-empty">data/impact.json을 불러오지 못했습니다.</p>'; });
    function fv(k, v) { var m = ML[k] || { label: k, unit: '' }; return esc(m.label) + ' ' + Number(v).toLocaleString('ko-KR', { maximumFractionDigits: m.dec || 0 }) + esc(m.unit); }
    function checks() {
      var W = [], seen = {}, cnt = {};
      D.reports.forEach(function (r) {
        var key = r.y + '|' + r.biz + '|' + r.doc; if (seen[key]) W.push('<b>' + esc(r.y) + '</b> 같은 사업·보고서가 두 번 들어가 있습니다: ' + esc(r.biz) + ' / ' + esc(r.doc)); seen[key] = 1;
        Object.keys(r.v || {}).forEach(function (k) { var c = r.y + '|' + k; (cnt[c] = cnt[c] || []).push(r.biz); });
      });
      var multi = {};
      Object.keys(cnt).forEach(function (c) { if (cnt[c].length > 1) multi[c] = cnt[c]; });
      return { warn: W, multi: multi };
    }
    function inbox() {
      var W = D.inbox.filter(function (b) { return b.status !== 'done'; }), Dn = D.inbox.filter(function (b) { return b.status === 'done'; });
      $('#im-inbox').innerHTML = '<div class="adm-card"><h2>임팩트 미적용 보고서 <small>(' + W.length + ')</small></h2>' +
        '<p class="hint">새 사업 결과보고서를 올려 두세요. 파일은 나스 첨부파일 저장공간의 <b>임팩트보고서/올린 날짜</b> 폴더에 따로 저장됩니다(나스가 꺼져 있으면 비공개 저장소에 대신 저장). 모아 두었다가 Claude에게 <b>"임팩트에 적용해줘"</b>라고 요청하면 한꺼번에 읽어서 숫자와 출처를 넣고, 여기서 \'반영 완료\'로 바뀝니다.</p>' +
        '<label class="adm-drop" id="ib-drop" style="margin:10px 0 14px"><input type="file" id="ib-file" multiple hidden><b>결과보고서를 끌어다 놓으면 바로 올라갑니다</b><span>PDF·한글·엑셀·PPT 모두 됩니다 · 여러 개 한꺼번에 · 연도·사업명은 적지 않아도 됩니다(Claude가 보고서를 읽고 채웁니다)</span></label><div id="ib-q"></div><p class="hint" id="ib-ref" hidden></p><input type="hidden" id="ib-refv" value="">' +
        (W.length ? '<div class="adm-scroll"><table class="adm-table"><tbody>' + W.map(function (b) {
          return '<tr><td class="n"><span class="adm-chip wait">미적용</span></td><td class="n">' + esc(b.y || '') + '</td><td class="t"><b>' + esc(b.biz || (b.files || []).map(function (f) { return f.name; }).join(', ')) + '</b>' + (b.ref ? ' <span class="adm-chip">기존 사업에 연결</span>' : '') + (b.note ? '<br><small>' + esc(b.note) + '</small>' : '') + '<br><small>' + (b.files || []).map(function (f) { return f.url ? '<a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.name) + '</a>' : esc(f.name) + (f.private ? ' (비공개 보관)' : ' (올리는 중)'); }).join(' · ') + '</small></td><td class="n"><small>' + esc(b.at || '') + (b.by ? '<br>' + esc(b.by) : '') + '</small></td><td class="n"><button class="adm-btn sm del" type="button" data-ib="' + esc(b.id) + '">빼기</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="adm-empty">대기 중인 보고서가 없습니다.</p>') +
        (Dn.length ? '<details style="margin-top:10px"><summary>반영 완료 ' + Dn.length + '건</summary><ul>' + Dn.map(function (b) { return '<li><span class="adm-chip live">반영 완료</span> ' + esc(b.y) + ' ' + esc(b.biz) + (b.done ? ' <small>(' + esc(b.done) + ')</small>' : '') + (b.result ? ' <small>— ' + esc(b.result) + '</small>' : '') + '</li>'; }).join('') + '</ul></details>' : '') + '</div>';
      function upload(fl) {
        window.PNSImpactUpload = upload;
        fl = [].slice.call(fl || []); if (!fl.length) return;
        if (UPQ && !UPQ.done) { toast('아직 올리는 중입니다. 다 올라간 뒤에 다시 놓아 주세요. 방금 놓은 파일은 올리지 않았습니다.'); return; }
        var have = {}; D.inbox.forEach(function (b) { (b.files || []).forEach(function (f) { have[f.name + '|' + f.size] = 1; }); });
        var dup = fl.filter(function (f) { return have[f.name + '|' + f.size]; }); fl = fl.filter(function (f) { return !have[f.name + '|' + f.size]; });
        if (dup.length) toast('이미 올린 파일 ' + dup.length + '개는 빼고 올립니다.');
        if (!fl.length) return;
        var d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), id = 'impact-' + stamp(), dir = 'new/임팩트보고서/' + d + '_' + id.slice(-6) + '/';
        var item = { id: id, y: '', biz: '', at: new Date().toLocaleString('ko-KR'), by: USER.name || USER.email || '', status: 'wait', files: [] };
        var ref = $('#ib-refv').value; if (ref) { item.ref = ref; var r0 = D.reports.filter(function (r) { return r.id === ref; })[0]; if (r0) { item.y = r0.y; item.biz = r0.biz; } }
        UPQ = fl.map(function (f) { return { f: f, st: 'wait', pc: 0 }; }); drawQ();
        window.onbeforeunload = function () { return '파일을 올리는 중입니다.'; };
        var signErr = '', paths = fl.map(function (f) { return dir + safeName(f.name); });
        nasSign('put', paths).catch(function (e) { signErr = e.message; return null; }).then(function (sg) {
          return UPQ.reduce(function (pr, q, i) {
            return pr.then(function () {
              q.st = 'up'; drawQ();
              var go = sg ? nasPut(q.f, sg.items[i], sg.endpoint, function (pc) { q.pc = pc; drawQ(); }).then(function () { return { name: q.f.name, size: q.f.size, url: nasUrl(sg.base, paths[i]) }; }) : Promise.reject(new Error('나스 연결 안 됨' + (signErr ? '(' + signErr + ')' : '')));
              return go.catch(function (e) {
                if (q.f.size > 20 * 1024 * 1024) throw new Error((e && e.message || '나스 오류') + ' — 나스가 켜져 있는지 확인 후 재시도'); /* 큰 파일은 비공개 저장소로 대신 올리지 않음 */
                var pp = 'impact-reports/' + d + '_' + id.slice(-6) + '/' + repoName(q.f.name);
                return b64(q.f).then(function (c) { return api('commit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: '임팩트 보고서(비공개 보관) ' + q.f.name, files: [{ target: 'private', path: pp, base64: c }] }) }); }).then(function () { return { name: q.f.name, size: q.f.size, private: pp }; });
              }).then(function (rec) { q.st = 'ok'; q.pc = 1; item.files.push(rec); drawQ(); }, function (e) { q.st = 'fail'; q.err = e.message; drawQ(); });
            });
          }, Promise.resolve());
        }).then(function () {
          var ok = UPQ.filter(function (q) { return q.st === 'ok'; }).length, bad = UPQ.length - ok;
          window.onbeforeunload = null;
          if (!ok) { toast('파일을 올리지 못했습니다. 나스가 켜져 있는지 확인해 주세요.'); UPQ = null; drawQ(); return; }
          D.inbox.push(item);
          API.queue('data/impact.json', 'json', D, '임팩트 보고서 대기 목록');
          return API.commit('임팩트 보고서 올림 ' + ok + '개').then(function (saved) {
            toast(saved ? '올리기 완료: ' + ok + '개' + (bad ? ' (실패 ' + bad + '개)' : '') + '. 아래 ‘미적용 보고서’에서 확인하고 Claude에게 “임팩트에 적용해줘”라고 하세요.' : '파일은 올렸지만 목록 저장에 실패했습니다. 저장 대기에서 [지금 저장]을 눌러 주세요.');
            UPQ.done = true; $('#ib-refv').value = ''; inbox();
          });
        });
      }
      $('#ib-file').onchange = function () { upload(this.files); this.value = ''; };
      window.PNSImpactUpload = upload; drawQ();
      var dz = $('#ib-drop');
      ['dragenter', 'dragover'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add('on'); }); });
      ['dragleave', 'drop'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove('on'); }); });
      dz.addEventListener('drop', function (e) { upload(e.dataTransfer.files); });
      $('#im-inbox').onclick = function (e) {
        var b = e.target.closest('[data-ib]'); if (!b) return;
        if (!confirm('대기 목록에서 뺄까요? (나스에 올라간 파일은 남습니다)')) return;
        D.inbox = D.inbox.filter(function (x) { return x.id !== b.dataset.ib; });
        API.queue('data/impact.json', 'json', D, '임팩트 보고서 대기 목록'); API.commit('임팩트 보고서 대기 빼기'); inbox();
      };
    }
    function draw() {
      inbox();
      var C = checks(), years = {}, waitRef = {};
      D.inbox.forEach(function (b) { if (b.ref && b.status !== 'done') waitRef[b.ref] = 1; });
      var NEED = D.reports.map(function (r, i) { return [r, i]; }).filter(function (x) { return x[0].need; });
      D.reports.forEach(function (r, i) { (years[r.y] = years[r.y] || []).push([r, i]); });
      var ys = Object.keys(years).sort().reverse();
      var mk = Object.keys(C.multi);
      $('#im-warn').innerHTML = (C.warn.length ? '<div class="adm-card" style="border-color:#d33"><h2>⚠ 중복 의심</h2>' + C.warn.map(function (w) { return '<p>' + w + '</p>'; }).join('') + '</div>' : '') +
        (mk.length ? '<div class="adm-card"><h2>여러 보고서가 합산된 항목 <small>(' + mk.length + ')</small></h2><p class="hint">같은 연도·같은 항목에 보고서가 2개 이상이면 더해서 보여 줍니다. 같은 활동을 두 번 센 것은 아닌지 확인하세요.</p><details><summary>목록 보기</summary>' +
          mk.sort().reverse().map(function (c) { var a = c.split('|'); return '<p><span class="adm-chip wait">' + esc(a[0]) + '</span> ' + esc((ML[a[1]] || {}).label || a[1]) + ' ← ' + C.multi[c].map(esc).join(' + ') + '</p>'; }).join('') + '</details></div>' : '');
      $('#im-list').innerHTML = (NEED.length ? '<div class="adm-card" style="border-color:#e0a0a0"><h2>보고서가 필요한 사업 <small>(' + NEED.length + ')</small></h2><p class="hint">연혁·제안서·실적증명서·요약표로만 들어간 사업입니다. 원본 결과보고서를 올리거나(→ Claude가 읽고 반영), 보고서가 없으면 \'KPI 입력\'으로 숫자와 8단계 과업을 직접 넣어 주세요.</p><details' + (NEED.length <= 15 ? ' open' : '') + '><summary>목록 보기</summary><div class="adm-scroll"><table class="adm-table"><tbody>' +
        NEED.slice().sort(function (a, b) { return b[0].y - a[0].y; }).map(function (x) { var r = x[0]; return '<tr><td class="n"><b>' + esc(r.y) + '</b></td><td class="t"><b>' + esc(r.biz) + '</b>' + (r.org ? ' <small>· ' + esc(r.org) + '</small>' : '') + '<br><small>지금 근거: ' + esc(r.doc) + '</small></td><td class="n">' + (waitRef[r.id] ? '<span class="adm-chip wait">보고서 대기 중</span>' : '<button class="adm-btn sm pri" type="button" data-up="' + x[1] + '">보고서 올리기</button>') + ' <button class="adm-btn sm" type="button" data-e="' + x[1] + '">KPI 입력</button></td></tr>'; }).join('') + '</tbody></table></div></details></div>' : '') +
        '<div class="adm-card"><h2>반영된 보고서 <small>(' + D.reports.length + '건 · ' + ys.length + '개 연도)</small></h2>' + (ys.length ? '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>연도</th><th>사업 · 보고서</th><th>반영 항목</th><th></th></tr></thead><tbody>' +
        ys.map(function (y) { return years[y].map(function (x, j) {
          var r = x[0];
          return '<tr>' + (j ? '' : '<td class="n" rowspan="' + years[y].length + '" style="vertical-align:top"><b>' + esc(y) + '</b></td>') +
            '<td class="t"><b>' + esc(r.biz) + '</b>' + (r.org ? ' <small>· ' + esc(r.org) + '</small>' : '') + '<br><small>' + esc(r.doc) + (r.basis ? ' (' + esc(r.basis) + ' 기준)' : '') + '</small>' + (r.memo ? '<br><small style="color:var(--ink-3)">' + esc(r.memo) + '</small>' : '') + (r.st && Object.keys(r.st).length ? '<br>' + Object.keys(r.st).sort().map(function (k) { return '<small class="adm-chip" style="margin:2px 2px 0 0" title="' + esc(r.st[k]) + '">' + k + ' ' + esc(STG[k] || '') + '</small>'; }).join('') : '') + '</td>' +
            '<td>' + Object.keys(r.v || {}).map(function (k) { return '<span class="adm-chip' + (C.multi[r.y + '|' + k] ? ' wait' : '') + '" style="margin:2px">' + fv(k, r.v[k]) + '</span>'; }).join(' ') + '</td>' +
            '<td class="n">' + (r.need ? (waitRef[r.id] ? '<span class="adm-chip wait">보고서 대기 중</span><br>' : '<span class="adm-chip" style="border-color:#d33;color:#b32">보고서 필요</span><br><button class="adm-btn sm" type="button" data-up="' + x[1] + '" style="margin-top:4px">보고서 올리기</button> ') : '') + '<button class="adm-btn sm" type="button" data-e="' + x[1] + '" style="margin-top:4px">' + (r.need ? 'KPI 입력' : '고치기') + '</button></td></tr>';
        }).join(''); }).join('') + '</tbody></table></div>' : '<p class="adm-empty">없음</p>') + '</div>';
    }
    $('#im-list').onclick = function (e) {
      var u = e.target.closest('button[data-up]');
      if (u) { var r = D.reports[+u.dataset.up]; $('#ib-refv').value = r.id; var h = $('#ib-ref'); h.hidden = false; h.innerHTML = '<b>' + esc(r.y + ' ' + r.biz) + '</b>의 원본 보고서를 아래에 끌어다 놓으세요. 반영하면 이 사업 줄을 보고서 기준으로 고칩니다.'; $('#im-inbox').scrollIntoView({ behavior: 'smooth' }); return; }
      var b = e.target.closest('button[data-e]'); if (b) form(+b.dataset.e);
    };
    $('#im-new').onclick = function () { form(null); };
    function form(i) {
      var r = i == null ? { y: String(new Date().getFullYear()), biz: '', org: '', doc: '', basis: '', memo: '', v: {} } : JSON.parse(JSON.stringify(D.reports[i]));
      $('#im-form').innerHTML = '<form class="adm-card adm-form" id="imf"><h2>' + (i == null ? '보고서 추가' : '보고서 고치기') + '</h2>' +
        row('연도', '<input class="adm-in" name="y" required pattern="\\d{4}" style="width:100px" value="' + esc(r.y) + '">') +
        row('사업명', '<input class="adm-in" name="biz" required style="width:100%" value="' + esc(r.biz) + '">') +
        row('발주·위탁', '<input class="adm-in" name="org" style="width:100%" value="' + esc(r.org || '') + '">') +
        row('보고서', '<input class="adm-in" name="doc" required style="width:100%" value="' + esc(r.doc) + '" placeholder="예: 2026 ○○사업 최종보고서">') +
        row('기준일', '<input class="adm-in" name="basis" style="width:180px" value="' + esc(r.basis || '') + '" placeholder="예: 2026.11.30">') +
        row('메모', '<input class="adm-in" name="memo" style="width:100%" value="' + esc(r.memo || '') + '">') +
        row('원본 보고서', '<label class="adm-inline"><input type="checkbox" name="need"' + (r.need ? ' checked' : '') + '> 원본 결과보고서가 없음 (\'보고서가 필요한 사업\'에 표시)</label>') +
        row('반영 숫자', '<p class="hint">이 보고서에서 가져온 값만 넣으세요. 비운 칸은 반영하지 않습니다. 멘토링은 회당 2시간으로 환산한 시간입니다.</p><div class="adm-imv">' + M.map(function (m) { return '<label><span>' + esc(m.label) + ' <small>(' + esc(m.unit) + ')</small></span><input class="adm-in" type="number" step="any" name="v_' + m.k + '" value="' + (r.v[m.k] != null ? r.v[m.k] : '') + '"></label>'; }).join('') + '</div>') +
        row('8단계 세부 과업', '<p class="hint">이 사업에서 한 일 중 임팩트 8단계에 해당하는 것을 한 줄씩 적으세요. 임팩트 페이지에서 단계를 누르면 보입니다.</p><div class="adm-imv">' + Object.keys(STG).map(function (k) { return '<label><span>' + k + ' ' + STG[k] + '</span><input class="adm-in" name="st_' + k + '" value="' + esc((r.st || {})[k] || '') + '"></label>'; }).join('') + '</div>') +
        '<div class="adm-inline" style="justify-content:flex-end">' + (i == null ? '' : '<button class="adm-btn del" type="button" id="imf-del">삭제</button>') + '<button class="adm-btn" type="button" id="imf-x">닫기</button><button class="adm-btn pri" type="submit">저장</button></div></form>';
      $('#im-form').scrollIntoView({ behavior: 'smooth' });
      $('#imf-x').onclick = function () { $('#im-form').innerHTML = ''; };
      if ($('#imf-del')) $('#imf-del').onclick = function () { if (confirm('이 보고서를 목록과 임팩트 숫자에서 뺄까요?')) { D.reports.splice(i, 1); $('#im-form').innerHTML = ''; save('임팩트 출처 삭제'); } };
      $('#imf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target, nr = { id: r.id || ('r' + stamp()), y: f.y.value.trim(), biz: f.biz.value.trim(), org: f.org.value.trim(), doc: f.doc.value.trim(), v: {} };
        if (f.need.checked) nr.need = true;
        if (f.basis.value.trim()) nr.basis = f.basis.value.trim(); if (f.memo.value.trim()) nr.memo = f.memo.value.trim();
        M.forEach(function (m) { var x = f['v_' + m.k].value.trim(); if (x !== '') nr.v[m.k] = Number(x); }); nr.st = {}; Object.keys(STG).forEach(function (k) { var x = f['st_' + k].value.trim(); if (x) nr.st[k] = x; });
        if (!Object.keys(nr.v).length && !Object.keys(nr.st).length && !nr.need) { toast('반영 숫자나 8단계 과업을 넣거나, \'원본 보고서 없음\'을 체크해 주세요.'); return; }
        var dup = D.reports.some(function (o, j) { return j !== i && o.y === nr.y && o.biz === nr.biz && o.doc === nr.doc; });
        if (dup && !confirm('같은 연도에 같은 사업·보고서가 이미 있습니다. 그래도 저장할까요?')) return;
        if (i == null) D.reports.push(nr); else D.reports[i] = nr;
        $('#im-form').innerHTML = ''; save('임팩트 출처 ' + (i == null ? '추가' : '수정') + ': ' + nr.y + ' ' + nr.biz);
      };
    }
    /* 연도별 숫자를 reports 합계로 다시 계산 (src·tab 같은 글은 유지) */
    function rebuild() {
      var Y = D.years || {}, NY = {};
      D.reports.forEach(function (r) {
        var y = NY[r.y] = NY[r.y] || {};
        Object.keys(r.v).forEach(function (k) { y[k] = Math.round(((y[k] || 0) + r.v[k]) * 100) / 100; });
      });
      Object.keys(NY).forEach(function (y) {
        var old = Y[y] || {};
        if (old.tab) NY[y].tab = old.tab;
        NY[y].src = D.reports.filter(function (r) { return r.y === y && Object.keys(r.v || {}).length; }).map(function (r) { return r.doc + (r.basis ? '(' + r.basis + ' 기준)' : ''); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' · ');
      });
      var o = {}; Object.keys(NY).sort().reverse().forEach(function (y) { o[y] = NY[y]; }); D.years = o;
    }
    function save(msg) { rebuild(); API.queue('data/impact.json', 'json', D, '임팩트 숫자·출처'); API.commit(msg); draw(); }
  }
  /* 로고: 투명 배경 유지, 가로 최대 400px PNG */
  function logoPng(file) {
    return createImageBitmap(file).then(function (bmp) {
      var w = bmp.width, h = bmp.height, max = 400; if (w > max) { h = Math.round(h * max / w); w = max; }
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h);
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(); }, 'image/png'); });
    });
  }

  /* ---------- 유튜브 영상 ---------- */
  function viewVideos() {
    var V = (window.PNS_VIDEOS || []).map(function (v) { return { id: v[0], t: v[1], c: v[2], y: v[3], hide: v[4] === 'hide' }; });
    var unc = V.filter(function (v) { return !VCATS[v.c]; });
    main('<h1>유튜브 영상</h1><p class="lead">채널의 새 영상을 매일 자동으로 확인해 제목에 맞는 곳에 넣습니다. 쇼츠는 넣지 않습니다.</p>' +
      '<div class="adm-bar"><button class="adm-btn pri" type="button" id="v-now">지금 확인</button><span class="sp"></span><select class="adm-sel" id="v-cat"><option value="">전체 ' + V.length + '개</option>' + Object.keys(VCATS).map(function (k) { return '<option value="' + k + '">' + VCATS[k] + '</option>'; }).join('') + '<option value="?">미분류 ' + unc.length + '개</option></select></div>' +
      '<div class="adm-vlist" id="v-list"></div>');
    function draw() {
      var c = $('#v-cat').value;
      $('#v-list').innerHTML = V.map(function (v, i) { return [v, i]; }).filter(function (x) { return !c || (c === '?' ? !VCATS[x[0].c] : x[0].c === c); }).map(function (x) {
        var v = x[0];
        return '<div class="adm-v' + (v.hide ? ' hidden' : '') + '"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy"><div><b>' + esc(v.t) + '</b><div class="adm-inline"><select class="adm-sel" data-c="' + x[1] + '" style="font-size:13px;padding:4px">' + Object.keys(VCATS).map(function (k) { return '<option value="' + k + '"' + (k === v.c ? ' selected' : '') + '>' + VCATS[k] + '</option>'; }).join('') + (VCATS[v.c] ? '' : '<option selected value="">미분류</option>') + '</select><button class="adm-btn sm" type="button" data-h="' + x[1] + '">' + (v.hide ? '보이기' : '숨기기') + '</button></div></div></div>';
      }).join('') || '<p class="adm-empty">영상이 없습니다.</p>';
    }
    function save() { API.queue('data/videos.json', 'json', V.map(function (v) { var a = [v.id, v.t, v.c, v.y]; if (v.hide) a.push('hide'); return a; }), '영상 목록'); API.commit('영상 정리'); }
    $('#v-cat').onchange = draw;
    $('#v-list').onchange = function (e) { var i = e.target.getAttribute('data-c'); if (i != null) { V[+i].c = e.target.value; save(); } };
    $('#v-list').onclick = function (e) { var i = e.target.getAttribute('data-h'); if (i != null) { V[+i].hide = !V[+i].hide; save(); draw(); } };
    $('#v-now').onclick = function () {
      if (API.mode === 'preview') { toast('미리보기 모드에서는 실행되지 않습니다.'); return; }
      api('youtube', { method: 'POST' }).then(function () { toast('확인을 시작했습니다. 2~3분 뒤 새로고침하세요.'); }).catch(function (e) { toast('실행하지 못했습니다: ' + e.message); });
    };
    draw();
  }

  /* ---------- 챗봇 상담 답변 ---------- */
  function viewChatbot() {
    var D = window.PNS_CHAT_DATA || { cats: [], items: [] };
    main('<h1>챗봇 상담 답변</h1><p class="lead">홈페이지 \'챗봇 상담\'이 보여 주는 질문과 답입니다. 공식 안내처럼 읽히므로, 고친 답은 다른 한 사람이 승인해야 게시됩니다.</p>' +
      '<div class="adm-bar"><select class="adm-sel" id="c-cat"><option value="">전체 ' + D.items.length + '개</option>' + D.cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.label) + '</option>'; }).join('') + '</select><input class="adm-in" id="c-q" type="search" placeholder="질문 검색"></div>' +
      '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>분야</th><th>질문</th><th>근거</th></tr></thead><tbody id="c-list"></tbody></table></div><div id="c-form"></div>');
    var lab = {}; D.cats.forEach(function (c) { lab[c.id] = c.label; });
    function draw() {
      var c = $('#c-cat').value, q = $('#c-q').value.trim();
      $('#c-list').innerHTML = D.items.map(function (x, i) { return [x, i]; }).filter(function (x) { return (!c || x[0].cat === c) && (!q || x[0].q.indexOf(q) >= 0); }).map(function (x) {
        return '<tr><td class="n"><span class="adm-chip">' + esc(lab[x[0].cat] || x[0].cat) + '</span></td><td class="t"><a href="#" data-i="' + x[1] + '">' + esc(x[0].q) + '</a></td><td class="n"><small>' + esc((x[0].src || '').slice(0, 30)) + '</small></td></tr>';
      }).join('');
    }
    $('#c-cat').onchange = draw; $('#c-q').oninput = draw;
    $('#c-list').onclick = function (e) {
      var i = e.target.getAttribute('data-i'); if (i == null) return; e.preventDefault();
      var x = D.items[+i];
      $('#c-form').innerHTML = '<form class="adm-card adm-form" id="cf"><h2>답 고치기</h2>' + row('질문', '<input class="adm-in" name="q" style="width:100%" value="' + esc(x.q) + '">') + row('답', '<textarea class="adm-ta" name="a" rows="8">' + esc(x.a) + '</textarea>') + row('근거', '<input class="adm-in" name="src" style="width:100%" value="' + esc(x.src || '') + '">') + '<div class="adm-inline" style="justify-content:flex-end"><button class="adm-btn pri" type="submit">검토 요청</button></div></form>';
      $('#c-form').scrollIntoView({ behavior: 'smooth' });
      $('#cf').onsubmit = function (ev) { ev.preventDefault(); var f = ev.target; x.q = f.q.value; x.a = f.a.value; x.src = f.src.value; API.queue('review:chatbot/' + x.id, 'json', x, '챗봇 답 검토 요청: ' + x.q); toast('검토 요청에 담았습니다. 승인되면 게시됩니다.'); draw(); };
    };
    draw();
  }

  /* ---------- 파일 공유 (나스에 올리고 링크·QR 받기) ---------- */
  function fsize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB'; }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { toast('복사했습니다.'); });
    var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('복사했습니다.'); return Promise.resolve();
  }
  function randCode() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint32Array(8), o = ''; crypto.getRandomValues(a); for (var i = 0; i < 8; i++) o += c[a[i] % c.length]; return o; }
  /* 공유 묶음 페이지(나스에 저장되는 index.html): 파일마다 내려받기 버튼 */
  function bundlePage(title, files) {
    var rows = files.map(function (f) { return '<li><span><b>' + esc(f.name) + '</b><small>' + fsize(f.bytes) + '</small></span><a class="dl" href="' + encodeURIComponent(f.stored) + '" download="' + esc(f.name) + '">내려받기</a></li>'; }).join('');
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>' + esc(title) + ' | 사람과세상</title>' +
      '<style>:root{color-scheme:light dark;--bg:#fff;--ink:#1f2328;--mute:#6b7280;--line:#e5e7eb;--main:#d8960f}@media (prefers-color-scheme:dark){:root{--bg:#16181c;--ink:#eceef1;--mute:#9aa0a8;--line:#2c3036}}' +
      'body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Malgun Gothic",sans-serif}main{max-width:720px;margin:0 auto;padding:32px 18px 60px}' +
      'header small{color:var(--mute)}h1{font-size:24px;margin:6px 0 18px;overflow-wrap:anywhere}ul{list-style:none;margin:0;padding:0;border-top:2px solid var(--ink)}' +
      'li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:14px 4px;border-bottom:1px solid var(--line)}li span{display:flex;flex-direction:column;min-width:0}li b{overflow-wrap:anywhere;font-weight:600}li small{color:var(--mute);font-size:13px}' +
      '.dl,#all{flex:none;background:var(--main);color:#fff;text-decoration:none;font-weight:700;border:0;border-radius:8px;padding:9px 16px;font-size:15px;cursor:pointer}#all{margin:18px 0 0}footer{margin-top:30px;color:var(--mute);font-size:13px}</style></head>' +
      '<body><main><header><small>사회적협동조합 사람과세상 · 파일 받기</small><h1>' + esc(title) + '</h1></header><ul>' + rows + '</ul>' + (files.length > 1 ? '<button id="all" type="button">모두 내려받기 (' + files.length + '개)</button>' : '') +
      '<footer>문의: 사람과세상 031-894-5120 · pns@pns.or.kr</footer></main>' +
      (files.length > 1 ? '<script>document.getElementById("all").onclick=function(){var a=document.querySelectorAll(".dl"),i=0;(function n(){if(i<a.length){a[i++].click();setTimeout(n,900)}})()}</script>' : '') + '</body></html>';
  }
  function shareCard(x) {
    var el = document.createElement('div'); el.className = 'adm-share';
    el.innerHTML = '<div class="adm-share-q" aria-label="QR 코드"></div><div class="adm-share-b"><b>' + esc(x.title) + '</b><small>파일 ' + (x.files || []).length + '개 · ' + fsize((x.files || []).reduce(function (a, f) { return a + (f.bytes || 0); }, 0)) + (x.by ? ' · ' + esc(x.by) : '') + (x.at ? ' · ' + esc(String(x.at).slice(0, 10)) : '') + '</small>' +
      '<div class="adm-inline"><input class="adm-in" readonly value="' + esc(x.link) + '" aria-label="공유 링크"><button class="adm-btn sm pri" type="button" data-a="copy">링크 복사</button><button class="adm-btn sm" type="button" data-a="qr">QR 내려받기</button><a class="adm-btn sm" href="' + esc(x.link) + '" target="_blank" rel="noopener">열기</a><button class="adm-btn sm del" type="button" data-a="del">지우기</button></div>' +
      '<details><summary>파일 목록</summary><ul class="adm-files">' + (x.files || []).map(function (f) { return '<li>📎 ' + esc(f.name) + ' <small>' + fsize(f.bytes) + '</small></li>'; }).join('') + '</ul></details></div>';
    var q = el.querySelector('.adm-share-q');
    if (window.QRCode) new QRCode(q, { text: x.link, width: 132, height: 132, correctLevel: QRCode.CorrectLevel.M }); else q.textContent = 'QR 준비 안 됨';
    el.onclick = function (e) {
      var a = e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'copy') copyText(x.link);
      if (a === 'qr') {
        var big = document.createElement('div'); new QRCode(big, { text: x.link, width: 600, height: 600, correctLevel: QRCode.CorrectLevel.M });
        var c = big.querySelector('canvas'); if (!c) { toast('QR을 만들지 못했습니다.'); return; }
        var ln = document.createElement('a'); ln.href = c.toDataURL('image/png'); ln.download = 'QR_' + x.title.replace(/[\\/:*?"<>|]/g, '_') + '.png'; ln.click();
      }
      if (a === 'del') {
        if (!confirm('"' + x.title + '" 공유를 지울까요? 나스에서 파일도 지워져, 이 링크로는 더 이상 받을 수 없습니다.')) return;
        nasDel('share/' + x.code).then(function () { return api('shares?code=' + encodeURIComponent(x.code), { method: 'DELETE' }); }).then(function () { el.remove(); toast('지웠습니다.'); }).catch(function (er) { toast(er.message); });
      }
    };
    return el;
  }
  function viewShare() {
    main('<h1>파일 공유</h1><p class="lead">파일을 한꺼번에 끌어다 놓으면 <b>링크 하나</b>가 만들어집니다. 링크를 열면 파일마다 내려받기 버튼이 있는 페이지가 나옵니다. 크기 제한은 없습니다.</p>' +
      (API.mode === 'live' ? '' : '<div class="adm-note" style="margin-bottom:16px">미리보기 모드에서는 파일이 올라가지 않습니다. 로그인 연결 뒤 사용할 수 있습니다.</div>') +
      '<div class="adm-row" style="margin-bottom:10px"><label for="sh-title">제목(선택)</label><div><input class="adm-in" id="sh-title" style="width:100%" placeholder="비우면 첫 파일 이름으로 붙습니다. 예: 2027 창업팀 모집 서식"></div></div>' +
      '<label class="adm-drop" id="sh-drop"><input type="file" id="sh-file" multiple hidden><b>공유할 파일을 여기로 끌어다 놓으세요</b><span>여러 개를 한 번에 놓으면 링크 하나로 묶입니다 · 눌러서 고르기</span></label>' +
      '<div id="sh-new" class="adm-share-list"></div><div class="adm-card" style="margin-top:20px"><h2>지금까지 공유한 파일</h2><div id="sh-old" class="adm-share-list"><p class="adm-empty">' + (API.mode === 'live' ? '불러오는 중…' : '연결 뒤에 보입니다.') + '</p></div></div>');
    function up(list) {
      if (API.mode !== 'live') { toast('로그인 연결 뒤에 올릴 수 있습니다.'); return; }
      var files = Array.prototype.filter.call(list, function (f) { return f.size || f.type; });
      if (!files.length) return;
      var code = randCode(), title = $('#sh-title').value.trim() || (files[0].name + (files.length > 1 ? ' 외 ' + (files.length - 1) + '개' : ''));
      var used = {}, items = files.map(function (f) { var n = safeName(f.name); while (used[n] || n === 'index.html') n = '1_' + n; used[n] = 1; return { file: f, stored: n, path: 'share/' + code + '/' + n }; });
      var box = document.createElement('div'); box.className = 'adm-card'; box.innerHTML = '<b>' + esc(title) + '</b><div class="adm-prog"><i style="width:0"></i></div><small id="sh-st">준비 중…</small>'; $('#sh-new').prepend(box);
      var bar = box.querySelector('i'), st = box.querySelector('small');
      var total = files.reduce(function (a, f) { return a + f.size; }, 0) || 1, done = 0;
      nasSign('put', items.map(function (x) { return x.path; }).concat('share/' + code + '/index.html')).then(function (sg) {
        return items.reduce(function (pr, x, i) {
          return pr.then(function () {
            st.textContent = (i + 1) + '/' + items.length + ' 올리는 중: ' + x.file.name;
            return nasPut(x.file, sg.items[i], sg.endpoint, function (p) { bar.style.width = Math.round((done + p * x.file.size) / total * 100) + '%'; }).then(function () { done += x.file.size; });
          });
        }, Promise.resolve()).then(function () {
          var page = new Blob([bundlePage(title, items.map(function (x) { return { name: x.file.name, stored: x.stored, bytes: x.file.size }; }))], { type: 'text/html' });
          return nasPut(page, sg.items[items.length], sg.endpoint);
        }).then(function () {
          var rec = { code: code, title: title, link: sg.site.replace(/\/?$/, '/') + 's/?' + code, files: items.map(function (x) { return { name: x.file.name, url: nasUrl(sg.base, x.path), bytes: x.file.size }; }), by: USER.name, at: new Date().toISOString() };
          return api('shares', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(rec) }).then(function () { box.replaceWith(shareCard(rec)); $('#sh-title').value = ''; toast('링크를 만들었습니다.'); });
        });
      }).catch(function (e) { st.textContent = '실패: ' + e.message; });
    }
    $('#sh-file').onchange = function () { up(this.files); this.value = ''; };
    var dz = $('#sh-drop');
    ['dragenter', 'dragover'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add('on'); }); });
    ['dragleave', 'drop'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove('on'); }); });
    dz.addEventListener('drop', function (e) { up(e.dataTransfer.files); });
    if (API.mode === 'live') api('shares').then(function (d) {
      var box = $('#sh-old'), L = (d.shares || []).filter(function (x) { return x.code; }); box.innerHTML = '';
      L.forEach(function (x) { box.appendChild(shareCard(x)); });
      if (!L.length) box.innerHTML = '<p class="adm-empty">아직 공유한 파일이 없습니다.</p>';
    }).catch(function (e) { $('#sh-old').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; });
  }

  /* ---------- 기본 정보 ---------- */
  function viewSettings() {
    var S = { tel: '031-894-5120', tel_startup: '031-894-5122', fax: '', email: 'pns@pns.or.kr', addr: '[16686] 경기도 수원시 영통구 동탄지성로 470번길 34, 상가동 2층 (망포동)', biz: '124-82-22946' };
    main('<h1>기본 정보</h1><p class="lead">홈페이지 여러 곳에 나오는 연락처입니다. 여기서 한 번 고치면 모든 페이지에 반영되도록 4단계에서 연결합니다.</p>' +
      '<form class="adm-card adm-form" id="sf">' + row('대표전화', '<input class="adm-in" name="tel" value="' + esc(S.tel) + '">') + row('창업지원팀', '<input class="adm-in" name="tel_startup" value="' + esc(S.tel_startup) + '">') + row('팩스', '<input class="adm-in" name="fax" value="' + esc(S.fax) + '" placeholder="확정 전에는 비워 둡니다">') + row('이메일', '<input class="adm-in" name="email" value="' + esc(S.email) + '">') + row('주소', '<input class="adm-in" name="addr" style="width:100%" value="' + esc(S.addr) + '">') + row('사업자등록번호', '<input class="adm-in" name="biz" value="' + esc(S.biz) + '">') + '<div class="adm-inline" style="justify-content:flex-end"><button class="adm-btn pri" type="submit">저장</button></div></form>');
    $('#sf').onsubmit = function (e) { e.preventDefault(); var f = e.target, o = {}; Object.keys(S).forEach(function (k) { o[k] = f[k].value.trim(); }); API.queue('data/site.json', 'json', o, '기본 정보'); API.commit('기본 정보 수정'); };
    /* 주간 운영 리포트 메일 (functions/_weekly.js) */
    $('#adm-main').insertAdjacentHTML('beforeend', '<section class="adm-card" style="margin-top:16px"><h2>주간 운영 리포트 메일</h2><p class="hint">매주 월요일 아침 지난주 방문·신청 접수·이번 주 마감 모집·고칠 링크를 메일로 보냅니다.</p><p id="wk-to" class="adm-empty">불러오는 중…</p><div class="adm-inline"><button class="adm-btn" type="button" id="wk-prev">지난주 리포트 미리보기</button><button class="adm-btn pri" type="button" id="wk-send">지금 보내기</button></div><div id="wk-box" style="margin-top:12px"></div></section>');
    if (API.mode !== 'live') { $('#wk-to').textContent = '실제 사이트에서만 쓸 수 있습니다.'; return; }
    api('weekly').then(function (d) {
      $('#wk-to').innerHTML = d.to && d.to.length ? '받는 사람: <b>' + d.to.map(esc).join(', ') + '</b> <small>(바꾸려면 비공개 저장소 report.json)</small>' : '받는 사람이 아직 정해지지 않았습니다.';
      $('#wk-prev').onclick = function () { var f = document.createElement('iframe'); f.style.cssText = 'width:100%;height:720px;border:1px solid var(--line);border-radius:12px;background:#fff'; f.srcdoc = '<body style="margin:20px">' + d.html + '</body>'; $('#wk-box').innerHTML = ''; $('#wk-box').appendChild(f); };
    }).catch(function (e) { $('#wk-to').textContent = e.message; });
    $('#wk-send').onclick = function () { if (!confirm('지난주 리포트를 지금 받는 사람에게 보낼까요?')) return; this.disabled = true; api('weekly', { method: 'POST' }).then(function (r) { toast(r.ok ? '보냈습니다 (' + r.ok + '/' + r.total + ')' : '보내지 못했습니다.'); }).catch(function (e) { toast(e.message); }).then(function () { $('#wk-send').disabled = false; }); };
  }

  /* ---------- 직원·권한 ---------- */
  function viewStaff() {
    if (!isAdmin()) { main('<h1>직원·권한</h1><p class="adm-empty">슈퍼관리자·관리자만 볼 수 있습니다.</p>'); return; }
    var L = [];
    if (API.mode === 'live') { viewStaff.L = null; api('staff').then(function (d) { L = d.staff || []; viewStaff.L = L; draw(); }).catch(function (e) { toast(e.message); }); }
    if (viewStaff.L) L = viewStaff.L;
    var R = { super: '슈퍼관리자', admin: '관리자 (모든 기능)', approver: '글쓰기 + 승인', writer: '글쓰기' };
    var BASE = 'https://pns-home.pages.dev/admin/';
    var ROLES = USER.role === 'super' ? ['writer', 'approver', 'admin', 'super'] : ['writer', 'approver', 'admin'];
    function locked(s) { return s.email === USER.email || (s.role === 'super' && USER.role !== 'super'); }
    function token() { var a = new Uint8Array(24); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    function mail(s) {
      var link = BASE + '?join=' + s.invite;
      var body = s.name + '님, 사람과세상 홈페이지 관리자 화면에 쓸 비밀번호를 만들어 주세요.\n\n아래 링크를 누르고 비밀번호를 정하면 바로 로그인됩니다 (7일 안에 눌러 주세요).\n' + link + '\n\n다음부터는 https://pns-home.pages.dev/admin/ 에서 이메일(' + s.email + ')과 정한 비밀번호로 로그인하면 됩니다.\n이 링크는 본인만 사용해 주세요.';
      var sub = '[사람과세상] 관리자 화면 비밀번호 만들기';
      var box = document.createElement('div'); box.className = 'adm-modal';
      box.innerHTML = '<div class="adm-card" role="dialog" aria-label="초대 메일"><h2>' + esc(s.name) + '님께 보낼 비밀번호 설정 메일</h2><p style="margin:0 0 10px"><b>다음 메일 쓰기 열기</b>를 누른 뒤, 받는 사람·제목·본문이 비어 있으면 아래 [복사] 버튼으로 붙여 넣어 보내세요.</p>' +
        row('받는 사람', '<div class="adm-inline"><input class="adm-in" readonly value="' + esc(s.email) + '"><button class="adm-btn sm" type="button" data-cp="0">복사</button></div>') +
        row('제목', '<div class="adm-inline"><input class="adm-in" readonly value="' + esc(sub) + '"><button class="adm-btn sm" type="button" data-cp="1">복사</button></div>') +
        row('본문', '<textarea class="adm-in" readonly rows="9" style="width:100%">' + esc(body) + '</textarea><button class="adm-btn sm" type="button" data-cp="2">본문 복사</button>') +
        '<div class="adm-inline" style="justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:10px"><a class="adm-btn pri" target="_blank" rel="noopener" href="https://mail.daum.net/compose?to=' + encodeURIComponent(s.email) + '&subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(body) + '">다음 메일 쓰기 열기</a><a class="adm-btn" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&to=' + encodeURIComponent(s.email) + '&su=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(body) + '">Gmail로 쓰기</a><a class="adm-btn" href="mailto:' + encodeURIComponent(s.email) + '?subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(body) + '">기본 메일 프로그램</a><button class="adm-btn" type="button" data-x>닫기</button></div></div>';
      document.body.appendChild(box);
      var V = [s.email, sub, body];
      box.querySelectorAll('[data-cp]').forEach(function (b) { b.onclick = function () { copyText(V[+b.getAttribute('data-cp')]); }; });
      box.querySelector('[data-x]').onclick = function () { box.remove(); };
      box.onclick = function (e) { if (e.target === box) box.remove(); };
    }
    function state(s) {
      if (s.hasPw) return '<span class="adm-chip live">비밀번호 있음' + (s.joined ? ' · ' + esc(s.joined) : '') + '</span>';
      if (s.invite) return '<span class="adm-chip off">설정 링크 보냄' + (s.inviteExp && Date.now() > s.inviteExp ? ' · 기간 지남' : '') + '</span>';
      return '<span class="adm-chip">비밀번호 없음</span>';
    }
    function draw() {
      main('<h1>직원·권한</h1><p class="lead">관리자 화면에 들어올 수 있는 직원입니다. 명단은 비공개 저장소에 둡니다.</p>' +
        '<div class="adm-card" style="margin-bottom:16px"><h2>로그인 방법</h2><p style="margin:0">직원마다 <b>법인 이메일 + 비밀번호</b>로 로그인합니다. 표에 <b>회사 계정</b>(Teams에 로그인하는 주소)을 적어 두면 [Microsoft로 로그인]으로도 들어올 수 있습니다. 직원을 등록하면 <b>비밀번호 설정 링크</b>가 만들어지니 메일로 보내 주세요. 비밀번호를 잊으면 표에서 [비밀번호 설정 링크]를 다시 보내면 됩니다.</p></div>' +
        '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>이름</th><th>법인 이메일</th><th>권한</th><th>회사 계정</th><th>비밀번호</th><th></th></tr></thead><tbody>' +
        (L.length ? '' : '<tr><td colspan="6" class="adm-empty">명단을 불러오는 중이거나 비어 있습니다.</td></tr>') + L.map(function (s, i) { return '<tr><td class="n">' + esc(s.name) + '</td><td class="n">' + esc(s.email) + '</td><td class="n">' + (locked(s) ? (R[s.role] || esc(s.role)) : '<select class="adm-sel" data-role="' + i + '">' + ROLES.map(function (k) { return '<option value="' + k + '"' + (k === s.role ? ' selected' : '') + '>' + R[k] + '</option>'; }).join('') + '</select>') + '</td><td class="t">' + (s.ms ? esc(s.ms) + (s.hasMs ? ' <span class="adm-chip live">연결됨</span>' : ' <span class="adm-chip off">첫 로그인 전</span>') + ' ' : '') + (locked(s) && !(s.email === USER.email && USER.role === 'super') ? '' : '<button class="adm-btn sm" type="button" data-ms="' + i + '">' + (s.ms ? '바꾸기' : '적기') + '</button>') + '</td><td class="t">' + state(s) + '</td><td class="n">' + (locked(s) ? (s.email === USER.email ? '<small>본인</small>' : '') : '<button class="adm-btn sm" type="button" data-inv="' + i + '">비밀번호 설정 링크</button> <button class="adm-btn sm del" type="button" data-d="' + i + '">빼기</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<form class="adm-card adm-form" id="stf" style="margin-top:16px"><h2>직원 추가</h2>' + row('이름', '<input class="adm-in" name="name" required>') + row('법인 이메일', '<input class="adm-in" name="email" type="email" required placeholder="이름@pns.or.kr">') + row('권한', '<select class="adm-sel" name="role"><option value="writer">글쓰기</option><option value="approver">글쓰기 + 승인 (챗봇 답변·지원서·후원 신청 보기)</option><option value="admin">관리자 (모든 기능, 직원 관리 포함)</option>' + (USER.role === 'super' ? '<option value="super">슈퍼관리자</option>' : '') + '</select>') + '<div class="adm-inline" style="justify-content:flex-end"><button class="adm-btn pri" type="submit" data-mode="direct">등록</button></div></form>');
      $$('[data-d]').forEach(function (b) { b.onclick = function () { var s = L[+b.getAttribute('data-d')]; if (!confirm(s.name + '님을 명단에서 뺄까요? 더 이상 관리자 화면에 들어올 수 없습니다.')) return; L.splice(+b.getAttribute('data-d'), 1); save('직원 빼기'); }; });
      $$('[data-role]').forEach(function (sel) { sel.onchange = function () { var s = L[+sel.getAttribute('data-role')]; s.role = sel.value; API.queue('private:staff.json', 'json', L, '직원 명단'); API.commit('직원 권한 변경').then(function () { toast(s.name + '님 권한을 바꿨습니다.'); }); }; });
      $$('[data-ms]').forEach(function (b) { b.onclick = function () {
        var s = L[+b.getAttribute('data-ms')], v = prompt(s.name + '님이 Teams에 로그인할 때 쓰는 주소를 적어 주세요. 비우면 연결을 끊습니다.', s.ms || ''); if (v === null) return;
        v = v.trim().toLowerCase(); if (v === (s.ms || '')) return;
        if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { toast('이메일 모양으로 적어 주세요. 예: hong@pns2014.onmicrosoft.com'); return; }
        if (v && L.some(function (x) { return x !== s && x.ms === v; })) { toast('이미 다른 직원에게 적혀 있는 회사 계정입니다.'); return; }
        s.ms = v; s.hasMs = false; save('회사 계정 변경');
      }; });
      $$('[data-inv]').forEach(function (b) { b.onclick = function () { var s = L[+b.getAttribute('data-inv')]; s.invite = token(); s.inviteExp = Date.now() + 7 * 864e5; save('비밀번호 설정 링크 발급').then(function () { mail(s); }); }; });
      $('#stf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target, em = f.email.value.trim().toLowerCase();
        if (!/@pns\.or\.kr$/i.test(em)) { toast('법인 이메일(@pns.or.kr)을 넣어 주세요.'); return; }
        if (L.some(function (x) { return x.email === em; })) { toast('이미 명단에 있는 이메일입니다. 표에서 [새 기기 연결 메일]을 누르세요.'); return; }
        var mode = (e.submitter && e.submitter.getAttribute('data-mode')) || 'direct', kk = '';
        var s = { name: f.name.value.trim(), email: em, role: f.role.value };
        if (kk) s.kakao = kk;
        s.invite = token(); s.inviteExp = Date.now() + 7 * 864e5; L.push(s); save('직원 등록').then(function () { mail(s); });
      };
    }
    function save(msg) { API.queue('private:staff.json', 'json', L, '직원 명단'); draw(); return API.commit(msg).then(function () { toast('저장했습니다.'); }); }
    draw();
  }

  /* 초대 메일 링크(#join/토큰): 지금 로그인한 계정을 직원에게 연결 */
  function joinFlow(tok) {
    main('<h1>비밀번호 만들기</h1><p class="lead">관리자 화면에 쓸 비밀번호를 정해 주세요. 영문과 숫자를 섞어 8자 이상.</p><form class="adm-card adm-form" id="spw" style="max-width:460px">' + row('비밀번호', '<input class="adm-in" type="password" name="p1" required autocomplete="new-password">') + row('한 번 더', '<input class="adm-in" type="password" name="p2" required autocomplete="new-password">') + '<div class="adm-inline" style="justify-content:flex-end"><button class="adm-btn pri" type="submit">비밀번호 저장</button></div></form>');
    $('#spw').onsubmit = function (e) {
      e.preventDefault(); var f = e.target;
      if (f.p1.value !== f.p2.value) { toast('두 비밀번호가 다릅니다.'); return; }
      authPost('setpw', { token: tok, password: f.p1.value }).then(function (d) { main('<h1>준비되었습니다</h1><p class="lead">' + esc(d.name) + '님, 비밀번호를 저장했습니다. 다음부터는 이메일과 이 비밀번호로 로그인하세요.</p>'); setTimeout(function () { location.replace('./'); }, 2000); }).catch(function (er) { toast(er.message); });
    };
  }
  function authPost(path, body) {
    return fetch('/auth/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function loginView() {
    document.body.classList.add('adm-locked');
    var box = document.createElement('div'); box.className = 'adm-modal adm-login';
    box.innerHTML = '<form class="adm-card adm-form" id="lgf" style="max-width:420px"><h2>사람과세상 관리자 로그인</h2>' + row('이메일', '<input class="adm-in" type="email" name="email" required autocomplete="username" placeholder="이름@pns.or.kr">') + row('비밀번호', '<input class="adm-in" type="password" name="password" required autocomplete="current-password">') + '<div class="adm-inline" style="justify-content:space-between;align-items:center"><small>비밀번호를 잊으면 관리자에게 설정 링크를 요청하세요.</small><button class="adm-btn pri" type="submit">로그인</button></div><button class="adm-btn" type="button" id="lg-ms" style="display:none;width:100%;margin-top:12px;justify-content:center">Microsoft로 로그인</button></form>';
    document.body.appendChild(box);
    box.querySelector('[name=email]').focus();
    fetch('/auth/microsoft/start', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { if (d.on) $('#lg-ms').style.display = 'flex'; }).catch(function () {});
    $('#lg-ms').onclick = function () { msGo(this); };
    $('#lgf').onsubmit = function (e) { e.preventDefault(); var f = e.target, b = f.querySelector('button'); b.disabled = true; authPost('login', { email: f.email.value, password: f.password.value }).then(function () { location.reload(); }).catch(function (er) { b.disabled = false; toast(er.message); }); };
  }
  /* 회사(Microsoft) 계정 로그인. 신분 확인은 서버(functions/_ms.js)가 함 */
  function msGo(b, pick) { b.disabled = true; try { if (/^#[a-z]+$/.test(location.hash)) sessionStorage.setItem('msBack', location.hash); } catch (e) { } authPost('microsoft/start', { pick: !!pick }).then(function (d) { location.href = d.url; }).catch(function (e) { b.disabled = false; toast(e.message); }); }
  window.addEventListener('pageshow', function (e) { if (e.persisted && document.querySelector('.adm-login')) location.reload(); });
  function msResult(k) {
    var T = { expired: '로그인 시간이 지났거나 다른 창에서 시작한 로그인입니다. 다시 눌러 주세요.', company: '사람과세상 회사 계정으로만 로그인할 수 있습니다.', consent: '회사 Microsoft 관리자가 이 프로그램을 한 번 승인해야 합니다.', key: 'Microsoft 로그인 비밀키가 맞지 않거나 기한이 지났습니다. 이메일과 비밀번호로 로그인해 주세요.', server: 'Microsoft로 로그인하지 못했습니다. 이메일과 비밀번호로 로그인해 주세요.' };
    if (k !== 'new') { loginView(); toast(T[k] || T.server); return; }
    fetch('/auth/microsoft/link', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.upn) { loginView(); toast(T.expired); return; }
      document.body.classList.add('adm-locked');
      var box = document.createElement('div'); box.className = 'adm-modal adm-login';
      box.innerHTML = '<form class="adm-card adm-form" id="lkf" style="max-width:420px"><h2>회사 계정 연결</h2><p style="margin:0 0 12px">' + esc(d.upn) + ' 계정은 아직 연결되지 않았습니다. 지금까지 쓰던 이메일과 비밀번호를 한 번만 적어 주세요.</p>' + row('이메일', '<input class="adm-in" type="email" name="email" required autocomplete="username" placeholder="이름@pns.or.kr">') + row('비밀번호', '<input class="adm-in" type="password" name="password" required autocomplete="current-password">') + '<div class="adm-inline" style="justify-content:space-between;align-items:center"><button class="adm-btn" type="button" data-x>다른 계정으로</button><button class="adm-btn pri" type="submit">연결하고 들어가기</button></div></form>';
      document.body.appendChild(box); box.querySelector('[name=email]').focus();
      box.querySelector('[data-x]').onclick = function () { msGo(this, true); };
      $('#lkf').onsubmit = function (e) { e.preventDefault(); var f = e.target, b = f.querySelector('[type=submit]'); b.disabled = true; authPost('microsoft/link', { email: f.email.value, password: f.password.value }).then(function () { location.reload(); }).catch(function (er) { b.disabled = false; toast(er.message); }); };
    }).catch(function () { loginView(); });
  }
  function pwChange() {
    var box = document.createElement('div'); box.className = 'adm-modal';
    box.innerHTML = '<form class="adm-card adm-form" id="pwf" style="max-width:460px"><h2>내 비밀번호 바꾸기</h2>' + row('지금 비밀번호', '<input class="adm-in" type="password" name="cur" autocomplete="current-password" placeholder="처음 정하는 경우 비워 두세요">') + row('새 비밀번호', '<input class="adm-in" type="password" name="p1" required autocomplete="new-password">') + row('한 번 더', '<input class="adm-in" type="password" name="p2" required autocomplete="new-password">') + '<div class="adm-inline" style="justify-content:flex-end;gap:8px"><button class="adm-btn" type="button" data-x>닫기</button><button class="adm-btn pri" type="submit">저장</button></div></form>';
    document.body.appendChild(box);
    box.querySelector('[data-x]').onclick = function () { box.remove(); };
    $('#pwf').onsubmit = function (e) { e.preventDefault(); var f = e.target; if (f.p1.value !== f.p2.value) { toast('두 비밀번호가 다릅니다.'); return; } api('password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ current: f.cur.value, password: f.p1.value }) }).then(function () { toast('비밀번호를 저장했습니다.'); box.remove(); }).catch(function (er) { toast(er.message); }); };
  }

  /* ---------- 접수함: 입사 지원서·후원 신청 (비공개 저장소) ---------- */
  function viewInbox(kind) {
    var T = kind === 'apply' ? '입사 지원서' : kind === 'pool' ? '전문가 풀 등록' : kind === 'check' ? '자가진단 결과' : kind === 'partner' ? '사업제휴 신청' : '후원 신청';
    var STS = kind === 'partner' ? { new: '새 접수', call: '통화함', talk: '협의 중', deal: '협약·진행', hold: '보류', done: '종료' } : kind === 'check' ? { new: '새 진단', contact: '연락함', consult: '상담 중', done: '종료' } : kind === 'pool' ? { new: '새 접수', review: '검토 중', ok: '풀 등록', contact: '연계 중', hold: '보류', done: '종료' } : kind === 'apply' ? { new: '새 접수', review: '검토 중', interview: '면접', pass: '합격', fail: '불합격', done: '종료' } : { new: '새 접수', contact: '연락함', accept: '채납 결정', paid: '납부 확인', receipt: '영수증 발급', done: '종료', reject: '반려' };
    var lead = kind === 'partner' ? '홈페이지 사업제휴 화면에서 받은 협업 제안입니다. 신청자에게는 접수 확인 메일이 자동으로 나가며, 1주일 안에 전화로 연락드린다고 안내했습니다. 비공개 저장소에만 저장됩니다.' : kind === 'check' ? '홈페이지 사회적기업 자가진단에서 결과지를 받겠다고 한 기업입니다. 비공개 저장소에만 저장되며 보유 기간은 진단일부터 1년입니다. [결과 메일 쓰기]로 결과지를 보낼 수 있습니다.' : kind === 'pool' ? '홈페이지 인재모집 화면에서 받은 전문가 풀 등록 신청입니다. 비공개 저장소에만 저장되며, 보유 기간은 등록일부터 3년입니다. 전문분야로 골라 볼 수 있습니다.' : kind === 'apply' ? '홈페이지 인재모집 화면에서 받은 지원서입니다(인재풀). 채용이 필요할 때 연락해 면접을 잡습니다. 비공개 저장소에만 저장되며, 등록일부터 1년이 지나면 지워 주세요.' : '홈페이지 후원하기 화면에서 받은 기부 신청입니다. 운영규정에 따라 신청일부터 2주 안에 채납 여부를 정해 알려 주세요. 주민·사업자·법인등록번호는 신청자가 적은 경우에만 암호화해 저장되며, [번호 보기]를 눌러야 보입니다. 비어 있으면 영수증 발급 때 따로 확인해 주세요.';
    main('<h1>' + T + '</h1><p class="lead">' + lead + '</p><div class="adm-bar"><select class="adm-sel" id="ib-f"><option value="">전체 상태</option>' + Object.keys(STS).map(function (k) { return '<option value="' + k + '">' + STS[k] + '</option>'; }).join('') + '</select>' + (kind === 'pool' ? '<select class="adm-sel" id="ib-fd"><option value="">모든 전문분야</option>' + (window.PNS_POOL_FIELDS || []).map(function (f) { return '<option>' + esc(f[0]) + '</option>'; }).join('') + '</select><input class="adm-in" id="ib-q" type="search" placeholder="이름·세부분야·지역 찾기">' : '') + '<button class="adm-btn" type="button" id="ib-r">새로고침</button></div><div id="ib-l"><p class="adm-empty">불러오는 중…</p></div>');
    if (!(USER && (isAdmin() || USER.role === 'approver')) || API.mode !== 'live') { $('#ib-l').innerHTML = '<p class="adm-empty">' + (API.mode !== 'live' ? '로그인한 뒤에 볼 수 있습니다.' : '슈퍼관리자·승인 권한자만 볼 수 있습니다.') + '</p>'; return; }
    var L = [];
    function load() { api('inbox?kind=' + kind).then(function (d) { L = d.items || []; draw(); }).catch(function (e) { $('#ib-l').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; }); }
    function won(n) { return n ? Number(n).toLocaleString() + '원' : ''; }
    function detail(x) {
      if (kind === 'check') { var R = x.result || { items: [], c: {} }, MK = { ok: '✓ 충족', no: '✕ 부족', chk: '? 확인 필요' };
        var body = R.title + ' 자가진단 결과\n\n' + R.verdict + ' (충족 ' + R.c.ok + ' · 부족 ' + R.c.no + ' · 확인 필요 ' + R.c.chk + ')\n\n' + R.items.map(function (i) { return MK[i.s] + ' ' + i.n + '\n  ' + i.m; }).join('\n\n') + '\n\n※ 입력하신 답으로 만든 참고용 진단입니다. 실제 지정·인증은 공고와 심사로 정해집니다.\n\n사회적협동조합 사람과세상 031-894-5120 · www.pns.or.kr';
        return '<dl class="adm-dl"><dt>기업·담당자</dt><dd>' + esc(x.org) + (x.name ? ' · ' + esc(x.name) : '') + '</dd><dt>연락처</dt><dd>' + esc(x.phone) + ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></dd><dt>상담 희망</dt><dd>' + (x.consult ? '예' : '아니요') + '</dd><dt>결과지 메일</dt><dd>' + (x.mailed ? '자동으로 보냄' : '아직 안 보냄') + ' <a class="adm-btn sm pri" href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('[사람과세상] ' + R.title + ' 자가진단 결과') + '&body=' + encodeURIComponent('안녕하세요, ' + x.org + ' ' + (x.name || '') + '님.\n\n' + body) + '">결과 메일 쓰기</a></dd><dt>진단</dt><dd><b>' + esc(R.title) + '</b> — ' + esc(R.verdict) + '<ul class="ck-adm">' + R.items.map(function (i) { return '<li class="' + i.s + '"><b>' + MK[i.s] + ' ' + esc(i.n) + '</b> ' + esc(i.m) + '</li>'; }).join('') + '</ul></dd></dl>'; }
      if (kind === 'partner') return '<dl class="adm-dl"><dt>구분</dt><dd>' + esc(x.topic || '사업제휴') + '</dd>' + (x.interest ? '<dt>관심 분야</dt><dd>' + esc(x.interest) + '</dd>' : '') + '<dt>업체·기관</dt><dd>' + esc(x.org) + (x.lang === 'en' ? ' <span class="adm-chip off">영문 사이트</span>' : '') + '</dd><dt>담당자</dt><dd>' + esc(x.person) + '</dd><dt>연락처</dt><dd><a href="tel:' + esc(x.phone) + '">' + esc(x.phone) + '</a> · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></dd>' + (x.msg ? '<dt>메모</dt><dd>' + esc(x.msg).replace(/\n/g, '<br>') + '</dd>' : '') + '<dt>확인 메일</dt><dd>' + (x.mailed ? '자동으로 보냄' : '아직 안 보냄') + '</dd></dl>';
      if (kind === 'pool') return '<dl class="adm-dl"><dt>소속·직책</dt><dd>' + esc(x.org || '—') + (x.title ? ' · ' + esc(x.title) : '') + '</dd>' + (x.birth ? '<dt>생년월일</dt><dd>' + esc(x.birth) + '</dd>' : '') + (x.addr ? '<dt>주소</dt><dd>' + esc(x.addr) + '</dd>' : '') + '<dt>연락처</dt><dd>' + esc(x.phone) + ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></dd><dt>전문분야</dt><dd>' + (x.fields || []).map(function (f) { return '<b>' + esc(f.top) + '</b> — ' + f.subs.map(esc).join(', '); }).join('<br>') + '</dd><dt>활동 지역</dt><dd>' + esc((x.area || []).join(', ')) + '</dd><dt>경력·자격</dt><dd>' + esc(x.years) + (x.cert ? ' · ' + esc(x.cert) : '') + '</dd>' + ((x.exp || []).length ? '<dt>멘토링 경험</dt><dd>' + esc(x.exp.join(', ')) + '</dd>' : '') + (x.career ? '<dt>경력사항</dt><dd>' + esc(x.career).replace(/\n/g, '<br>') + '</dd>' : '') + (x.msg ? '<dt>하고 싶은 말</dt><dd>' + esc(x.msg).replace(/\n/g, '<br>') + '</dd>' : '') + ((x.edu || []).length ? '<dt>학력</dt><dd>' + x.edu.map(function (e) { return esc(e.filter(Boolean).join(' · ')); }).join('<br>') + '</dd>' : '') + ((x.certs || []).length ? '<dt>자격증</dt><dd>' + x.certs.map(function (e) { return esc(e.filter(Boolean).join(' · ')); }).join('<br>') + '</dd>' : '') + '<dt>이력서</dt><dd>' + (x.file ? '<button class="adm-btn sm" type="button" data-dl="' + esc(x.file.path) + '" data-nm="' + esc(x.file.name) + '">' + esc(x.file.name) + ' 내려받기</button>' : '—') + '</dd>' + ((x.proofs || []).length ? '<dt>증빙서류</dt><dd>' + x.proofs.map(function (f) { return '<button class="adm-btn sm" type="button" data-dl="' + esc(f.path) + '" data-nm="' + esc(f.name) + '">' + esc(f.name) + '</button>'; }).join(' ') + '</dd>' : '') + '<dt>동의</dt><dd>개인정보 필수 수집·이용·제3자 제공 ✓ · 선택 항목 ' + (x.agreeOpt ? '동의' : (x.agreeOpt === false ? '동의 안 함' : '—')) + (x.kosea ? ' · 진흥원 외부 전문가 참여 ✓' : '') + '</dd>' + (x.sign ? '<dt>서명</dt><dd><img class="pool-sign" data-sign="' + esc(x.sign.path) + '" alt="서명" height="48"></dd>' : '') + '<dt>서식 내려받기</dt><dd><button class="adm-btn sm" type="button" data-hwpx="reg" data-id="' + esc(x.id) + '">전문멘토 등록 양식 (한글)</button> <button class="adm-btn sm" type="button" data-hwpx="agree" data-id="' + esc(x.id) + '">내·외부 전문가 참여 동의서 (한글)</button>' + (x.sign ? '' : ' <small>서명이 없는 예전 신청이라 서명란은 비어 있습니다.</small>') + '</dd></dl>';
      if (kind === 'apply') return '<dl class="adm-dl"><dt>성별·출생</dt><dd>' + esc(x.gender) + ' · ' + esc(x.birth) + '년</dd><dt>연락처</dt><dd>' + esc(x.phone) + ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></dd><dt>주소</dt><dd>' + esc(x.addr) + '</dd><dt>학력</dt><dd>' + esc(x.edu) + (x.major ? ' (' + esc(x.major) + ')' : '') + '</dd><dt>주요 경력</dt><dd>' + ((x.careers || []).map(function (c) { return esc(c.org) + (c.term ? ' · ' + esc(c.term) : '') + (c.role ? ' — ' + esc(c.role) : ''); }).join('<br>') || '—') + '</dd>' + (x.msg ? '<dt>하고 싶은 말</dt><dd>' + esc(x.msg).replace(/\n/g, '<br>') + '</dd>' : '') + '<dt>이력서</dt><dd>' + (x.file ? '<button class="adm-btn sm" type="button" data-dl="' + esc(x.file.path) + '" data-nm="' + esc(x.file.name) + '">' + esc(x.file.name) + ' 내려받기</button>' : '—') + '</dd></dl>';
      return '<dl class="adm-dl"><dt>구분</dt><dd>' + esc(x.kind) + ' · ' + esc(x.plan || '') + ' · ' + esc(x.who || '') + '</dd>' + (x.rep ? '<dt>대표자</dt><dd>' + esc(x.rep) + '</dd>' : '') + '<dt>연락처</dt><dd>' + esc(x.phone) + ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></dd><dt>주소</dt><dd>' + esc(x.addr) + '</dd><dt>기부</dt><dd>' + (won(x.amount) || '') + (x.goods ? ' 물품: ' + esc(x.goods) : '') + '</dd>' + (x.cond ? '<dt>지정조건</dt><dd>' + esc(x.cond) + '</dd><dt>잔액처리</dt><dd>' + esc(x.rest || '—') + '</dd>' : '') + '<dt>영수증</dt><dd>' + (x.receipt ? '필요' : '불필요') + '</dd>' + (x.idMask ? '<dt>등록번호</dt><dd>' + esc(x.idMask) + ' <button class="adm-btn sm" type="button" data-idv="' + esc(x.id) + '">번호 보기</button></dd>' : '') + (x.idNote ? '<dt>등록번호</dt><dd>' + esc(x.idNote) + '</dd>' : '') + (x.msg ? '<dt>남긴 말</dt><dd>' + esc(x.msg) + '</dd>' : '') + '</dl>';
    }
    function draw() {
      var f = $('#ib-f').value, fd = kind === 'pool' ? $('#ib-fd').value : '', qq = kind === 'pool' ? $('#ib-q').value.trim() : '', R = L.filter(function (x) { return (!f || x.status === f) && (!fd || (x.fields || []).some(function (y) { return y.top === fd; })) && (!qq || JSON.stringify([x.name, x.org, x.fields, x.area, x.cert]).indexOf(qq) >= 0); });
      $('#ib-l').innerHTML = R.length ? R.map(function (x) {
        var sum = kind === 'partner' ? '[' + esc(x.topic || '사업제휴') + '] ' + (x.interest ? esc(x.interest) + ' · ' : '') + esc(x.person || '') + ' · ' + esc(x.phone || '') + (x.msg ? ' · ' + esc(String(x.msg).slice(0, 40)) : '') : kind === 'check' ? esc((x.result || {}).title || '') + ' · 부족 ' + (((x.result || {}).c || {}).no || 0) + ' · 확인 ' + (((x.result || {}).c || {}).chk || 0) + (x.consult ? ' · 상담 희망' : '') : kind === 'pool' ? esc((x.fields || []).map(function (y) { return y.top; }).join(' · ')) + ' · ' + esc(x.years || '') : kind === 'apply' ? esc(x.field) + ' · ' + esc(x.edu) : esc(x.kind) + ' · ' + (won(x.amount) || esc(x.goods || ''));
        return '<details class="adm-card" style="margin:0 0 10px"><summary style="cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="adm-chip ' + (x.status === 'new' ? 'live' : 'off') + '">' + (STS[x.status] || esc(x.status)) + '</span><b>' + esc(x.name) + '</b><span>' + sum + '</span><small style="margin-left:auto">' + esc(x.at) + '</small></summary>' + detail(x) +
          '<div class="adm-inline" style="gap:8px;flex-wrap:wrap;margin-top:10px"><select class="adm-sel" data-st="' + x.id + '">' + Object.keys(STS).map(function (k) { return '<option value="' + k + '"' + (k === x.status ? ' selected' : '') + '>' + STS[k] + '</option>'; }).join('') + '</select><input class="adm-in" style="flex:1;min-width:200px" data-memo="' + x.id + '" value="' + esc(x.memo || '') + '" placeholder="담당자 메모"><button class="adm-btn pri sm" type="button" data-sv="' + x.id + '">저장</button><button class="adm-btn sm del" type="button" data-del="' + x.id + '">지우기</button></div>' + (x.by ? '<p class="adm-empty" style="margin:6px 0 0">마지막 처리: ' + esc(x.by) + '</p>' : '') + '</details>';
      }).join('') : '<p class="adm-empty">접수된 ' + T + '이 없습니다.</p>';
      var unm = ['apply', 'pool', 'donate', 'partner'].indexOf(kind) >= 0 ? L.filter(function (x) { return x.mailed !== true && x.email; }) : [];
      if (unm.length) $('#ib-l').insertAdjacentHTML('afterbegin', '<div class="adm-card" style="margin:0 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>접수 확인 메일을 받지 못한 신청 <b>' + unm.length + '건</b> (' + unm.map(function (x) { return esc(x.name); }).join(', ') + ')</span><button class="adm-btn pri" type="button" id="ib-mail">확인 메일 보내기</button></div>');
      if ($('#ib-mail')) $('#ib-mail').onclick = function () {
        if (!confirm(unm.length + '명에게 접수 확인 메일을 보낼까요? (보내는 주소: pnscoop.admin@gmail.com)')) return;
        var bt = this; bt.disabled = true; bt.textContent = '보내는 중…';
        api('mail-backlog', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind }) }).then(function (d) { toast('확인 메일 ' + d.sent + '건 보냄' + (d.fail ? ' · 실패 ' + d.fail + '건' : '')); load(); }).catch(function (e) { bt.disabled = false; bt.textContent = '확인 메일 보내기'; toast(e.message); });
      };
      $$('[data-sv]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-sv'); b.disabled = true; api('inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, id: id, status: $('[data-st="' + id + '"]').value, memo: $('[data-memo="' + id + '"]').value }) }).then(function () { toast('저장했습니다.'); load(); }).catch(function (e) { b.disabled = false; toast(e.message); }); }; });
      $$('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm('이 접수 건과 첨부파일을 지울까요? 되돌릴 수 없습니다.')) return; api('inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, id: b.getAttribute('data-del'), del: true }) }).then(function () { toast('지웠습니다.'); load(); }).catch(function (e) { toast(e.message); }); }; });
      $$('[data-idv]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('donate-id', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: b.getAttribute('data-idv') }) }).then(function (d) { var f = function (v) { return v.length === 13 ? v.slice(0, 6) + '-' + v.slice(6) : v.length === 10 ? v.slice(0, 3) + '-' + v.slice(3, 5) + '-' + v.slice(5) : v; }; b.outerHTML = '<b>' + esc([d.idno ? f(d.idno) : '', d.corpno ? '법인 ' + f(d.corpno) : ''].filter(Boolean).join(' · ')) + '</b>'; }).catch(function (e) { b.disabled = false; toast(e.message); }); }; });
      var getFile = function (path) { return fetch('../api/inbox?file=' + encodeURIComponent(path), { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('파일을 불러오지 못했습니다 (' + r.status + ')'); return r.blob(); }); };
      $$('img[data-sign]').forEach(function (im) { getFile(im.getAttribute('data-sign')).then(function (bl) { im.src = URL.createObjectURL(bl); }).catch(function () { im.alt = '서명 불러오기 실패'; }); });
      $$('[data-hwpx]').forEach(function (b) { b.onclick = function () {
        var x = L.filter(function (y) { return y.id === b.getAttribute('data-id'); })[0], which = b.getAttribute('data-hwpx'); if (!x || !window.PNSHwpx) return;
        b.disabled = true; var old = b.textContent; b.textContent = '만드는 중…';
        (x.sign ? getFile(x.sign.path).then(function (bl) { return bl.arrayBuffer(); }) : Promise.resolve(null))
          .then(function (png) { return window.PNSHwpx[which](x, png); })
          .then(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = (which === 'reg' ? '2027_전문멘토등록양식_' : '서식7_내외부전문가참여동의서_') + x.name + '.hwpx'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 1000); })
          .catch(function (e) { toast(e.message); }).then(function () { b.disabled = false; b.textContent = old; });
      }; });
      $$('[data-dl]').forEach(function (b) { b.onclick = function () { fetch('../api/inbox?file=' + encodeURIComponent(b.getAttribute('data-dl')), { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('내려받기 실패 (' + r.status + ')'); return r.blob(); }).then(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = b.getAttribute('data-nm'); a.click(); }).catch(function (e) { toast(e.message); }); }; });
    }
    $('#ib-f').onchange = draw; $('#ib-r').onclick = load; if (kind === 'pool') { $('#ib-fd').onchange = draw; $('#ib-q').oninput = draw; }
    load();
  }

  /* ---------- 모집 알림 신청자 ---------- */
  function viewSubs() {
    var TOP = ['창업지원 모집', '성장지원 모집', '교육·행사', '채용', '소식지(뉴스레터)'];
    main('<h1>모집 알림 신청자</h1><p class="lead">홈페이지 <a href="../notify/" target="_blank">모집 알림 받기</a>에서 신청한 분들입니다. 공고를 올린 뒤 아래에서 주제를 골라 <b>받는 사람 주소를 복사</b>하고, 메일의 <b>숨은참조(BCC)</b>에 붙여 보내세요. 메일 끝에 "그만 받기: www.pns.or.kr/notify/#unsub"를 꼭 넣어 주세요.</p>' +
      '<div class="adm-bar"><select class="adm-sel" id="sb-t"><option value="">모든 주제</option>' + TOP.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select><button class="adm-btn pri" type="button" id="sb-copy">받는 사람 주소 복사 (BCC용)</button><button class="adm-btn" type="button" id="sb-mail">메일 쓰기 열기</button><label class="adm-inline" style="gap:6px;font-size:14px"><input type="checkbox" id="sb-off"> 그만 받은 분도 보기</label></div><div id="sb-l"><p class="adm-empty">불러오는 중…</p></div>');
    if (API.mode !== 'live' || !(isAdmin() || USER.role === 'approver')) { $('#sb-l').innerHTML = '<p class="adm-empty">' + (API.mode !== 'live' ? '로그인한 뒤에 볼 수 있습니다.' : '슈퍼관리자·관리자·승인 권한자만 볼 수 있습니다.') + '</p>'; return; }
    var L = [];
    function pick() { var t = $('#sb-t').value; return L.filter(function (x) { return x.status !== 'off' && (!t || (x.topics || []).indexOf(t) >= 0); }); }
    function draw() {
      var t = $('#sb-t').value, off = $('#sb-off').checked, R = L.filter(function (x) { return (off || x.status !== 'off') && (!t || (x.topics || []).indexOf(t) >= 0); });
      var on = L.filter(function (x) { return x.status !== 'off'; }).length;
      $('#sb-l').innerHTML = '<p class="adm-empty" style="margin:0 0 10px">받는 중 ' + on + '명 · 지금 고른 주제 ' + pick().length + '명</p>' + (R.length ? '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>이메일</th><th>이름·소속</th><th>받는 알림</th><th>신청일</th><th></th></tr></thead><tbody>' + R.map(function (x) {
        return '<tr' + (x.status === 'off' ? ' style="opacity:.5"' : '') + '><td class="t">' + esc(x.email) + (x.status === 'off' ? ' <span class="adm-chip off">그만 받음</span>' : '') + '</td><td>' + esc([x.name, x.org].filter(Boolean).join(' · ') || '—') + '</td><td><small>' + esc((x.topics || []).join(', ')) + '</small></td><td class="n"><small>' + esc(x.at) + '</small></td><td class="n"><button class="adm-btn sm del" type="button" data-del="' + x.id + '">지우기</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="adm-empty">아직 신청한 분이 없습니다.</p>');
      $$('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm('이 신청자를 명단에서 지울까요?')) return; api('inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'subscribe', id: b.getAttribute('data-del'), del: true }) }).then(function () { toast('지웠습니다.'); load(); }).catch(function (e) { toast(e.message); }); }; });
    }
    function load() { api('inbox?kind=subscribe').then(function (d) { L = d.items || []; draw(); }).catch(function (e) { $('#sb-l').innerHTML = '<p class="adm-empty">' + esc(e.message) + '</p>'; }); }
    $('#sb-t').onchange = draw; $('#sb-off').onchange = draw;
    $('#sb-copy').onclick = function () { var a = pick().map(function (x) { return x.email; }); if (!a.length) return toast('보낼 사람이 없습니다.'); (navigator.clipboard ? navigator.clipboard.writeText(a.join(', ')) : Promise.reject()).then(function () { toast(a.length + '명의 주소를 복사했습니다. 메일의 숨은참조(BCC)에 붙여 넣으세요.'); }).catch(function () { prompt('아래 주소를 복사하세요', a.join(', ')); }); };
    $('#sb-mail').onclick = function () { window.open('https://mail.daum.net/', '_blank', 'noopener'); };
    load();
  }

  /* ---------- 저장 대기 ---------- */
  function viewPending() {
    var P = API.pending;
    main('<h1>저장 대기</h1><p class="lead">아직 GitHub에 저장되지 않은 변경입니다. 지금은 미리보기 모드라 여기에 쌓이고, 4단계에서 [저장] 한 번으로 홈페이지에 반영됩니다.</p>' +
      (P.length ? '<div class="adm-bar">' + (API.mode === 'live' ? '<button class="adm-btn pri" type="button" id="p-save">지금 저장</button>' : '') + '<button class="adm-btn" type="button" id="p-export">변경 내용 내려받기(JSON)</button><button class="adm-btn del" type="button" id="p-clear">모두 버리기</button></div><div class="adm-scroll"><table class="adm-table"><thead><tr><th>내용</th><th>파일</th><th>시각</th></tr></thead><tbody>' + P.map(function (x) { return '<tr><td class="t">' + esc(x.label) + (x.kind === 'delete' ? ' <span class="adm-chip off">삭제</span>' : '') + '</td><td class="n"><small>' + esc(x.path) + '</small></td><td class="n">' + esc(x.at) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="adm-empty">저장 대기 중인 변경이 없습니다.</p>'));
    if (!P.length) return;
    if ($('#p-save')) $('#p-save').onclick = function () { API.commit('저장 대기 일괄 저장').then(viewPending); };
    $('#p-clear').onclick = function () { if (confirm('저장하지 않은 변경을 모두 버릴까요?')) { API.pending = []; cache = {}; $('#adm-pending-n').textContent = '0'; $('#adm-pending-n').classList.remove('on'); viewPending(); } };
    $('#p-export').onclick = function () {
      var out = P.filter(function (x) { return x.kind !== 'blob'; }).map(function (x) { return { path: x.path, kind: x.kind, data: x.data }; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })); a.download = 'pns-admin-changes-' + stamp() + '.json'; a.click();
    };
  }

  /* ---------- 시작 ---------- */
  $('#adm-logout').onclick = function () { if (API.mode === 'preview') toast('미리보기 모드에서는 로그아웃할 것이 없습니다.'); else fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' }).then(function () { location.reload(); }); };
  $('#adm-menu-btn').onclick = function () { $('#adm-nav').classList.toggle('open'); };
  window.addEventListener('beforeunload', function (e) { if (API.pending.length) { e.preventDefault(); e.returnValue = ''; } });
  ['dragover', 'drop'].forEach(function (t) { window.addEventListener(t, function (e) { if (!e.target.closest || !e.target.closest('.adm-drop, #adm-editor')) e.preventDefault(); }); });
  window.addEventListener('hashchange', route);
  var JOIN = (location.search.match(/[?&]join=([0-9a-f]{20,})/) || location.hash.match(/^#join\/([0-9a-f]{20,})$/) || [])[1];
  if (JOIN) { history.replaceState(null, '', location.pathname); joinFlow(JOIN); return; }
  var MSR = (location.hash.match(/^#ms=([a-z]+)$/) || [])[1];
  if (MSR) history.replaceState(null, '', location.pathname);
  /* Microsoft로 로그인하기 전에 보려던 메뉴로 돌아감 (팀즈의 '잔디 보관함' 탭 등) */
  else try { var MSB = sessionStorage.getItem('msBack'); sessionStorage.removeItem('msBack'); if (MSB && !location.hash && /^#[a-z]+$/.test(MSB)) history.replaceState(null, '', MSB); } catch (e) { }
  var NEEDLOGIN = false;
  Promise.all([
    api('me').then(function (d) { API.mode = 'live'; USER = d.user; if (d.media) MEDIA = d.media; }).catch(function (e) { if (/명단에 없는|로그인이 필요/.test(e.message)) { NEEDLOGIN = /pages\.dev$|pns\.or\.kr$/.test(location.hostname); if (/명단에 없는/.test(e.message)) toast(e.message); } }),
    getJSON(ROOT + 'data/banners.json').then(function (d) { window.BANNERS = d; }).catch(function () {}),
    getJSON(ROOT + 'data/videos.json').then(function (d) { window.PNS_VIDEOS = d; }).catch(function () {})
  ]).then(function () {
    $('#adm-user').textContent = API.mode === 'live' ? USER.name + ' (' + USER.email + ')' : '로그인 전';
    $('#adm-mode').textContent = API.mode === 'live' ? (USER.role === 'super' ? '슈퍼관리자' : USER.role === 'admin' ? '관리자' : USER.role === 'approver' ? '글쓰기·승인' : '글쓰기') : '미리보기 모드 · 저장 안 됨';
    $('#adm-mode').classList.toggle('live', API.mode === 'live');
    $$('#adm-nav a[data-r="staff"]').forEach(function (a) { a.hidden = API.mode === 'live' && !isAdmin(); });
    $$('#adm-nav a[data-r="templates"]').forEach(function (a) { a.hidden = API.mode === 'live' && USER.role === 'guest'; });
    $$('#adm-nav a[data-kpi]').forEach(function (a) { a.hidden = API.mode === 'live' && USER.role === 'guest'; });
    if (NEEDLOGIN && API.mode !== 'live') { if (MSR) msResult(MSR); else loginView(); return; }
    var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'adm-logout'; pb.textContent = '비밀번호 변경'; pb.onclick = pwChange; if (API.mode === 'live') $('#adm-logout').before(pb);
    route();
    refreshNew();
    setInterval(function () { cache = {}; refreshNew(); }, 5 * 60 * 1000);
  });
})();
