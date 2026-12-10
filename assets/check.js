/* 사회적기업 자가진단: 예비사회적기업 지정 / 사회적기업 인증
   근거: 사회적기업 육성법 제8조·제9조, 시행령 제8~10조, 2026 사회적기업 인증·지정 교육자료(2026.8.), 2026년도 예비사회적기업 지정 공고.
   판정은 참고용이며, 실제 지정·인증은 공고와 심사로 정해집니다. 입력값은 [결과 받기]를 누를 때만 저장됩니다. */
(function () {
  var root = document.getElementById('ck'); if (!root) return;
  var ORG = [['company', '주식회사·유한회사', '사업자등록증에 ‘법인’으로 나와요'], ['coop', '협동조합', ''], ['scoop', '사회적협동조합', ''], ['civil', '사단법인·재단법인', ''], ['npo', '비영리 단체', '고유번호증이 있어요'], ['sole', '개인사업자', '대표 이름으로 사업자등록'], ['none', '아직 사업자등록 전이에요', ''], ['unk', '잘 모르겠어요', '']];
  var TYPE = [['job', '어려운 분들을 직원으로 고용해요', '장애인, 어르신, 저소득층, 경력단절 여성 등'], ['svc', '어려운 분들께 돌봄·교육·복지 서비스를 해요', '서비스를 받는 사람이 어려운 분들'], ['mix', '위 두 가지를 모두 해요', ''], ['local', '우리 동네·지역의 문제를 풀어요', '지역 주민·지역 단체를 돕는 일'], ['inno', '환경·문화 등 다른 방식으로 사회 문제를 풀어요', ''], ['unk', '아직 정하지 못했어요', '']];
  var YN = [['y', '예'], ['n', '아니요'], ['u', '잘 모르겠어요']];
  var WHO = '이런 분들이 해당돼요: 저소득층, 만 55세 이상 어르신, 장애인, 경력단절 여성, 북한이탈주민, 결혼이주민, 청년·고령 장기실업자 등';
  /* 질문: id, 질문, 쉬운 설명, 종류(org|type|yn|yn3|num), 보일 조건 */
  var Q = {
    pre: [
      { id: 'org', t: '지금 회사(단체)는 어떤 형태인가요?', h: '개인사업자는 신청할 수 없어요. 법인이나 협동조합 같은 형태가 필요해요.', k: 'org' },
      { id: 'biz', t: '지난달에 물건이나 서비스를 팔았나요?', h: '매출이 아직 없어도 괜찮아요. 계약서처럼 곧 팔 거라는 증빙이 있으면 돼요.', k: 'yn3', o: [['y', '네, 팔았어요'], ['soon', '아직이지만 계약·주문이 있어요'], ['n', '아직 없어요']] },
      { id: 'type', t: '회사가 하는 일로 어떤 사회 문제를 풀고 있나요?', h: '가장 가까운 것 하나를 골라 주세요.', k: 'type' },
      { id: 'w', t: '직원은 몇 명인가요?', h: '4대보험에 가입한 직원만 세요. 대표님, 대표님 가족, 임원은 빼요.', k: 'num', u: '명', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'wv', t: '그중 일하기 어려운 분들은 몇 명인가요?', h: WHO, k: 'num', u: '명', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'sv', t: '서비스를 받는 분 10명 중 3명 이상이 어려운 형편인가요?', h: WHO + (' · 돌봄·교육·복지·보건·문화 같은 사회서비스여야 해요.'), k: 'yn', on: function (a) { return a.type === 'svc' || a.type === 'mix'; } },
      { id: 'lc', t: '아래 중 하나라도 해당하나요?', h: '① 직원이나 이용자 5명 중 1명 이상이 우리 지역의 어려운 분들 ② 매출·지출의 40% 이상이 지역 문제를 푸는 데 쓰여요 ③ 매출·지출의 40% 이상이 지역의 다른 사회적 조직을 돕는 데 쓰여요', k: 'yn', on: function (a) { return a.type === 'local'; } },
      { id: 'in', t: '어떤 사회 문제를 어떻게 푸는지, 보통 회사와 무엇이 다른지 설명할 수 있나요?', k: 'yn', on: function (a) { return a.type === 'inno'; } },
      { id: 'aim', t: '정관에 “사회 문제를 풀려고 만든 회사”라는 내용이 있나요?', h: '정관은 법인을 만들 때 낸 회사 규칙 문서예요. 맨 앞 ‘목적’ 조항에 보통 들어가요.', k: 'yn3', o: [['y', '있어요'], ['n', '없어요'], ['u', '정관을 잘 몰라요']] },
      { id: 'profit', t: '번 돈(이익)의 3분의 2 이상을 직원 처우나 지역사회에 다시 쓰기로 정관에 정해 두었나요?', h: '주주에게 이익을 다 나눠 갖지 않고, 대부분 좋은 일에 다시 쓴다는 약속이에요. 회사를 닫을 때 남은 재산을 어떻게 할지도 함께 적어요.', k: 'yn3', o: [['y', '정해 두었어요'], ['n', '아직이에요'], ['u', '잘 모르겠어요']], on: function (a) { return a.org === 'company' || a.org === 'coop' || a.org === 'unk'; } },
      { id: 'labor', t: '직원과 근로계약서를 쓰고, 최저임금 이상을 주고, 4대보험에 가입했나요?', h: '신청 전 3개월 동안 지켜야 해요.', k: 'yn3', o: [['y', '네'], ['n', '못 지킨 게 있어요'], ['x', '직원이 없어요'], ['u', '잘 모르겠어요']] },
      { id: 'edu', t: '대표님이 지난 1년 안에 사회적기업 기초 교육을 들었나요?', h: '기본과정·노무·회계 교육이에요. 신청할 때 수료증을 내요. 사람과세상 교육으로도 들을 수 있어요.', k: 'yn3', o: [['y', '들었어요'], ['n', '아직이에요']] }
    ],
    cert: [
      { id: 'org', t: '지금 회사(단체)는 어떤 형태인가요?', h: '개인사업자는 신청할 수 없어요.', k: 'org' },
      { id: 'six', t: '최근 6개월 동안 꾸준히 물건이나 서비스를 팔았나요?', k: 'yn3', o: [['y', '네'], ['new', '회사를 만든 지 6개월이 안 됐어요'], ['n', '아니요']] },
      { id: 'w', t: '직원은 몇 명인가요?', h: '4대보험에 가입한 직원만 세요. 대표님, 대표님 가족, 임원은 빼요.', k: 'num', u: '명' },
      { id: 'fire', t: '최근 6개월 안에 회사 사정으로 직원을 내보낸(해고한) 적이 있나요?', k: 'yn' },
      { id: 'type', t: '회사가 하는 일로 어떤 사회 문제를 풀고 있나요?', h: '가장 가까운 것 하나를 골라 주세요.', k: 'type' },
      { id: 'wv', t: '직원 중 일하기 어려운 분들은 몇 명인가요?', h: WHO + ' · 최근 6개월 평균으로 생각해 주세요.', k: 'num', u: '명', on: function (a) { return a.type === 'job' || a.type === 'mix'; } },
      { id: 'sv', t: '서비스를 받는 분 10명 중 3명 이상이 어려운 형편인가요?', h: WHO + ' · 돌봄·교육·복지·보건·문화 같은 사회서비스여야 해요.', k: 'yn', on: function (a) { return a.type === 'svc' || a.type === 'mix'; } },
      { id: 'lc', t: '아래 중 하나라도 해당하나요?', h: '① 직원이나 이용자 5명 중 1명 이상이 우리 지역의 어려운 분들 ② 매출·지출의 40% 이상이 지역 문제를 푸는 데 쓰여요 ③ 매출·지출의 40% 이상이 지역의 다른 사회적 조직을 돕는 데 쓰여요', k: 'yn', on: function (a) { return a.type === 'local'; } },
      { id: 'svi', t: '회사의 사회적 성과를 정부 지표(SVI)로 측정받을 준비가 되어 있나요?', h: '이 유형은 SVI 측정이 꼭 필요해요. 사람과세상이 도와드릴 수 있어요.', k: 'yn', on: function (a) { return a.type === 'inno'; } },
      { id: 'gov1', t: '정관에 “직원과 고객도 회사 결정에 참여한다”는 내용이 있나요?', h: '정관은 회사 규칙 문서예요.', k: 'yn3', o: [['y', '있어요'], ['n', '없어요'], ['u', '잘 모르겠어요']] },
      { id: 'gov2', t: '최근 6개월 안에 대표님, 직원 대표, 외부 사람(고객·주민 등)이 함께 참석한 이사회를 열고 회의록을 남겼나요?', k: 'yn' },
      { id: 'gov3', t: '이사회 사람 중 절반 넘게가 대표님 가족인가요?', k: 'yn' },
      { id: 'money', t: '최근 6개월 매출이, 같은 기간 직원 월급 합계의 절반 이상인가요?', h: '예: 6개월 월급 합계가 3,000만원이면 매출이 1,500만원 이상이면 돼요.', k: 'yn' },
      { id: 'cap', t: '회사 빚이 재산보다 많아 자본금이 모두 바닥난 상태인가요?', h: '‘완전자본잠식’이라고 해요. 재무제표를 보거나 세무사에게 물어보면 알 수 있어요.', k: 'yn' },
      { id: 'art', t: '정관을 사회적기업 인증용으로 정리하고 공증을 받았나요?', h: '인증에는 정관에 꼭 있어야 하는 조항이 10개 있어요. 공증사무소에서 확인을 받아요.', k: 'yn3', o: [['y', '받았어요'], ['n', '아직이에요'], ['u', '잘 모르겠어요']] },
      { id: 'profit', t: '번 돈(이익)의 3분의 2 이상을 직원 처우나 지역사회에 다시 쓰기로 정관에 정해 두었나요?', h: '주주에게 이익을 다 나눠 갖지 않고, 대부분 좋은 일에 다시 쓴다는 약속이에요.', k: 'yn3', o: [['y', '정해 두었어요'], ['n', '아직이에요'], ['u', '잘 모르겠어요']], on: function (a) { return a.org === 'company' || a.org === 'coop' || a.org === 'unk'; } }
    ]
  };
  var mode = 'pre', A = { pre: {}, cert: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opts(q) { return q.k === 'org' ? ORG : q.k === 'type' ? TYPE : q.k === 'yn3' ? q.o : YN; }
  function draw() {
    var a = A[mode], list = Q[mode].filter(function (q) { return !q.on || q.on(a); }), done = 0;
    list.forEach(function (q) { if (a[q.id] !== undefined && a[q.id] !== '') done++; });
    root.querySelector('.ck-tabs').innerHTML = [['pre', '예비사회적기업 지정', '처음이라면 여기부터'], ['cert', '사회적기업 인증', '예비사회적기업 다음 단계']].map(function (x) { return '<button type="button" data-m="' + x[0] + '"' + (mode === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '<small>' + x[2] + '</small></button>'; }).join('');
    root.querySelector('.ck-intro').innerHTML = mode === 'pre' ? '<b>예비사회적기업</b>은 사회적기업이 되기 전 단계예요. 경기도 같은 지자체나 정부 부처가 지정하고, 3년 동안 사업비·컨설팅 등을 지원받으며 인증을 준비해요. <b>처음 시작하는 곳은 여기부터</b> 진단해 보세요.' : '<b>사회적기업 인증</b>은 고용노동부가 하는 정식 인증이에요. 보통 예비사회적기업으로 준비한 뒤 신청하고, 최근 6개월 실적을 봐요.';
    root.querySelector('.ck-bar i').style.width = Math.round(done / list.length * 100) + '%';
    root.querySelector('.ck-bar span').textContent = done + ' / ' + list.length;
    root.querySelector('.ck-q').innerHTML = list.map(function (q, i) {
      var v = a[q.id], body;
      if (q.k === 'num') body = '<div class="ck-num"><input type="number" inputmode="numeric" min="0" data-q="' + q.id + '" value="' + (v === undefined || v === 'u' ? '' : esc(v)) + '" placeholder="숫자"><span>' + (q.u || '') + '</span><button type="button" class="ck-unk' + (v === 'u' ? ' on' : '') + '" data-unk="' + q.id + '">잘 모르겠어요</button></div>';
      else body = '<div class="ck-opts' + (q.k === 'type' || q.k === 'org' ? ' wide' : '') + '">' + opts(q).map(function (o) { return '<label' + (v === o[0] ? ' class="on"' : '') + '><input type="radio" name="' + mode + '_' + q.id + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + ' data-q="' + q.id + '"><span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span></label>'; }).join('') + '</div>';
      return '<div class="ck-item' + (v !== undefined && v !== '' ? ' done' : '') + '"><p class="ck-t"><b>' + (i + 1) + '</b>' + esc(q.t) + '</p>' + (q.h ? '<p class="ck-h">' + esc(q.h) + '</p>' : '') + body + '</div>';
    }).join('');
    root.querySelector('#ck-go').disabled = done < list.length;
    root.querySelector('#ck-go').textContent = done < list.length ? '남은 질문 ' + (list.length - done) + '개' : '결과 보기';
  }
  function judge() {
    var a = A[mode], R = [], add = function (name, st, msg) { R.push({ n: name, s: st, m: msg }); };
    var ok3 = function (v, okm, nom, um) { return v === 'y' ? ['ok', okm] : v === 'n' ? ['no', nom] : ['chk', um || nom]; };
    var orgOK = ['company', 'coop', 'scoop', 'civil', 'npo'].indexOf(a.org) >= 0;
    add('회사 형태', orgOK ? 'ok' : a.org === 'unk' ? 'chk' : 'no', orgOK ? '신청할 수 있는 형태예요.' : a.org === 'sole' ? '개인사업자는 신청할 수 없어요. 주식회사나 협동조합 같은 법인을 먼저 만들어야 해요.' : a.org === 'none' ? '법인이나 협동조합을 먼저 만들어야 해요.' + (mode === 'pre' ? ' 공고가 난 달 안에만 갖추면 돼요.' : '') : '사업자등록증을 보면 알 수 있어요. 개인사업자라면 법인을 먼저 만들어야 해요.');
    if (mode === 'pre') add('판매 활동', a.biz === 'y' ? 'ok' : a.biz === 'soon' ? 'chk' : 'no', a.biz === 'y' ? '지난달 판매 실적이 있어요.' : a.biz === 'soon' ? '계약서·주문서 같은 매출 예정 증빙을 준비하세요.' : '신청 전 달에 판매 활동이 있어야 해요. 아직이라면 계약서 같은 매출 예정 증빙이 필요해요.');
    else add('판매 활동', a.six === 'y' ? 'ok' : a.six === 'new' ? 'chk' : 'no', a.six === 'y' ? '최근 6개월 판매 실적이 있어요.' : a.six === 'new' ? '새로 만든 회사는 6개월이 안 돼도 신청할 수 있어요. 있는 기간의 실적을 봐요.' : '신청 전 6개월 동안의 판매 실적이 필요해요.');
    var w = a.w === 'u' ? -1 : +a.w || 0, wv = a.wv === 'u' ? -1 : +a.wv || 0, t = a.type;
    if (mode === 'cert') add('직원', w < 0 ? 'chk' : w >= 1 && a.fire !== 'y' ? 'ok' : 'no', w < 0 ? '4대보험 가입 직원 수를 확인해 주세요. 1명 이상 있어야 해요.' : w < 1 ? '4대보험에 가입한 직원이 1명 이상 있어야 해요(대표님·가족·임원 제외).' : a.fire === 'y' ? '신청 전 6개월 안에 회사 사정으로 직원을 내보내면 안 돼요.' : '직원 ' + w + '명이 있어요.');
    var ts = 'chk', tm = '', name = '사회적 목적';
    if (t === 'job' || t === 'mix') {
      var need = t === 'job' ? (mode === 'cert' ? 3 : 1) : 1, rate = t === 'job' ? 0.3 : 0.2;
      if (w < 0 || wv < 0) { ts = 'chk'; tm = '직원 수와 그중 어려운 분들의 수를 확인해 주세요. 직원의 ' + (rate * 100) + '% 이상이 어려운 분들이어야 해요.'; }
      else { var r = w ? wv / w : 0, jOK = w >= need && r >= rate; ts = jOK ? 'ok' : 'no'; tm = '직원 ' + w + '명 중 ' + wv + '명(' + Math.round(r * 100) + '%)이에요. 직원의 ' + (rate * 100) + '% 이상' + (need > 1 ? ', 직원 ' + need + '명 이상' : '') + '이어야 해요.' + (jOK ? '' : ' 어려운 분들을 더 고용하면 충족할 수 있어요.'); }
      if (t === 'mix' && ts !== 'no') { if (a.sv === 'n') { ts = 'no'; tm += ' 서비스 이용자 중 어려운 분들도 20% 이상이어야 해요.'; } else if (a.sv === 'u') ts = 'chk'; }
      name = t === 'job' ? '사회적 목적 (일자리 제공)' : '사회적 목적 (고용+서비스)';
    } else if (t === 'svc') { var x = ok3(a.sv, '서비스 이용자 중 어려운 분들이 30% 이상이에요.', '서비스 이용자의 30% 이상이 어려운 분들이어야 해요.', '서비스 이용자 명단으로 비율을 확인해 보세요. 30% 이상이어야 해요.'); ts = x[0]; tm = x[1]; name = '사회적 목적 (사회서비스)'; }
    else if (t === 'local') { var y = ok3(a.lc, '지역 기여 기준 중 하나를 갖췄어요.', '세 가지 지역 기여 기준 중 하나는 갖춰야 해요.', '세 가지 지역 기여 기준을 숫자로 확인해 보세요.'); ts = y[0]; tm = y[1]; name = '사회적 목적 (지역 기여)'; }
    else if (t === 'inno') { var v = mode === 'cert' ? a.svi : a.in; ts = v === 'n' ? 'no' : 'chk'; tm = mode === 'cert' ? '숫자로 재기 어려운 방식은 SVI 측정 결과와 설명으로 심사해요. 미리 상담받는 게 좋아요.' : '사업계획서에 어떤 문제를 어떻게 푸는지 잘 보여줘야 해요. 미리 상담받는 게 좋아요.'; name = '사회적 목적 (창의·혁신)'; }
    else tm = '어떤 방식으로 사회 문제를 풀지 먼저 정해야 해요. 상담으로 맞는 방식을 함께 찾아 드려요.';
    add(name, ts, tm);
    if (mode === 'pre') {
      var z = ok3(a.aim, '정관에 사회적 목적이 있어요.', '정관 ‘목적’ 조항에 사회 문제를 푸는 회사라는 내용을 넣어야 해요.', '정관 ‘목적’ 조항을 확인해 보세요. 사회 문제를 푸는 회사라는 내용이 있어야 해요.'); add('정관에 적힌 목적', z[0], z[1]);
    } else {
      var g = a.gov1 === 'y' && a.gov2 === 'y' && a.gov3 === 'n', gu = a.gov1 === 'u';
      add('함께 결정하는 구조', g ? 'ok' : gu ? 'chk' : 'no', g ? '직원·외부 사람이 함께하는 이사회를 운영하고 있어요.' : '정관에 직원·고객 참여 내용을 넣고, 6개월 안에 대표·직원 대표·외부 사람이 함께한 이사회를 한 번 이상 열어야 해요. 이사회의 절반 넘게가 가족이면 안 돼요.');
      add('매출', a.money === 'y' && a.cap !== 'y' ? 'ok' : a.money === 'u' || a.cap === 'u' ? 'chk' : 'no', a.cap === 'y' ? '자본금이 모두 바닥난 상태(완전자본잠식)면 인증받을 수 없어요.' : a.money === 'y' ? '6개월 매출이 월급 합계의 절반을 넘어요.' : '6개월 매출이 같은 기간 월급 합계의 절반 이상이어야 해요.');
      var q = ok3(a.art, '인증용 정관과 공증을 갖췄어요.', '인증용 정관(필수 조항 10개)을 만들고 공증을 받아야 해요.', '정관에 인증 필수 조항이 있는지 확인이 필요해요. 사람과세상이 함께 봐 드릴 수 있어요.'); add('정관', q[0], q[1]);
    }
    if (a.org === 'company' || a.org === 'coop' || a.org === 'unk') { var pr = ok3(a.profit, '이익을 좋은 일에 다시 쓰는 약속이 정관에 있어요.', '이익의 3분의 2 이상을 좋은 일에 다시 쓴다는 내용을 정관에 넣어야 해요.', '주식회사 등은 이익의 3분의 2 이상을 좋은 일에 다시 쓴다는 내용이 정관에 있어야 해요.'); add('이익 다시 쓰기', pr[0], pr[1] + (a.org === 'coop' ? ' (일반 협동조합은 공고에서 해당 여부를 확인하세요.)' : '')); }
    if (a.org === 'scoop') add('이익 다시 쓰기', 'ok', '사회적협동조합은 이미 갖춘 것으로 봐요.');
    if (mode === 'pre') {
      add('직원 근로 조건', a.labor === 'y' || a.labor === 'x' ? 'ok' : a.labor === 'n' ? 'no' : 'chk', a.labor === 'x' ? '직원이 없으면 해당하지 않아요. 고용하면 근로계약서·최저임금·4대보험을 꼭 지켜 주세요.' : a.labor === 'y' ? '근로 조건을 지키고 있어요.' : '신청 전 3개월 동안 근로계약서·최저임금·4대보험을 지켜야 해요.');
      add('대표님 교육', a.edu === 'y' ? 'ok' : 'chk', a.edu === 'y' ? '수료증을 준비해 두세요.' : '신청 전에 사회적기업 기초 교육(기본·노무·회계)을 들으면 돼요.');
    }
    return R;
  }
  var last = null;
  function result() {
    var R = judge(), c = { ok: 0, no: 0, chk: 0 }; R.forEach(function (x) { c[x.s]++; });
    var title = mode === 'pre' ? '예비사회적기업 지정' : '사회적기업 인증';
    var verdict = c.no ? '더 준비할 것이 ' + c.no + '개 있어요' + (c.chk ? ' (확인할 것 ' + c.chk + '개)' : '') + '. 아래 안내를 보고 하나씩 준비해 보세요.' : c.chk > c.ok ? '확인할 것이 ' + c.chk + '개 있어요. 아래 안내대로 하나씩 확인해 보세요.' : c.chk ? '대부분 갖췄어요. ' + c.chk + '개만 더 확인해 보세요.' : '자가진단으로는 신청 요건을 모두 갖춘 것으로 보여요!';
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
    var uk = e.target.closest('[data-unk]'); if (uk) { A[mode][uk.getAttribute('data-unk')] = 'u'; draw(); return; }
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
