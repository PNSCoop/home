/* 월간 리포트 초안 만들기 (관리자 화면과 매달 자동 작업이 함께 씁니다)
   입력: 게시판 목록(notice, blog, press …의 posts), 대상 달 'YYYY-MM'
   결과: { m, status:'draft', ko:{title, summary, done:[], next:[], note}, en:{…같은 모양, 영문은 비워 둠} }
   숫자는 홈페이지에 실제로 올라온 글의 개수만 씁니다. */
(function (root) {
  function nextMonth(m) { var d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 7); }
  function lastDay(m) { var d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return d.toISOString().slice(0, 10); }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function build(B, m) {
    var y = +m.slice(0, 4), mo = +m.slice(5), nm = nextMonth(m), nF = nm + '-01', nT = lastDay(nm);
    var inM = function (p) { return String(p.d || '').slice(0, 7) === m; };
    var blog = (B.blog || []).filter(function (p) { return inM(p) && p.c === '활동'; });
    var press = (B.press || []).filter(function (p) { return inM(p) && p.c !== '뉴스레터'; });
    var news = (B.press || []).filter(function (p) { return inM(p) && p.c === '뉴스레터'; });
    var rec = (B.notice || []).filter(function (p) { return inM(p) && p.r && typeof p.r === 'object'; });
    var done = [];
    blog.forEach(function (p) { done.push({ kind: 'activity', d: p.d, t: clean(p.t), b: 'blog', id: p.id, th: p.th || '', on: true }); });
    rec.forEach(function (p) { done.push({ kind: 'call', d: p.d, t: clean(p.t), b: 'notice', id: p.id, on: true }); });
    press.forEach(function (p) { done.push({ kind: 'press', d: p.d, t: clean(p.t), b: 'press', id: p.id, on: true }); });
    news.forEach(function (p) { done.push({ kind: 'newsletter', d: p.d, t: clean(p.t), b: 'press', id: p.id, on: true }); });
    done.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    var next = (B.notice || []).filter(function (p) { return p.r && typeof p.r === 'object' && p.r.e && p.r.e >= nF && (!p.r.s || p.r.s <= nT); })
      .map(function (p) { return { kind: 'call', t: clean(p.t), when: (p.r.s || '') + '~' + p.r.e, b: 'notice', id: p.id, on: true }; });
    var S = [];
    if (blog.length) S.push('교육·행사 ' + blog.length + '건을 진행했습니다.');
    if (rec.length) S.push('모집 공고 ' + rec.length + '건을 냈습니다.');
    if (press.length) S.push('언론 보도는 ' + press.length + '건이었습니다.');
    var sum = y + '년 ' + mo + '월 사람과세상은 ' + (S.length ? S.join(' ') : '한 달 활동을 정리했습니다.');
    var mk = function () { return { title: '', summary: '', done: done.map(function (x) { return { t: '' }; }), next: next.map(function () { return { t: '' }; }), plan: [], note: '' }; };
    return {
      m: m, status: 'draft', made: new Date().toISOString(),
      ko: { title: y + '년 ' + mo + '월 사람과세상 리포트', summary: sum, done: done, next: next, plan: [], note: '' },
      en: mk()
    };
  }
  var api = { build: build, nextMonth: nextMonth, lastDay: lastDay };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PNSReport = api;
})(this);
