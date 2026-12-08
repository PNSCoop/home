/* 사람과세상 지침 상담 챗봇 (서버·API 없이 브라우저에서만 동작)
   - 질문·답 데이터: assets/chatbot-data.js (window.PNS_CHAT_DATA)
   - 여는 버튼: class="js-chat" 를 가진 버튼/링크 아무거나 */
(function () {
  var DATA = window.PNS_CHAT_DATA || { items: [], cats: [] };
  var CONTACT = '창업지원팀 031-894-5122 · 대표전화 031-894-5120';
  var NOTE = '이 답변은 지침에 근거한 기초 안내이며 공식 판단이 아닙니다. 정확한 적용은 담당 기관이나 사람과세상에 확인해 주세요.';

  var css = '' +
    '.chat-panel{position:fixed;right:16px;bottom:16px;z-index:60;width:min(400px,calc(100vw - 32px));height:min(620px,calc(100dvh - 32px));display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.18);overflow:hidden}' +
    '.chat-panel[hidden]{display:none}' +
    '.chat-head{display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--sub);color:var(--on-sub)}' +
    '.chat-head b{flex:1;font-size:16px}.chat-head small{display:block;font-weight:400;opacity:.8;font-size:12px}' +
    '.chat-x{background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}' +
    '.chat-log{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px;background:var(--bg-2)}' +
    '.chat-msg{max-width:88%;padding:10px 13px;border-radius:10px;font-size:15px;line-height:1.6;white-space:pre-line}' +
    '.chat-msg.me{align-self:flex-end;background:var(--main);color:var(--on-main)}' +
    '.chat-msg.bot{align-self:flex-start;background:var(--bg);border:1px solid var(--line)}' +
    '.chat-src{display:block;margin-top:8px;font-size:12.5px;color:var(--ink-3)}' +
    '.chat-note{display:block;margin-top:8px;font-size:12px;color:var(--ink-3);border-top:1px dashed var(--line);padding-top:6px}' +
    '.chat-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:100%}' +
    '.chat-chips button{font:inherit;font-size:13.5px;padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;text-align:left}' +
    '.chat-chips button:hover{border-color:var(--main-ink);color:var(--main-ink)}' +
    '.chat-form{display:flex;gap:8px;padding:12px;border-top:1px solid var(--line);background:var(--bg)}' +
    '.chat-form input{flex:1;font:inherit;font-size:15px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}' +
    '.chat-form button{font:inherit;font-weight:600;padding:0 16px;border:0;border-radius:8px;background:var(--main);color:var(--on-main);cursor:pointer}' +
    '.chat-foot{padding:0 12px 10px;font-size:11.5px;color:var(--ink-3);background:var(--bg)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var panel = document.createElement('section');
  panel.className = 'chat-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '챗봇 상담');
  panel.innerHTML =
    '<div class="chat-head"><b>상담 도우미<small>인증·지정, SVI, 창업지원·성장패키지 회계, 기관·후원·채용 안내</small></b>' +
    '<button class="chat-x" type="button" aria-label="닫기">×</button></div>' +
    '<div class="chat-log" aria-live="polite"></div>' +
    '<form class="chat-form"><input type="text" placeholder="궁금한 점을 입력하세요" aria-label="질문" maxlength="200" autocomplete="off"><button type="submit">질문</button></form>' +
    '<div class="chat-foot">기초 안내용입니다. 입력하신 내용은 저장되거나 전송되지 않습니다.</div>';
  document.body.appendChild(panel);
  var log = panel.querySelector('.chat-log'), form = panel.querySelector('form'), input = form.querySelector('input');

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function say(text, who) { var m = el('div', 'chat-msg ' + who, text); log.appendChild(m); scroll(); return m; }
  function chips(list) {
    if (!list.length) return;
    var c = el('div', 'chat-chips');
    list.forEach(function (it) {
      var b = el('button', null, it.label); b.type = 'button';
      b.addEventListener('click', it.run); c.appendChild(b);
    });
    log.appendChild(c); scroll();
  }

  /* 검색: 공백 제거 후 2글자 단위로 쪼개 겹치는 정도를 셉니다 (한국어 조사·띄어쓰기에 강함) */
  function norm(s) { return (s || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); }
  function grams(s) { s = norm(s); var g = {}; if (s.length < 2) { if (s) g[s] = 1; return g; } for (var i = 0; i < s.length - 1; i++) g[s.substr(i, 2)] = 1; return g; }
  DATA.items.forEach(function (it) {
    it._q = grams([it.q].concat(it.alt || []).join(' ') + ' ' + (it.kw || []).join(' '));
    it._a = grams(it.a);
  });
  function search(q) {
    var g = grams(q), keys = Object.keys(g); if (!keys.length) return [];
    return DATA.items.map(function (it) {
      var hq = 0, ha = 0;
      keys.forEach(function (k) { if (it._q[k]) hq++; if (it._a[k]) ha++; });
      return { it: it, s: (hq * 2 + ha * 0.5) / keys.length };
    }).filter(function (r) { return r.s >= 0.6; }).sort(function (a, b) { return b.s - a.s; });
  }

  function answer(it) {
    var m = say(it.a, 'bot');
    if (it.src) m.appendChild(el('span', 'chat-src', '근거: ' + it.src));
    m.appendChild(el('span', 'chat-note', NOTE + ' 담당자 상담: ' + CONTACT)); scroll();
    var rel = (it.rel || []).map(function (id) { return byId[id]; }).filter(Boolean);
    chips(rel.map(function (r) { return { label: r.q, run: function () { ask(r.q, r); } }; }));
  }
  var byId = {}; DATA.items.forEach(function (it) { byId[it.id] = it; });

  function ask(q, pick) {
    say(q, 'me');
    if (pick) { try { if (window.pnsTrack) window.pnsTrack('chat', pick.q); } catch (e) {} return answer(pick); }
    var res = search(q);
    try { if (window.pnsTrack) window.pnsTrack(res.length ? 'chat' : 'chat-miss', res.length ? res[0].it.q : q); } catch (e) {}
    if (!res.length) {
      say('찾는 내용과 맞는 안내를 아직 찾지 못했어요. 다른 낱말로 다시 물어보시거나, 아래 분야를 골라 보세요.\n담당자와 직접 상담: ' + CONTACT, 'bot');
      return menu();
    }
    answer(res[0].it);
    var shown = (res[0].it.rel || []).concat(res[0].it.id);
    var more = res.slice(1).filter(function (r) { return shown.indexOf(r.it.id) < 0; }).slice(0, 3).map(function (r) { return { label: r.it.q, run: function () { ask(r.it.q, r.it); } }; });
    if (more.length) { log.appendChild(el('div', 'chat-src', '이런 질문도 있어요')); chips(more); }
  }

  function menu() {
    chips((DATA.cats || []).map(function (c) {
      return { label: c.label, run: function () {
        say(c.label, 'me');
        var list = DATA.items.filter(function (it) { return it.cat === c.id; }).slice(0, 8);
        say(list.length ? c.intro || '자주 묻는 질문이에요.' : '이 분야 안내는 준비 중입니다.\n' + CONTACT, 'bot');
        chips(list.map(function (it) { return { label: it.q, run: function () { ask(it.q, it); } }; }));
      } };
    }));
  }

  var started = false, opener = null;
  function open(e) {
    if (e) e.preventDefault();
    opener = document.activeElement;
    panel.hidden = false;
    if (!started) {
      started = true;
      say('안녕하세요, 사람과세상 상담 도우미입니다.\n사회적기업 인증·지정, SVI, 창업지원사업·성장패키지 회계, 기관 이용·후원·채용까지 궁금한 점을 입력하시거나 분야를 골라 주세요.', 'bot');
      menu();
    }
    input.focus();
  }
  function close() { panel.hidden = true; if (opener && opener.focus) opener.focus(); }
  panel.querySelector('.chat-x').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value.trim(); if (!q) return; input.value = ''; ask(q); });
  document.querySelectorAll('.js-chat').forEach(function (b) {
    b.addEventListener('click', function (e) {
      var d = b.closest('details'); if (d) d.open = false;
      open(e);
    });
  });
  if (location.hash === '#chat') open();
})();
