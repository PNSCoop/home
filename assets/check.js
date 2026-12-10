/* 사회적기업 자가진단: 예비사회적기업 지정 / 사회적기업 인증
   근거: 사회적기업 육성법 제8조·제9조, 시행령 제8~10조, 2026 사회적기업 인증·지정 교육자료(2026.8.), 2026년도 예비사회적기업 지정 공고.
   판정은 참고용이며, 실제 지정·인증은 공고와 심사로 정해집니다. 입력값은 [결과 받기]를 누를 때만 저장됩니다. */
(function () {
  var root = document.getElementById('ck'); if (!root) return;
  var ORG = [['company', '주식회사 등 상법상 회사'], ['coop', '협동조합(일반)'], ['scoop', '사회적협동조합'], ['civil', '민법상 법인(사단·재단)'], ['npo', '비영리민간단체'], ['other', '그 밖의 법률에 따른 법인'], ['sole', '개인사업자'], ['none', '아직 법인·조직이 없음']];
  var TYPE = [['job', '일자리제공형', '취약계층을 고용합니다'], ['svc', '사회서비스제공형', '취약계층에게 사회서비스를 제공합니다'], ['mix', '혼합형', '고용과 서비스 둘 다'], ['local', '지역사회공헌형', '지역 문제 해결·지역 조직 지원'], ['inno', '기타(창의·혁신)형', '비율로 재기 어려운 방식'], ['unk', '잘 모르겠어요', '']];
  var YN = [['y', '예'], ['n', '아니요'], ['u', '잘 모름']];
  /* 질문: id, 제목, 도움말, 종류(org|type|yn|num), 보일 조건(mode, 답) */
  var Q = {
    pre: [
      { id: 'org', t: '조직형태가 무엇인가요?', k: 'org' },
      { id: 'biz', t: '사업자등록증이 있고, 신청 직전 달에 영업활동(재화·서비스 판매)을 했나요?', h: '예비 지정은 신청 직전 달 영업활동을 봅니다. 매출이 아직 없으면 계약서 등 매출 예정 증빙을 냅니다.', k: 'yn' },
      { id: 'type', t: '어떤 방식으로 사회적 목적을 이루나요?', k: 'type' },
      { id: 'w', t: '유급근로자는 몇 명인가요? (대표자·가족·임원 빼고, 고용보험 가입자)', k: 'num', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'wv', t: '그중 취약계층 근로자는 몇 명인가요?', h: '저소득자, 고령자(55세 이상), 장애인, 경력단절여성, 북한이탈주민 등 법에서 정한 취약계층', k: 'num', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'sv', t: '서비스를 받는 사람 중 취약계층이 30% 이상인가요? (혼합형은 20% 이상)', h: '사회서비스제공형은 사회서비스 업종이어야 합니다.', k: 'yn', on: function (a) { return a.type === 'svc' || a.type === 'mix'; } },
      { id: 'lc', t: '아래 중 하나에 해당하나요?', h: '(가) 지역 취약계층 고용 또는 서비스 비율 20% 이상 · (나) 지역 사회문제 해결 관련 수입·지출 40% 이상 · (다) 지역의 사회적 목적 조직 지원 관련 수입·지출 40% 이상', k: 'yn', on: function (a) { return a.type === 'local'; } },
      { id: 'in', t: '사회문제와 해결 방식, 영리기업과 다른 점을 사업계획서로 설명할 수 있나요?', k: 'yn', on: function (a) { return a.type === 'inno'; } },
      { id: 'aim', t: '정관에 사회적 목적이 적혀 있나요?', k: 'yn' },
      { id: 'profit', t: '정관에 "배분 가능한 이윤의 3분의 2 이상을 사회적 목적에 사용"과 해산 때 잔여재산 처리 조항이 있나요?', h: '상법상 회사 등에 필요합니다. 정관은 공증을 받아 냅니다.', k: 'yn', on: function (a) { return a.org === 'company' || a.org === 'coop'; } },
      { id: 'labor', t: '신청 직전 3개월 동안 근로계약서 작성, 최저임금, 4대보험 등 노동관계법을 지켰나요?', k: 'yn3', o: [['y', '예'], ['n', '아니요'], ['x', '근로자가 없어요']] },
      { id: 'edu', t: '대표자가 1년 안에 사회적기업 기본과정·노무·회계 교육을 들었나요?', h: '신청 때 이수증을 냅니다.', k: 'yn' }
    ],
    cert: [
      { id: 'org', t: '조직형태가 무엇인가요?', k: 'org' },
      { id: 'six', t: '신청 직전 6개월 동안 영업활동을 했나요?', h: '신설 법인은 6개월이 안 돼도 신청할 수 있습니다.', k: 'yn3', o: [['y', '예'], ['new', '신설 법인이라 6개월이 안 됐어요'], ['n', '아니요']] },
      { id: 'w', t: '신청 전월 말 기준 유급근로자는 몇 명인가요? (대표자·가족·임원 빼고, 고용보험 가입자)', h: '일자리제공형이면 6개월 평균 3명 이상이어야 합니다.', k: 'num' },
      { id: 'fire', t: '신청 직전 6개월 안에 해고 같은 고용조정이 있었나요?', k: 'yn' },
      { id: 'type', t: '어떤 방식으로 사회적 목적을 이루나요?', k: 'type' },
      { id: 'wv', t: '6개월 평균 취약계층 근로자는 몇 명인가요?', h: '일자리제공형 30% 이상, 혼합형 20% 이상', k: 'num', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'sv', t: '서비스를 받는 사람 중 취약계층이 30% 이상인가요? (혼합형은 20% 이상)', h: '사회서비스제공형은 사회서비스 업종이어야 합니다.', k: 'yn', on: function (a) { return a.type === 'svc' || a.type === 'mix'; } },
      { id: 'lc', t: '아래 중 하나에 해당하나요? (6개월 평균)', h: '(가) 지역 취약계층 고용 또는 서비스 비율 20% 이상 · (나) 지역 사회문제 해결 관련 수입·지출 40% 이상 · (다) 지역의 사회적 목적 조직 지원 관련 수입·지출 40% 이상', k: 'yn', on: function (a) { return a.type === 'local'; } },
      { id: 'svi', t: '사회적가치지표(SVI) 측정을 신청하고 증빙을 준비할 수 있나요?', h: '기타(창의·혁신)형 인증은 SVI 측정이 필수입니다.', k: 'yn', on: function (a) { return a.type === 'inno'; } },
      { id: 'gov1', t: '정관에 근로자·서비스 수혜자 등 이해관계자가 의사결정에 참여한다는 근거가 있나요?', k: 'yn' },
      { id: 'gov2', t: '최근 6개월 안에 대표·근로자대표·외부 이해관계자가 모두 참석한 이사회(또는 운영위원회)를 열고 회의록을 남겼나요?', k: 'yn' },
      { id: 'gov3', t: '대표와 그 가족 등 특수관계인이 이사회의 절반을 넘나요?', k: 'yn' },
      { id: 'pay', t: '신청 직전 6개월 노무비(인건비 합계)는 얼마인가요? (만원)', k: 'num' },
      { id: 'rev', t: '같은 6개월 영업활동 수입(매출)은 얼마인가요? (만원)', h: '영업활동 수입이 노무비의 50% 이상이어야 합니다.', k: 'num' },
      { id: 'cap', t: '완전자본잠식 상태인가요?', k: 'yn' },
      { id: 'art', t: '정관에 인증 필수 10개 조항(목적·사업내용·명칭·사무소·지배구조·수익배분·출자·종사자·해산·그 밖의 사항)이 있고 공증을 받았나요?', h: '사회적협동조합·민법상 법인·비영리민간단체는 승인·허가 공문을 함께 냅니다.', k: 'yn' },
      { id: 'profit', t: '정관에 "배분 가능한 이윤의 3분의 2 이상을 사회적 목적에 사용" 조항이 있나요?', k: 'yn', on: function (a) { return a.org === 'company' || a.org === 'coop'; } }
    ]
  };
  var mode = 'pre', A = { pre: {}, cert: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opts(q) { return q.k === 'org' ? ORG : q.k === 'type' ? TYPE : q.k === 'yn3' ? q.o : YN; }
  function draw() {
    var a = A[mode], list = Q[mode].filter(function (q) { return !q.on || q.on(a); }), done = 0;
    list.forEach(function (q) { if (a[q.id] !== undefined && a[q.id] !== '') done++; });
    root.querySelector('.ck-tabs').innerHTML = [['pre', '예비사회적기업 지정'], ['cert', '사회적기업 인증']].map(function (x) { return '<button type="button" data-m="' + x[0] + '"' + (mode === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + ' 자가진단</button>'; }).join('');
    root.querySelector('.ck-bar i').style.width = Math.round(done / list.length * 100) + '%';
    root.querySelector('.ck-bar span').textContent = done + ' / ' + list.length;
    root.querySelector('.ck-q').innerHTML = list.map(function (q, i) {
      var v = a[q.id], body;
      if (q.k === 'num') body = '<input type="number" inputmode="numeric" min="0" data-q="' + q.id + '" value="' + (v === undefined ? '' : esc(v)) + '" placeholder="숫자로">';
      else body = '<div class="ck-opts' + (q.k === 'type' || q.k === 'org' ? ' wide' : '') + '">' + opts(q).map(function (o) { return '<label' + (v === o[0] ? ' class="on"' : '') + '><input type="radio" name="' + mode + '_' + q.id + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + ' data-q="' + q.id + '"><span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span></label>'; }).join('') + '</div>';
      return '<div class="ck-item' + (v !== undefined && v !== '' ? ' done' : '') + '"><p class="ck-t"><b>' + (i + 1) + '</b>' + esc(q.t) + '</p>' + (q.h ? '<p class="ck-h">' + esc(q.h) + '</p>' : '') + body + '</div>';
    }).join('');
    root.querySelector('#ck-go').disabled = done < list.length;
    root.querySelector('#ck-go').textContent = done < list.length ? '남은 질문 ' + (list.length - done) + '개' : '결과 보기';
  }
  function judge() {
    var a = A[mode], R = [], add = function (name, st, msg) { R.push({ n: name, s: st, m: msg }); };
    var orgOK = ['company', 'coop', 'scoop', 'civil', 'npo', 'other'].indexOf(a.org) >= 0;
    add('조직형태', orgOK ? 'ok' : 'no', orgOK ? '법에서 정한 조직형태입니다.' : (a.org === 'sole' ? '개인사업자는 신청할 수 없습니다. 법인(주식회사·협동조합 등) 설립이 먼저입니다.' : '법인·조합 등 조직을 먼저 갖춰야 합니다. ' + (mode === 'pre' ? '예비 지정은 공고일이 속한 달에 조직형태를 갖추면 됩니다.' : '')));
    var w = +a.w || 0, wv = +a.wv || 0, r = w ? wv / w : 0, t = a.type, tn = (TYPE.filter(function (x) { return x[0] === t; })[0] || [])[1];
    if (mode === 'pre') add('영업활동', a.biz === 'y' ? 'ok' : a.biz === 'n' ? 'no' : 'chk', a.biz === 'y' ? '사업자등록과 직전 달 영업활동이 있습니다.' : '사업자등록증과 신청 직전 달 영업활동이 필요합니다. 매출이 아직 없으면 계약서 등 매출 예정 증빙을 준비하세요.');
    else add('영업활동', a.six === 'y' ? 'ok' : a.six === 'new' ? 'chk' : 'no', a.six === 'y' ? '신청 직전 6개월 영업활동이 있습니다.' : a.six === 'new' ? '신설 법인은 6개월이 안 돼도 신청할 수 있습니다. 있는 기간의 실적으로 요건을 봅니다.' : '신청 직전 6개월 영업활동 실적이 필요합니다.');
    if (mode === 'cert') {
      add('유급근로자', w >= 1 && a.fire !== 'y' ? 'ok' : 'no', w < 1 ? '신청 전월 말 기준 유급근로자가 1명 이상 있어야 합니다.' : a.fire === 'y' ? '신청 직전 6개월 안에 해고 등 고용조정이 없어야 합니다.' : '유급근로자 ' + w + '명, 고용조정 없음.');
    }
    var ts = 'chk', tm = '';
    if (t === 'job') { var need = mode === 'cert' ? 3 : 1; ts = w >= need && r >= 0.3 ? 'ok' : 'no'; tm = '근로자 ' + w + '명 중 취약계층 ' + wv + '명(' + Math.round(r * 100) + '%). 기준: 취약계층 30% 이상, 근로자 ' + need + '명 이상' + (mode === 'cert' ? '(6개월 평균)' : '') + ', 주 15시간 이상·최저임금 이상·기간의 정함이 없는 계약.'; }
    else if (t === 'svc') { ts = a.sv === 'y' ? 'ok' : a.sv === 'n' ? 'no' : 'chk'; tm = '사회서비스 업종이고 서비스 수혜자 중 취약계층이 30% 이상이어야 합니다.'; }
    else if (t === 'mix') { ts = r >= 0.2 && a.sv === 'y' ? 'ok' : (a.sv === 'u' ? 'chk' : 'no'); tm = '근로자 중 취약계층 ' + Math.round(r * 100) + '%. 기준: 근로자 중 취약계층 20% 이상이면서 수혜자 중 취약계층 20% 이상.'; }
    else if (t === 'local') { ts = a.lc === 'y' ? 'ok' : a.lc === 'n' ? 'no' : 'chk'; tm = '(가)(나)(다) 중 하나를 충족해야 합니다.'; }
    else if (t === 'inno') { var x = mode === 'cert' ? a.svi : a.in; ts = x === 'y' ? 'chk' : 'no'; tm = mode === 'cert' ? '비율로 재기 어려운 방식은 SVI 측정(14개 중 5개 지표 50점)과 해결 방식 설명으로 심사합니다. 사전 상담을 권합니다.' : '사업계획서로 소셜미션과 해결 방식, 영리기업과의 차별성을 보여줘야 합니다. 사전 상담을 권합니다.'; }
    else tm = '사회적 목적 유형을 먼저 정해야 합니다. 상담으로 맞는 유형을 찾아보세요.';
    add('사회적 목적' + (tn && t !== 'unk' ? ' (' + tn + ')' : ''), ts, tm);
    if (mode === 'pre') {
      add('정관의 사회적 목적', a.aim === 'y' ? 'ok' : a.aim === 'n' ? 'no' : 'chk', a.aim === 'y' ? '정관에 사회적 목적이 있습니다.' : '정관에 사회적 목적을 명시해야 합니다(목적, 수익배분·재투자, 해산·청산 조항).');
    } else {
      var g = a.gov1 === 'y' && a.gov2 === 'y' && a.gov3 === 'n';
      add('의사결정구조', g ? 'ok' : (a.gov1 === 'u' || a.gov2 === 'u' || a.gov3 === 'u') ? 'chk' : 'no', g ? '이해관계자 참여 근거와 이사회 운영 실적이 있습니다.' : '정관에 이해관계자 참여 근거를 두고, 실적기간 6개월 안에 대표·근로자대표·외부 이해관계자 3명이 모두 참석한 이사회를 1번 이상 열어야 합니다. 특수관계인이 이사회의 50%를 넘으면 안 됩니다.');
      var pay = +a.pay || 0, rev = +a.rev || 0;
      add('영업활동 수입', pay && rev >= pay * 0.5 && a.cap !== 'y' ? 'ok' : (!pay ? 'chk' : 'no'), (pay ? '노무비 ' + pay.toLocaleString() + '만원의 50%는 ' + Math.ceil(pay * 0.5).toLocaleString() + '만원, 수입은 ' + rev.toLocaleString() + '만원입니다. ' : '') + '6개월 영업활동 수입이 노무비의 50% 이상이어야 하고, 완전자본잠식이 아니어야 합니다.' + (a.cap === 'y' ? ' 지금은 완전자본잠식 상태라 요건을 갖추지 못합니다.' : ''));
      add('정관', a.art === 'y' ? 'ok' : a.art === 'n' ? 'no' : 'chk', a.art === 'y' ? '필수 조항과 공증을 갖췄습니다.' : '인증 필수 10개 조항을 넣고 공증을 받아야 합니다.');
    }
    if (a.org === 'company' || a.org === 'coop') add('이윤 재투자', a.profit === 'y' ? 'ok' : a.profit === 'n' ? 'no' : 'chk', a.profit === 'y' ? '이윤 3분의 2 재투자 조항이 있습니다.' : '배분 가능한 이윤의 3분의 2 이상을 사회적 목적에 쓴다는 조항(해산 때 잔여재산 처리 포함)을 정관에 넣어야 합니다.' + (a.org === 'coop' ? ' 일반 협동조합은 해당 여부를 공고에서 확인하세요.' : ''));
    if (a.org === 'scoop') add('이윤 재투자', 'ok', '사회적협동조합은 이 요건을 갖춘 것으로 봅니다.');
    if (mode === 'pre') {
      add('노동관계법 준수', a.labor === 'y' || a.labor === 'x' ? 'ok' : a.labor === 'n' ? 'no' : 'chk', a.labor === 'x' ? '근로자가 없으면 해당하지 않습니다. 고용하게 되면 근로계약서·최저임금·4대보험을 지켜야 합니다.' : '신청 직전 3개월 동안 근로기준법·최저임금법 등을 지켜야 합니다.');
      add('대표자 교육 이수', a.edu === 'y' ? 'ok' : 'chk', a.edu === 'y' ? '1년 안의 이수증을 준비하세요.' : '사회적기업 기본과정·노무·회계 교육 이수증(1년 이내)이 필요합니다. 신청 전에 들으면 됩니다.');
    }
    return R;
  }
  var last = null;
  function result() {
    var R = judge(), c = { ok: 0, no: 0, chk: 0 }; R.forEach(function (x) { c[x.s]++; });
    var title = mode === 'pre' ? '예비사회적기업 지정' : '사회적기업 인증';
    var verdict = c.no ? '부족한 요건 ' + c.no + '개를 먼저 갖춰야 합니다.' : c.chk ? '대부분 갖췄고, ' + c.chk + '개는 확인이 필요합니다.' : '자가진단으로는 신청 요건을 갖춘 것으로 보입니다.';
    last = { mode: mode, title: title, verdict: verdict, c: c, items: R, answers: JSON.parse(JSON.stringify(A[mode])) };
    var box = root.querySelector('.ck-res');
    box.hidden = false;
    box.innerHTML = '<div class="ck-sum ' + (c.no ? 'no' : c.chk ? 'chk' : 'ok') + '"><span>' + esc(title) + ' 자가진단 결과</span><b>' + esc(verdict) + '</b><div class="ck-cnt"><i class="ok">충족 ' + c.ok + '</i><i class="no">부족 ' + c.no + '</i><i class="chk">확인 필요 ' + c.chk + '</i></div></div>' +
      '<ul class="ck-list">' + R.map(function (x) { return '<li class="' + x.s + '"><span class="ck-mk" aria-hidden="true">' + (x.s === 'ok' ? '✓' : x.s === 'no' ? '✕' : '?') + '</span><div><b>' + esc(x.n) + ' <em>' + (x.s === 'ok' ? '충족' : x.s === 'no' ? '부족' : '확인 필요') + '</em></b><p>' + esc(x.m) + '</p></div></li>'; }).join('') + '</ul>' +
      '<p class="ck-note">이 결과는 입력하신 답으로 만든 참고용 진단입니다. 실제 ' + esc(title) + '은 공고와 서류 검토·현장실사·심사로 정해지며, 지역(지자체)·부처 공고마다 세부 조건이 다를 수 있습니다. 근거: 사회적기업 육성법·시행령, 2026 사회적기업 인증·지정 교육자료, 2026년도 예비사회적기업 지정 공고.</p>' +
      '<form class="pf ck-send" data-form="check" data-done="결과를 접수했습니다." data-done-sub="적어 주신 이메일로 결과지를 보내 드립니다. 상담을 원하시면 담당자가 연락드립니다." novalidate>' +
      '<h3>결과지를 이메일로 받기</h3><p class="ck-h">기업명과 연락처를 남기시면 결과지를 보내 드리고, 부족한 요건을 어떻게 채울지 담당자가 상담해 드립니다.</p>' +
      '<div class="row"><label><span>기업명<span class="req">*</span></span><input type="text" name="org" required maxlength="80"></label><label><span>담당자 이름</span><input type="text" name="name" maxlength="40" autocomplete="name"></label></div>' +
      '<div class="row"><label><span>이메일<span class="req">*</span></span><input type="email" name="email" required maxlength="120" autocomplete="email"></label><label><span>연락처<span class="req">*</span></span><input type="tel" name="phone" required maxlength="30" autocomplete="tel" placeholder="010-0000-0000"></label></div>' +
      '<label class="ck-cb"><input type="checkbox" name="consult" value="y" checked> 담당자 상담을 원합니다</label>' +
      '<div class="agree"><b>개인정보 수집·이용 동의</b><ul><li>수집 항목: 기업명, 담당자 이름, 이메일, 연락처, 자가진단 답변과 결과</li><li>목적: 진단 결과 발송과 상담 안내</li><li>보유 기간: 진단일부터 1년 (그 전에 삭제를 요청하실 수 있습니다)</li><li>동의하지 않으실 수 있으나, 그 경우 결과지를 받으실 수 없습니다. 결과는 이 화면에서 인쇄·PDF 저장으로도 보관하실 수 있습니다.</li></ul><label><input type="checkbox" name="agree" value="y" required> 위 내용에 동의합니다</label></div>' +
      '<input type="hidden" name="result"><input type="hidden" name="t0"><div class="hp" aria-hidden="true"><label>웹사이트<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="btns" style="align-items:center"><button class="btn btn-main" type="submit">결과지 받기</button><button class="btn btn-line" type="button" onclick="window.print()">인쇄 · PDF 저장</button><p class="msg" role="status"></p></div></form>';
    box.querySelector('input[name=result]').value = JSON.stringify(last);
    if (window.PNSForms) window.PNSForms.bind(box.querySelector('form'));
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.pnsTrack) window.pnsTrack('check-done', title + ': 부족 ' + c.no + ' · 확인 ' + c.chk);
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); if (b) { mode = b.getAttribute('data-m'); root.querySelector('.ck-res').hidden = true; draw(); return; }
    if (e.target.id === 'ck-go') result();
    if (e.target.id === 'ck-reset') { A[mode] = {}; root.querySelector('.ck-res').hidden = true; draw(); }
  });
  root.addEventListener('change', function (e) {
    var q = e.target.getAttribute && e.target.getAttribute('data-q'); if (!q) return;
    A[mode][q] = e.target.value; root.querySelector('.ck-res').hidden = true; if (e.target.type !== 'number') draw();
  });
  root.addEventListener('input', function (e) { if (e.target.type === 'number' && e.target.getAttribute('data-q')) { A[mode][e.target.getAttribute('data-q')] = e.target.value; var c = e.target.closest('.ck-item'); if (c) c.classList.toggle('done', e.target.value !== ''); var a = A[mode], list = Q[mode].filter(function (q) { return !q.on || q.on(a); }), done = list.filter(function (q) { return a[q.id] !== undefined && a[q.id] !== ''; }).length; var g = root.querySelector('#ck-go'); g.disabled = done < list.length; g.textContent = done < list.length ? '남은 질문 ' + (list.length - done) + '개' : '결과 보기'; root.querySelector('.ck-bar i').style.width = Math.round(done / list.length * 100) + '%'; root.querySelector('.ck-bar span').textContent = done + ' / ' + list.length; } });
  var p = new URLSearchParams(location.search).get('t'); if (p === 'cert') mode = 'cert';
  draw();
})();
