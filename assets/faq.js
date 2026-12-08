/* 자주 묻는 질문: 챗봇과 같은 질문·답 데이터(chatbot-data.js)를 페이지로 보여줍니다. 관리자 > 챗봇 상담 답변에서 고치면 여기도 함께 바뀝니다. */
(function () {
  var D = window.PNS_CHAT_DATA; if (!D) return;
  var list = document.getElementById('faq-list'), catsEl = document.getElementById('faq-cats'), q = document.getElementById('faq-q'), nEl = document.getElementById('faq-n');
  var cats = D.cats.filter(function (c) { return c.id !== 'etc'; }), items = D.items.filter(function (i) { return i.cat !== 'etc'; });
  var byId = {}; items.forEach(function (i) { byId[i.id] = i; });
  var cur = 'all', timer;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  function hay(i) { return i._h || (i._h = norm([i.q].concat(i.alt || [], i.kw || [], [i.a]).join(' '))); }
  catsEl.innerHTML = '<button type="button" data-c="all" class="on">전체 <small>' + items.length + '</small></button>' + cats.map(function (c) { var n = items.filter(function (i) { return i.cat === c.id; }).length; return '<button type="button" data-c="' + c.id + '">' + esc(c.label) + ' <small>' + n + '</small></button>'; }).join('');
  function draw() {
    var words = String(q.value || '').trim().split(/\s+/).filter(Boolean).map(norm);
    var R = items.filter(function (i) { return (cur === 'all' || i.cat === cur) && words.every(function (w) { return hay(i).indexOf(w) >= 0; }); });
    if (words.length) R.sort(function (a, b) { var s = function (i) { return words.reduce(function (t, w) { return t + (norm(i.q).indexOf(w) >= 0 ? 3 : 0) + ((i.kw || []).some(function (k) { return norm(k).indexOf(w) >= 0; }) ? 2 : 0); }, 0); }; return s(b) - s(a); });
    nEl.textContent = words.length ? R.length + '개 찾음' : '';
    var groups = cur === 'all' && !words.length ? cats : [null];
    list.innerHTML = R.length ? groups.map(function (c) {
      var G = c ? R.filter(function (i) { return i.cat === c.id; }) : R;
      if (!G.length) return '';
      return (c ? '<h2 class="faq-h">' + esc(c.label) + '</h2>' : '') + G.map(function (i) {
        var rel = (i.rel || []).map(function (r) { return byId[r]; }).filter(Boolean);
        return '<details class="faq-item" id="' + esc(i.id) + '"><summary><span class="faq-qm" aria-hidden="true">Q</span>' + esc(i.q) + '</summary><div class="faq-a">' + esc(i.a).replace(/\n/g, '<br>') +
          (i.src ? '<p class="faq-src">근거: ' + esc(i.src) + '</p>' : '') +
          (rel.length ? '<p class="faq-rel">함께 보면 좋은 질문: ' + rel.map(function (r) { return '<a href="#' + esc(r.id) + '">' + esc(r.q) + '</a>'; }).join(' · ') + '</p>' : '') + '</div></details>';
      }).join('');
    }).join('') : '<p class="faq-empty">찾는 질문이 없습니다. 다른 낱말로 찾아보거나 챗봇·전화로 물어봐 주세요.</p>';
  }
  catsEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-c]'); if (!b) return; cur = b.getAttribute('data-c'); catsEl.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { draw(); if (q.value.trim().length > 1 && window.pnsTrack) window.pnsTrack('faq-search', q.value.trim()); }, 400); });
  function openHash() { var id = decodeURIComponent(location.hash.slice(1)); if (!id || !byId[id]) return; if (!document.getElementById(id)) { cur = 'all'; q.value = ''; draw(); } var el = document.getElementById(id); if (el) { el.open = true; el.scrollIntoView({ block: 'center' }); } }
  addEventListener('hashchange', openHash);
  var p = new URLSearchParams(location.search); if (p.get('q')) q.value = p.get('q'); if (p.get('c') && byId && cats.some(function (c) { return c.id === p.get('c'); })) { cur = p.get('c'); catsEl.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-c') === cur); }); }
  draw(); openHash();
})();
