/* 사회적기업 자가진단: 예비사회적기업 지정 / 사회적기업 인증
   근거: 사회적기업 육성법 제8조·제9조, 시행령 제8~10조, 2026 사회적기업 인증·지정 교육자료(2026.8.), 2026년도 예비사회적기업 지정 공고.
   판정은 참고용이며, 실제 지정·인증은 공고와 심사로 정해집니다. 입력값은 [결과 받기]를 누를 때만 저장됩니다. */
(function () {
  var root = document.getElementById('ck'); if (!root) return;
  var R0 = location.pathname.replace(/^\/home\//, '/').split('/').filter(Boolean).length >= 2 ? '../../' : '../';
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
  var mode = 'start', A = { pre: {}, cert: {} };

  /* 사회적기업 창업 준비도: 영역별 0~2점. 참고한 틀: 사회적 린 캔버스, 변화이론(Theory of Change), 사회적기업가 육성사업 심사 관점(사회적 가치·사업성·지속가능성·역량), SVI, B Impact Assessment의 지배구조·이해관계자 관점 */
  /* SMILE: 사회적기업 창업 5단계 틀 (사람과세상) — S 사회문제 정의 · M 비즈니스 모델 · I 사회적가치 창출 · L 성장 가능성 · E 실현 가능성 */
  var AREA = { S: '사회(지역)문제 정의', M: '비즈니스 모델', I: '사회적가치 창출', L: '성장 가능성', E: '실현 가능성' };
  var AREN = { S: 'Social · local problem', M: 'business Model', I: 'Impact', L: 'Level-up', E: 'Execution' };
  var ASUB = { S: '현상과 원인을 나눠 분석', M: '누구에게 무엇을 팔아 어떻게 버는가', I: '어떤 장치로, 어떤 수혜자가, 얼마나', L: '시장·정책·지역·수혜대상 환경', E: '사람(조직)·기술·자본' };
  var TIP = {
    S: '사회(지역)문제는 ‘현상’과 ‘원인’을 나눠 봐야 해요. 현상은 지금 눈에 보이는 어려움(예: 경력단절 여성의 낮은 재취업률), 원인은 그 일이 생기는 이유(예: 돌봄 부담, 유연한 일자리 부족)예요. 원인을 짚어야 해결책이 원인을 겨냥하는지 알 수 있어요. 당사자 10명 이상을 직접 만나 확인하세요.',
    M: '비즈니스 모델 도해(곤도 테츠로)로 그려 보세요. 가운데 우리 회사, 둘레에 고객·수혜자·협력기관·지자체를 놓고 ‘무엇이 누구에게 가고, 돈은 누구에게서 오는지’ 화살표로 이어요. 도움받는 사람과 돈 내는 사람이 다를 수 있고, 지원금이 끝나도 매출로 버틸 수 있어야 해요.',
    I: '사회적가치는 비즈니스 모델의 어느 과정(장치)에서 생기는지부터 짚어요. 예: 고용(취약계층을 직원으로), 서비스 제공(어려운 이용자에게), 생산·구매(친환경 원료, 지역 구매), 수익 사용(지역 재투자). 그다음 그 장치로 어떤 수혜자가, 얼마나(몇 명이, 무엇이 얼마나 좋아지는지) 수혜를 입는지 숫자로 설계하세요.',
    L: '성장 가능성은 네 가지 환경으로 살펴요. ① 시장 환경(시장 규모, 경쟁, 차별성) ② 정책 환경(지원사업, 공공구매, 규제) ③ 지역 환경(지역 수요, 자원, 협력처) ④ 수혜대상 환경(수혜 대상의 규모와 변화, 다른 지원과의 관계). 작게라도 팔아 보며 반응을 확인하세요.',
    E: '실현 가능성은 사람(조직), 기술, 자본 세 가지로 봐요. 사람(조직): 팀과 역할, 경험, 시간, 회사 형태 · 기술: 제품·서비스를 만드는 노하우와 설비 · 자본: 1년 치 자금과 생활비. 사회적기업 창업지원사업으로 초기 사업비와 공간·멘토링을 받을 수 있어요.'
  };
  Q.start = [
    { id: 's1', a: 'S', g: '현상', t: '우리 사회나 지역에서 어떤 어려움(현상)이 일어나고 있는지 구체적으로 말할 수 있나요?', h: '현상은 눈에 보이는 어려움이에요. 예: “우리 지역 경력단절 여성의 재취업률이 낮아요”', k: 'opt', o: [['0', '아직 막연해요'], ['1', '대략 말할 수 있어요'], ['2', '누가, 무엇이, 얼마나 어려운지 말할 수 있어요']] },
    { id: 's25', a: 'S', g: '원인', t: '그 어려움이 왜 생기는지(원인)를 따로 분석해 봤나요?', h: '원인은 현상이 생기는 이유예요. 예: 돌봄 부담, 유연한 일자리 부족, 제도의 빈틈. 원인을 알아야 해결책이 원인을 겨냥하는지 알 수 있어요.', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 짐작해요'], ['2', '원인을 나눠 정리해 두었어요']] },
    { id: 's2', a: 'S', g: '현상', t: '그 문제를 겪는 분들을 직접 만나 이야기를 들어 봤나요?', k: 'opt', o: [['0', '아직이에요'], ['1', '몇 명 만나 봤어요'], ['2', '10명 이상 만나서 기록해 두었어요']] },
    { id: 's17', a: 'M', g: '구조', t: '우리 사업에 관계된 사람·기관과, 그 사이에 오가는 서비스와 돈의 흐름을 그림으로 그릴 수 있나요?', h: '가운데 우리 회사, 둘레에 고객·수혜자·협력기관·지자체를 두고 화살표로 ‘무엇이 가고 돈이 어디서 오는지’ 그려요. (곤도 테츠로의 비즈니스 모델 도해)', k: 'opt', o: [['0', '그려 본 적 없어요'], ['1', '머릿속으로는 알아요'], ['2', '그림으로 그려 두었어요']] },
    { id: 's5', a: 'M', g: '고객', t: '돈을 내는 고객이 누구인지 정해졌나요?', h: '도움받는 사람과 돈 내는 사람이 다를 수 있어요. 예: 이용자는 아이들, 돈은 학교·지자체', k: 'opt', o: [['0', '아직 몰라요'], ['1', '대략 정했어요'], ['2', '누가 얼마에 살지 확인했어요']] },
    { id: 's18', a: 'M', g: '차별 방식', t: '기존 방식과 다른 우리만의 방법(역발상)이 있나요?', h: '예: 이용자는 무료로 쓰고 기업·지자체가 대신 내요 / 버려지던 것을 재료로 써요 / 도움받던 분이 직원이 돼요', k: 'opt', o: [['0', '아직 없어요'], ['1', '있는 것 같아요'], ['2', '한 줄로 설명할 수 있어요']] },
    { id: 's7', a: 'M', g: '수익', t: '지원금 없이도 매출로 회사를 꾸려 갈 수 있을까요?', h: '사회적기업도 물건·서비스를 팔아 번 돈으로 유지돼야 해요.', k: 'opt', o: [['0', '지원금이 없으면 어려워요'], ['1', '일부는 매출로 가능해요'], ['2', '매출로 유지할 계획이 있어요']] },
    { id: 's8', a: 'M', g: '수익', t: '한 달에 얼마를 벌어야 회사가 유지되는지 계산해 봤나요?', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 알아요'], ['2', '표로 계산해 두었어요']] },
    { id: 's3', a: 'I', g: '장치', t: '비즈니스 모델의 어느 과정에서 사회적가치가 생기는지 짚을 수 있나요?', h: '이것을 ‘장치’라고 해요. 예: 고용(취약계층을 직원으로) · 서비스 제공(어려운 이용자에게) · 생산·구매(친환경 원료, 지역 구매) · 수익 사용(지역 재투자)', k: 'opt', o: [['0', '아직 어려워요'], ['1', '대략 알아요'], ['2', '어느 과정인지 짚어 두었어요']] },
    { id: 's26', a: 'I', g: '수혜자', t: '그 장치로 수혜를 입는 사람(수혜자)이 누구인지 정했나요?', h: '예: 직원으로 일하는 취약계층, 서비스를 받는 어르신, 지역 농가, 지역 주민', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 정했어요'], ['2', '누구인지 구체적으로 정했어요']] },
    { id: 's4', a: 'I', g: '수혜 정도', t: '수혜자가 얼마나 수혜를 입는지 숫자로 정했나요?', h: '몇 명이, 무엇이 얼마나 좋아지는지. 예: 1년에 경력단절 여성 3명 고용, 월 소득 150만원 이상 / 어르신 200명에게 주 2회 돌봄', k: 'opt', o: [['0', '생각해 본 적 없어요'], ['1', '셀 것을 정해 두었어요'], ['2', '목표 숫자까지 정했어요']] },
    { id: 's11', a: 'I', g: '함께 결정', t: '직원·이용자·지역 주민이 회사 결정에 함께하는 방법을 생각해 봤나요?', h: '사회적기업은 대표 혼자가 아니라 여러 사람이 함께 결정해요(이사회·운영위원회 등).', k: 'opt', o: [['0', '처음 들어요'], ['1', '생각은 해 봤어요'], ['2', '누구와 어떻게 할지 정했어요']] },
    { id: 's12', a: 'I', g: '이익 사용', t: '번 돈(이익)을 어디에 다시 쓸지 정해 두었나요?', h: '사회적기업은 이익의 3분의 2 이상을 직원 처우·지역사회 등 좋은 일에 다시 써요.', k: 'opt', o: [['0', '생각해 본 적 없어요'], ['1', '대략 생각해 봤어요'], ['2', '정해 두었어요']] },
    { id: 's22', a: 'L', g: '시장 환경', t: '이 문제를 겪는 사람(또는 돈을 낼 기관)이 얼마나 되는지 알아봤나요?', h: '예: 우리 시 경력단절 여성 수, 돌봄이 필요한 어르신 수, 구매할 만한 기관 수', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 알아요'], ['2', '자료로 숫자를 확인했어요']] },
    { id: 's16', a: 'L', g: '시장 환경', t: '비슷한 일을 하는 곳(경쟁자)과 무엇이 다른지 말할 수 있나요?', k: 'opt', o: [['0', '잘 모르겠어요'], ['1', '대략 말할 수 있어요'], ['2', '비교해 보고 정리해 두었어요']] },
    { id: 's6', a: 'L', g: '시장 환경', t: '제품이나 서비스를 실제로 팔아 보거나 시범 운영해 봤나요?', k: 'opt', o: [['0', '아이디어 단계예요'], ['1', '기획서나 시제품이 있어요'], ['2', '팔아 봤거나 시범 운영해 봤어요']] },
    { id: 's23', a: 'L', g: '정책 환경', t: '관련 정책이나 제도(지원사업, 공공구매, 규제 등) 흐름을 알고 있나요?', h: '사회적기업은 정책 변화에 영향을 많이 받아요. 기회가 되기도, 걸림돌이 되기도 해요.', k: 'opt', o: [['0', '잘 몰라요'], ['1', '조금 알아요'], ['2', '우리 사업에 맞는 제도를 찾아 두었어요']] },
    { id: 's27', a: 'L', g: '지역 환경', t: '우리 지역의 수요와 자원·협력처를 알아봤나요?', h: '예: 지역에 필요한 서비스, 함께할 기관·단체, 쓸 수 있는 공간·재료', k: 'opt', o: [['0', '아직이에요'], ['1', '조금 알아요'], ['2', '협력할 곳까지 찾아 두었어요']] },
    { id: 's28', a: 'L', g: '수혜대상 환경', t: '수혜 대상의 규모와 변화, 이미 있는 다른 지원을 알아봤나요?', h: '예: 수혜 대상이 늘고 있는지, 같은 대상을 돕는 다른 기관·제도는 무엇인지(겹치는지, 빈틈이 있는지)', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 알아요'], ['2', '자료로 확인했어요']] },
    { id: 's9', a: 'E', g: '사람(조직)', t: '함께 창업할 사람이 있나요?', k: 'opt', o: [['0', '혼자예요'], ['1', '도와줄 사람이 있어요'], ['2', '역할을 나눈 팀이 있어요']] },
    { id: 's10', a: 'E', g: '사람(조직)', t: '이 분야에서 일해 본 경험이나 전문성이 있나요?', k: 'opt', o: [['0', '없어요'], ['1', '조금 있어요'], ['2', '팀에 경험자가 있어요']] },
    { id: 's13', a: 'E', g: '사람(조직)', t: '창업에 쓸 수 있는 시간은 어느 정도인가요?', k: 'opt', o: [['0', '틈틈이'], ['1', '일주일에 2~3일'], ['2', '창업에 전념할 수 있어요']] },
    { id: 's14', a: 'E', g: '사람(조직)', t: '회사 형태(주식회사·협동조합 등)를 정했나요?', h: '개인사업자는 사회적기업이 될 수 없어서, 법인이나 협동조합 형태가 필요해요.', k: 'opt', o: [['0', '아직 몰라요'], ['1', '알아보고 있어요'], ['2', '정했거나 이미 만들었어요']] },
    { id: 's24', a: 'E', g: '기술', t: '제품·서비스를 만드는 데 필요한 기술·노하우·설비를 갖췄나요?', h: '직접 갖추지 않아도 협력업체·외주로 해결할 방법이 있으면 돼요.', k: 'opt', o: [['0', '아직 없어요'], ['1', '일부 있거나 구할 방법이 있어요'], ['2', '갖췄어요']] },
    { id: 's20', a: 'E', g: '기술', noScore: true, t: '매장(가게·공방 등)을 열어야 하는 사업인가요?', k: 'opt', o: [['n', '아니요'], ['y', '네, 매장이 필요해요']] },
    { id: 's21', a: 'E', g: '기술', t: '매장 자리(입지)와 주변 상권을 알아봤나요?', h: '유동인구, 경쟁 가게, 임대료 등. 소상공인시장진흥공단 ‘상권정보’로 무료로 볼 수 있어요.', k: 'opt', o: [['0', '아직이에요'], ['1', '몇 곳 둘러봤어요'], ['2', '상권 분석까지 해 봤어요']], on: function (a) { return a.s20 === 'y'; } },
    { id: 's15', a: 'E', g: '자본', t: '1년 동안 쓸 창업 자금을 어떻게 마련할지 계획이 있나요?', h: '자기 자금, 창업지원사업, 사회적금융 등', k: 'opt', o: [['0', '아직 없어요'], ['1', '일부 마련했어요'], ['2', '구체적인 계획이 있어요']] },
    { id: 's19', a: 'E', g: '자본', t: '수익이 날 때까지(1년 정도) 생활비를 어떻게 할지 가족과 이야기해 봤나요?', h: '사회적기업은 수익이 늦게 나는 경우가 많아요.', k: 'opt', o: [['0', '아직이에요'], ['1', '대략 생각해 봤어요'], ['2', '가족과 상의하고 계획을 세웠어요']] }
  ];
  A.start = {};
  /* 질문별 해설: g = 잘 준비됐을 때(강점과 활용법), m = 조금 됐을 때(보완), l = 아직일 때(준비 방법) */
  var FB = {
    s1: { g: '현상을 구체적으로 말할 수 있어요. 사업계획서 첫 장(문제 인식)과 발표의 첫 문장으로 바로 쓰세요.', m: '문제를 “누가 / 언제 / 무엇 때문에 / 얼마나” 어려운지 네 칸으로 나눠 다시 적어 보세요. 통계(지자체 자료, 기사) 1~2개를 붙이면 설득력이 커져요.', l: '내가 왜 이 일을 하려는지부터 적어 보세요. 그다음 “누가 어떤 불편을 겪는가”를 한 문장으로 줄여요. 막연하면 관련 기관·단체 실무자에게 현장 이야기를 먼저 들어 보세요.' },
    s2: { g: '당사자를 직접 만나 기록한 것은 큰 강점이에요. 인터뷰에서 나온 말 한두 개를 사업계획서에 그대로 인용하세요.', m: '만나 본 분이 아직 적어요. 10명을 목표로, 같은 질문(가장 불편한 점, 지금은 어떻게 해결하는지, 돈을 낼 의향)을 던지고 기록해 두세요.', l: '문제를 겪는 분 5명부터 만나 보세요. 복지관·센터·온라인 커뮤니티를 통해 만날 수 있어요. 질문지는 3개면 충분해요.' },
    s16: { g: '경쟁자와 다른 점을 정리해 두었어요. 비교표(가격·대상·방식·사회적 가치)로 만들어 사업계획서 ‘차별성’에 넣으세요.', m: '비슷한 곳 3곳을 골라 가격·대상·방식·사회적 가치 네 줄로 비교표를 만들어 보세요. 우리만 가진 칸이 차별성이에요.', l: '“이 문제를 지금 누가, 어떻게 해결하고 있나”를 먼저 찾아보세요(기업·복지기관·지자체 사업 포함). 경쟁자가 없다는 답은 대개 조사가 덜 된 거예요.' },
    s17: { g: '사업 구조를 그림(도해)으로 그려 두었어요. 협력기관·지자체 미팅 때 이 그림 한 장으로 설명하면 이해가 빨라요.', m: '머릿속 구조를 종이에 옮겨 보세요. 가운데 우리 회사, 둘레에 고객·수혜자·협력기관·지자체를 놓고 ‘서비스는 →, 돈은 ⇢’로 화살표를 그려요(곤도 테츠로의 비즈니스 모델 도해 방식).', l: 'A4 한 장에 동그라미 4~6개(우리, 이용자, 돈 내는 곳, 협력기관 등)를 그리고, 무엇이 가고 돈이 어디서 오는지 화살표로 이어 보세요. 그림이 복잡하면 사업 구조도 복잡한 거예요.' },
    s18: { g: '우리만의 역발상을 한 줄로 말할 수 있어요. 이 한 줄이 심사위원이 기억하는 문장이 돼요. 슬로건처럼 다듬어 두세요.', m: '“보통은 ○○하는데, 우리는 △△한다”는 문장으로 써 보세요. 쓰기 어렵다면 아직 차별점이 흐릿한 거예요.', l: '돈 내는 사람, 재료, 일하는 사람, 장소 중 하나를 바꿔 생각해 보세요. 예: 이용자 대신 기업이 내요 / 버려지던 것을 재료로 / 도움받던 분이 직원으로.' },
    s3: { g: '사회적가치가 생기는 장치를 짚어 두었어요. 비즈니스 모델 도해에 그 장치를 별표로 표시해 두면 한눈에 보여요.', m: '비즈니스 모델 도해에서 고용·서비스 제공·생산·구매·수익 사용 중 어느 화살표에서 사회적가치가 생기는지 표시해 보세요.', l: '우리 사업 과정을 “만들기 → 팔기 → 번 돈 쓰기”로 나누고, 그중 어디서 누군가가 도움을 받는지 찾아보세요. 그곳이 사회적가치를 만드는 장치예요.' },
    s4: { g: '수혜 정도를 숫자로 정했어요. 1년 뒤 실제 숫자와 비교할 수 있게 지금 기준값을 기록해 두세요.', m: '셀 것을 정했으니 목표 숫자를 붙여 보세요(예: 1년에 취약계층 3명 고용). 너무 크면 못 지키고, 너무 작으면 설득력이 떨어져요.', l: '해마다 셀 숫자 하나만 정해 보세요. 고용 인원, 이용자 수, 줄어든 폐기물 양처럼 쉽게 셀 수 있는 것이 좋아요. 나중에 SVI·인증 심사에도 쓰여요.' },
    s5: { g: '돈 내는 고객과 가격을 확인했어요. 이 고객이 “왜 우리에게 사는지” 한 줄을 영업 자료 첫머리에 두세요.', m: '돈 내는 고객 5명에게 “얼마면 사겠는지” 직접 물어보세요. 도움받는 사람과 돈 내는 사람이 다르면 둘을 따로 적어요.', l: '먼저 “도움받는 사람”과 “돈 내는 사람”을 나눠 적어 보세요. 사회적기업은 이 둘이 다른 경우가 많아요(예: 이용자는 어르신, 돈은 지자체·보호자).' },
    s6: { g: '실제로 팔아 보거나 시범 운영해 봤어요. 그때 받은 반응·재구매·후기를 숫자로 정리하면 가장 강한 근거가 돼요.', m: '기획서·시제품을 작게라도 시험해 보세요. 지인 10명, 플리마켓, 시범 수업처럼 작은 판매가 큰 계획서보다 설득력 있어요.', l: '종이 기획서 한 장이나 샘플 하나부터 만들어 보세요. “사겠다”는 말보다 실제 결제 한 번이 더 중요한 근거예요.' },
    s7: { g: '매출로 유지할 계획이 있어요. 지원금은 시작을 돕는 돈으로만 쓰고, 매출 비중이 커지는 그래프를 사업계획서에 넣으세요.', m: '지원금이 끝나는 시점(보통 1~3년)에 매출만으로 버틸 수 있는지 계산해 보세요. 부족하면 B2B·공공 판로처럼 큰 고객을 찾아보세요.', l: '지원금 없이 버티는 방법부터 고민해야 해요. 공공기관 우선구매, 기업 사회공헌 연계, 정기 구독처럼 꾸준한 매출 길을 찾아보세요.' },
    s8: { g: '손익을 표로 계산해 두었어요. 월별 매출·비용표를 사업계획서 ‘자금 계획’에 그대로 붙이세요.', m: '대략 아는 숫자를 표로 옮겨 보세요. 한 달 고정비(인건비·임대료·통신비)와 제품 하나당 남는 돈을 적으면 손익분기점이 보여요.', l: '한 달에 꼭 나가는 돈부터 적어 보세요. 그 돈을 벌려면 몇 개를 얼마에 팔아야 하는지 나눗셈 한 번이면 알 수 있어요.' },
    s9: { g: '역할을 나눈 팀이 있어요. 팀원별 역할과 경력을 한 줄씩 정리해 사업계획서 ‘팀 구성’에 넣으세요.', m: '도와줄 사람과 역할(대표·운영·마케팅·회계)을 정해 보세요. 정식 팀원이 아니어도 자문·멘토로 이름을 올릴 수 있어요.', l: '혼자라면 부족한 분야 하나를 채워 줄 사람부터 찾아보세요. 사람과세상 전문가 풀·멘토링으로 도움을 받을 수 있어요.' },
    s10: { g: '이 분야 경험자가 팀에 있어요. 경력을 구체적인 숫자(경력 연수, 해 본 일)로 보여 주세요.', m: '부족한 경험은 현장 실습, 관련 기관 자문, 멘토링으로 채울 수 있어요. 무엇을 배웠는지 기록해 두세요.', l: '이 분야 현장을 먼저 경험해 보세요(봉사·인턴·관련 기관 방문). 경험이 없다는 점은 경험 있는 파트너로 보완할 수 있어요.' },
    s11: { g: '함께 결정하는 방법을 정해 두었어요. 나중에 사회적기업 인증의 ‘의사결정구조’ 요건으로 그대로 이어져요.', m: '직원·이용자·지역 주민 중 누구를 운영위원회나 이사회에 모실지 정해 보세요. 1년에 몇 번 모일지도 정하면 좋아요.', l: '사회적기업은 대표 혼자가 아니라 여러 사람이 함께 결정해요. 직원 대표 1명, 이용자나 지역 주민 1명이 참여하는 회의부터 시작해 보세요.' },
    s12: { g: '이익을 어디에 다시 쓸지 정해 두었어요. 정관에 그대로 넣으면 인증 요건(이익의 3분의 2 이상 재투자)을 미리 갖추는 거예요.', m: '생각한 사용처를 비율로 정해 보세요(예: 직원 처우 40%, 지역사회 30%, 재투자 30%). 정관에 넣을 때 그대로 쓸 수 있어요.', l: '번 돈을 어디에 쓸지 미리 정해 두세요. 사회적기업은 이익의 3분의 2 이상을 직원·지역사회 등 좋은 일에 다시 써야 해요.' },
    s13: { g: '창업에 전념할 수 있어요. 첫 3개월 계획을 주 단위로 쪼개 속도를 내 보세요.', m: '시간이 제한적이면 꼭 해야 할 일(고객 만나기, 시제품, 자금)만 남기고 나머지는 미루세요.', l: '창업에 쓸 시간을 먼저 확보하세요. 일주일에 하루라도 정해 두면 준비가 훨씬 빨라져요.' },
    s14: { g: '회사 형태를 정했어요. 정관을 만들 때 사회적기업 인증에 필요한 조항을 미리 넣어 두면 나중에 고칠 일이 줄어요.', m: '주식회사·협동조합·사회적협동조합의 차이(출자, 의사결정, 배당)를 비교해 보세요. 사람과세상 상담에서 함께 고를 수 있어요.', l: '개인사업자는 사회적기업이 될 수 없어요. 주식회사·협동조합·사회적협동조합 중 무엇이 맞는지부터 알아보세요.' },
    s15: { g: '자금 계획이 구체적이에요. 자기 자금, 지원사업, 사회적금융을 시기별로 표에 나눠 두세요.', m: '부족한 금액과 시기를 계산해 보세요. 사회적기업 창업지원사업, 사회적금융(신용보증·소액대출)으로 채울 수 있어요.', l: '첫 1년에 필요한 돈을 대략 계산하고, 어디서 마련할지 적어 보세요. 사회적기업 창업지원사업은 초기 사업비를 지원해요.' },
    s19: { g: '생활비까지 가족과 계획했어요. 버틸 수 있는 기간이 분명하면 무리한 결정을 줄일 수 있어요.', m: '수익이 날 때까지 몇 달을 버틸 수 있는지 숫자로 정해 두세요. 그 기간 안에 꼭 이뤄야 할 목표도 함께요.', l: '수익이 늦게 날 수 있어요. 최소 생활비와 버틸 수 있는 기간을 가족과 먼저 이야기해 보세요.' },
    s25: { g: '현상과 원인을 나눠 정리했어요. 사업계획서에서 ‘원인 → 우리 해결책’이 바로 이어지게 쓰면 설득력이 커져요.', m: '짐작한 원인을 2~3개로 나눠 적고, 당사자 인터뷰나 자료로 맞는지 확인해 보세요. 원인을 ‘개인·환경·제도’로 나눠 보면 정리가 쉬워요.', l: '현상 옆에 “왜?”를 세 번 물어보세요(왜 재취업이 어려울까? → 돌봄 때문 → 왜 돌봄을 맡길 곳이 없을까?). 가장 깊은 이유가 우리가 겨냥할 원인이에요.' },
    s26: { g: '수혜자를 구체적으로 정했어요. 수혜자별로 무엇이 좋아지는지 한 줄씩 적어 두세요.', m: '수혜자를 더 좁혀 보세요(예: 어르신 → 혼자 사는 75세 이상 어르신). 좁힐수록 측정과 홍보가 쉬워져요.', l: '우리 사업으로 직접 도움을 받는 사람을 적어 보세요. 직원, 이용자, 지역 주민 중 누구인지, 몇 명쯤인지부터요.' },
    s27: { g: '지역 수요와 협력처를 찾아 두었어요. 협력 기관과 업무협약(MOU)이나 추천서를 받아 두면 사업계획서 근거가 돼요.', m: '지역의 복지관·주민센터·사회적경제 지원기관을 찾아가 수요와 협력 가능성을 물어보세요.', l: '우리 지역에 필요한 것과 쓸 수 있는 자원(기관, 공간, 재료, 사람)을 한 장에 적어 보세요. 지자체 사회적경제 지원기관이 좋은 출발점이에요.' },
    s28: { g: '수혜 대상의 규모와 다른 지원까지 확인했어요. 기존 지원의 빈틈을 우리가 채운다는 점을 강조하세요.', m: '수혜 대상이 늘고 있는지, 같은 대상을 돕는 다른 기관·제도가 무엇인지 표로 정리해 보세요.', l: '수혜 대상이 얼마나 되는지(통계), 이미 어떤 지원을 받고 있는지 알아보세요. 겹치면 차별점이, 빈틈이 있으면 기회가 보여요.' },
    s22: { g: '시장 규모를 숫자로 확인했어요. 사업계획서 ‘성장 전략’에 출처와 함께 넣으세요.', m: '대략 아는 숫자를 자료로 확인해 보세요. 통계청·지자체 통계, 관련 기관 보고서에서 찾을 수 있어요.', l: '문제를 겪는 사람이나 돈을 낼 기관이 우리 지역·전국에 얼마나 되는지 찾아보세요. 시장이 너무 작으면 대상이나 지역을 넓혀야 해요.' },
    s23: { g: '우리 사업에 맞는 제도를 찾아 두었어요. 공공구매·지원사업 일정을 달력에 표시해 두세요.', m: '관련 부처·지자체의 지원사업과 공공구매(사회적기업 제품 우선구매) 제도를 살펴보세요. 사람과세상 모집 알림으로 공고를 받을 수 있어요.', l: '우리 분야의 정책을 한 번 정리해 보세요. 돌봄·환경·일자리 같은 분야는 정부·지자체 사업이 큰 시장이 되기도 해요.' },
    s24: { g: '필요한 기술과 설비를 갖췄어요. 이것이 경쟁자가 쉽게 따라 하기 어려운 점인지 사업계획서에 강조하세요.', m: '부족한 기술·설비를 무엇으로 채울지(협력업체, 외주, 장비 임대) 정해 보세요.', l: '제품·서비스를 만드는 데 꼭 필요한 기술·설비 목록부터 적어 보세요. 직접 갖추기 어렵다면 협력할 곳을 찾으면 돼요.' },
    s21: { g: '입지와 상권까지 분석했어요. 매장 후보지별 비교표를 만들어 두세요.', m: '후보지 2~3곳의 유동인구·경쟁 가게·임대료를 비교해 보세요. 소상공인시장진흥공단 ‘상권정보’로 무료로 볼 수 있어요.', l: '계약하기 전에 꼭 상권을 살펴보세요. 평일·주말, 낮·저녁에 직접 가 보고, 상권정보 시스템으로 경쟁 가게 수를 확인하세요.' }
  };
  var HELP = { S: '창업 상담·당사자 인터뷰 설계', M: '비즈니스 모델 멘토링', I: '사회적가치 측정(SVI) 교육·정관 상담', L: '판로·시장조사 멘토링', E: '사회적기업 창업지원사업·전문가 풀 연결' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opts(q) { return q.k === 'org' ? ORG : q.k === 'type' ? TYPE : q.k === 'yn3' || q.k === 'opt' ? q.o : YN; }
  function draw() {
    var a = A[mode], list = Q[mode].filter(function (q) { return !q.on || q.on(a); }), done = 0;
    list.forEach(function (q) { if (a[q.id] !== undefined && a[q.id] !== '') done++; });
    root.querySelector('.ck-tabs').innerHTML = [['start', '사회적기업 창업 준비', '아이디어·창업 준비 단계'], ['pre', '예비사회적기업 지정', '처음이라면 여기부터'], ['cert', '사회적기업 인증', '예비사회적기업 다음 단계']].filter(function (x) { return MODES.indexOf(x[0]) >= 0; }).map(function (x) { return '<button type="button" data-m="' + x[0] + '"' + (mode === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1].replace(/ 자가진단$/, '') + '<small>' + x[2] + '</small></button>'; }).join('');
    root.querySelector('.ck-intro').innerHTML = mode === 'start' ? '<b>사회적기업 창업 준비도</b>를 사람과세상의 <b>SMILE</b> 5단계로 살펴봐요. <b>S</b> 사회(지역)문제 정의 → <b>M</b> 비즈니스 모델 → <b>I</b> 사회적가치 창출 → <b>L</b> 성장 가능성 → <b>E</b> 실현 가능성. 정답은 없어요. 지금 상태 그대로 골라 주세요.' : mode === 'pre' ? '<b>예비사회적기업</b>은 사회적기업이 되기 전 단계예요. 경기도 같은 지자체나 정부 부처가 지정하고, 3년 동안 사업비·컨설팅 등을 지원받으며 인증을 준비해요. <b>처음 시작하는 곳은 여기부터</b> 진단해 보세요.' : '<b>사회적기업 인증</b>은 고용노동부가 하는 정식 인증이에요. 보통 예비사회적기업으로 준비한 뒤 신청하고, 최근 6개월 실적을 봐요.';
    root.querySelector('.ck-bar i').style.width = Math.round(done / list.length * 100) + '%';
    root.querySelector('.ck-bar span').textContent = done + ' / ' + list.length;
    root.querySelector('.ck-q').innerHTML = list.map(function (q, i) {
      var v = a[q.id], body;
      if (q.k === 'num') body = '<div class="ck-num"><input type="number" inputmode="numeric" min="0" data-q="' + q.id + '" value="' + (v === undefined || v === 'u' ? '' : esc(v)) + '" placeholder="숫자"><span>' + (q.u || '') + '</span><button type="button" class="ck-unk' + (v === 'u' ? ' on' : '') + '" data-unk="' + q.id + '">잘 모르겠어요</button></div>';
      else body = '<div class="ck-opts' + (q.k === 'type' || q.k === 'org' ? ' wide' : '') + '">' + opts(q).map(function (o) { return '<label' + (v === o[0] ? ' class="on"' : '') + '><input type="radio" name="' + mode + '_' + q.id + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + ' data-q="' + q.id + '"><span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span></label>'; }).join('') + '</div>';
      var hd = ''; if (mode === 'start' && AREA[q.a] && (i === 0 || list[i - 1].a !== q.a)) hd = '<div class="ck-sh"><b>' + q.a + '</b><div><strong>' + AREA[q.a] + '</strong><span>' + AREN[q.a] + ' · ' + ASUB[q.a] + '</span></div></div>';
      return hd + '<div class="ck-item' + (v !== undefined && v !== '' ? ' done' : '') + '"><p class="ck-t"><b>' + (i + 1) + '</b><span>' + (q.g ? '<i class="ck-g">' + esc(q.g) + '</i>' : '') + esc(q.t) + '</span></p>' + (q.h ? '<p class="ck-h">' + esc(q.h) + '</p>' : '') + body + '</div>';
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
  function li(x) { return '<li class="' + x.s + '"><span class="ck-mk" aria-hidden="true">' + (x.s === 'ok' ? '✓' : x.s === 'no' ? '✕' : '?') + '</span><div><b>' + esc(x.n) + ' <em>' + (x.s === 'ok' ? '충족' : x.s === 'no' ? '부족' : '확인 필요') + '</em></b><p>' + esc(x.m) + '</p></div></li>'; }
  function grouped(R) {
    var ok = R.filter(function (x) { return x.s === 'ok'; }), no = R.filter(function (x) { return x.s === 'no'; }), ck = R.filter(function (x) { return x.s === 'chk'; });
    var todo = no.concat(ck);
    return (ok.length ? '<section class="ck-sec ok"><h3>1. 이미 갖춘 것 <small>강점</small></h3><ul class="ck-list">' + ok.map(li).join('') + '</ul></section>' : '') +
      (todo.length ? '<section class="ck-sec chk"><h3>' + (ok.length ? 2 : 1) + '. 보충하고 준비할 것 <small>부족한 것부터</small></h3><ul class="ck-list">' + todo.map(li).join('') + '</ul></section>' +
      '<section class="ck-sec"><h3>' + (ok.length ? 3 : 2) + '. 준비 순서 <small>이 순서로 하나씩</small></h3><ol class="ck-plan">' + todo.map(function (x, i) { return '<li><span>' + (i + 1) + '</span><div><b>' + esc(x.n) + '</b><p>' + esc((x.m.match(/^[^.]*\./) || [x.m])[0]) + '</p></div></li>'; }).join('') + '</ol></section>' : '');
  }
  function docsHTML() {
    var D = mode === 'pre' ? ['지정신청서', '사업계획서', '조직형태 서류(법인 등기부등본, 사업자등록증 등)', '공증받은 정관', '직전 3개월 영업활동 실적(재무제표 등)', '유급근로자 명부·4대보험 서류(직원이 있으면)', '노동관계법 준수 확인서', '대표자 이력서', '대표자 사회적기업 기본과정·노무·회계 교육 이수증(1년 이내)', '사회적 목적 실현 실적 서류(있으면)', '개인정보 동의서'] : ['인증 신청서', '사업계획서', '공증받은 정관(인증 필수 조항 포함)', '법인 등기부등본, 사업자등록증', '최근 6개월 유급근로자 명부와 4대보험 가입 증빙', '취약계층 고용·서비스 증빙(해당하면)', '최근 6개월 재무 자료(손익 등)', '이사회·운영위원회 회의록(대표·근로자대표·외부 이해관계자 참석)', '노동관계법 준수 확인 서류'];
    return '<section class="ck-sec"><h3>준비 서류 체크리스트 <small>공고에서 최종 확인하세요</small></h3><ul class="ck-docs">' + D.map(function (d) { return '<li><label><input type="checkbox"> ' + esc(d) + '</label></li>'; }).join('') + '</ul></section>';
  }
  function sendForm() {
    return '<form class="pf ck-send" data-form="check" data-done="결과를 접수했습니다." data-done-sub="적어 주신 이메일로 결과지를 보내 드립니다. 상담을 원하시면 담당자가 연락드립니다." novalidate>' +
      '<h3>결과지를 이메일로 받기</h3><p class="ck-h">이름과 연락처를 남기시면 결과지를 보내 드리고, 부족한 부분을 어떻게 채울지 담당자가 상담해 드립니다. 아직 회사가 없으면 팀 이름이나 대표 이름을 적어 주세요.</p>' +
      '<div class="row"><label><span>기업·팀 이름<span class="req">*</span></span><input type="text" name="org" required maxlength="80"></label><label><span>담당자 이름</span><input type="text" name="name" maxlength="40" autocomplete="name"></label></div>' +
      '<div class="row"><label><span>이메일<span class="req">*</span></span><input type="email" name="email" required maxlength="120" autocomplete="email"></label><label><span>연락처<span class="req">*</span></span><input type="tel" name="phone" required maxlength="30" autocomplete="tel" placeholder="010-0000-0000"></label></div>' +
      '<label class="ck-cb"><input type="checkbox" name="consult" value="y" checked> 담당자 상담을 원합니다</label>' +
      '<div class="agree"><b>개인정보 수집·이용 동의</b><ul><li>수집 항목: 기업명, 담당자 이름, 이메일, 연락처, 자가진단 답변과 결과</li><li>목적: 진단 결과 발송과 상담 안내</li><li>보유 기간: 진단일부터 1년 (그 전에 삭제를 요청하실 수 있습니다)</li><li>동의하지 않으실 수 있으나, 그 경우 결과지를 받으실 수 없습니다. 결과는 이 화면에서 인쇄·PDF 저장으로도 보관하실 수 있습니다.</li></ul><label><input type="checkbox" name="agree" value="y" required> 위 내용에 동의합니다</label></div>' +
      '<input type="hidden" name="result"><input type="hidden" name="t0"><div class="hp" aria-hidden="true"><label>웹사이트<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="btns" style="align-items:center"><button class="btn btn-main" type="submit">결과지 받기</button><button class="btn btn-line" type="button" onclick="window.print()">인쇄 · PDF 저장</button><p class="msg" role="status"></p></div></form>';
  }
  function psstHTML(sc, mx) {
    var K = ['S', 'M', 'I', 'L', 'E'];
    return '<h3 class="ck-h3">SMILE로 보면 <small>사회적기업 창업 5단계</small></h3><div class="ck-psst ck-smile">' + K.map(function (k) { var v = mx[k] ? Math.round(sc[k] / mx[k] * 100) : 0; return '<div class="' + (v >= 75 ? 'ok' : v >= 40 ? 'chk' : 'no') + '"><b>' + k + '</b><span>' + AREA[k] + '<small>' + AREN[k] + '</small></span><em>' + v + '</em></div>'; }).join('') + '</div><p class="ck-h" style="margin:6px 0 0">사회(지역)문제 정의 → 비즈니스 모델 → 사회적가치 창출 → 성장 가능성 → 실현 가능성 순서로 사업계획서를 써 보세요. 창업진흥원 PSST로 옮길 때는 S → 문제 인식, M·L → 실현 가능성·성장 전략, E → 팀 구성으로 이어져요.</p>';
  }
  function resultStart() {
    var a = A.start, sc = {}, mx = {}, keys = Object.keys(AREA), P = {}, tot = 0, tmx = 0;
    var QS = Q.start.filter(function (q) { return AREA[q.a] && !q.noScore && (!q.on || q.on(a)); });
    QS.forEach(function (q) { sc[q.a] = (sc[q.a] || 0) + (+a[q.id] || 0); mx[q.a] = (mx[q.a] || 0) + 2; });
    keys.forEach(function (k) { P[k] = Math.round(sc[k] / mx[k] * 100); tot += sc[k]; tmx += mx[k]; });
    var all = Math.round(tot / tmx * 100), stage = all >= 70 ? ['도약 단계', '창업 준비가 잘 되어 있어요. 이제 예비사회적기업 지정을 준비해 볼 때예요.'] : all >= 40 ? ['준비 단계', '기본 틀이 잡혔어요. 부족한 영역을 채우면서 사회적기업 창업지원사업에 도전해 보세요.'] : ['아이디어 단계', '좋은 출발이에요. 문제를 겪는 분들을 만나 보고, 창업 교육·상담으로 아이디어를 다듬어 보세요.'];
    var strong = keys.filter(function (k) { return P[k] >= 75; }).sort(function (x, y) { return P[y] - P[x]; });
    var weak = keys.filter(function (k) { return P[k] < 75; }).sort(function (x, y) { return P[x] - P[y]; });
    var good = QS.filter(function (q) { return a[q.id] === '2'; });
    var lows = QS.filter(function (q) { return a[q.id] !== '2'; }).sort(function (x, y) { return (+a[x.id] || 0) - (+a[y.id] || 0) || P[x.a] - P[y.a]; });
    var tone = function (k) { return P[k] >= 75 ? 'ok' : P[k] >= 40 ? 'chk' : 'no'; };
    var oneLine = (strong.length ? '강점은 ' + strong.map(function (k) { return AREA[k]; }).join(', ') + '이고, ' : '아직 뚜렷한 강점 영역은 없지만 ') + (weak.length ? '가장 먼저 채울 곳은 ' + weak.slice(0, 2).map(function (k) { return AREA[k]; }).join(', ') + '이에요.' : '모든 영역이 잘 준비되어 있어요.');
    var plan = lows.slice(0, 4).map(function (q, i) { var f = FB[q.id] || {}, t = a[q.id] === '1' ? f.m : f.l; return { w: i + 1, area: AREA[q.a], t: (String(t || '').match(/^[^.]*\./) || [String(t || '')])[0] }; });
    var R = [];
    strong.forEach(function (k) { R.push({ n: '[강점] ' + AREA[k] + ' ' + P[k] + '점', s: 'ok', m: QS.filter(function (q) { return q.a === k && a[q.id] === '2'; }).map(function (q) { return FB[q.id].g; }).join(' ').slice(0, 780) }); });
    weak.forEach(function (k) { R.push({ n: '[보충] ' + AREA[k] + ' ' + P[k] + '점', s: tone(k), m: (TIP[k] + ' ' + QS.filter(function (q) { return q.a === k && a[q.id] !== '2'; }).map(function (q) { return a[q.id] === '1' ? FB[q.id].m : FB[q.id].l; }).join(' ')).slice(0, 780) }); });
    plan.forEach(function (x) { R.push({ n: '[실행 계획] ' + x.w + '주차 · ' + x.area, s: 'chk', m: x.t }); });
    var c = { ok: strong.length, no: weak.filter(function (k) { return P[k] < 40; }).length, chk: weak.filter(function (k) { return P[k] >= 40; }).length };
    var title = '사회적기업 창업 준비', verdict = stage[0] + ' (' + all + '점) — ' + oneLine;
    last = { mode: 'start', title: title, verdict: verdict, c: c, items: R, answers: JSON.parse(JSON.stringify(a)) };
    var next = all >= 70 ? '<a class="btn btn-main" href="' + R0 + 'growth/check/?t=pre">예비사회적기업 지정 진단하기</a><a class="btn btn-line" href="' + R0 + 'growth/">성장지원 보기</a>' : all >= 40 ? '<a class="btn btn-main" href="' + R0 + 'startup/">사회적기업 창업지원사업 보기</a><a class="btn btn-line" href="' + R0 + 'notify/">모집 알림 받기</a>' : '<a class="btn btn-main" href="' + R0 + 'events/">창업 교육·행사 보기</a><a class="btn btn-line" href="tel:031-894-5122">창업 상담 031-894-5122</a>';
    var box = root.querySelector('.ck-res'); box.hidden = false;
    box.innerHTML = '<div class="ck-sum ' + (all >= 70 ? 'ok' : all >= 40 ? 'chk' : 'no') + '"><span>사회적기업 창업 준비도 결과지</span><b>' + stage[0] + ' · ' + all + '점</b><p class="ck-stg">' + esc(stage[1]) + '</p><p class="ck-stg" style="margin-top:6px"><strong>' + esc(oneLine) + '</strong></p></div>' +
      '<div class="ck-areas">' + keys.map(function (k) { return '<div class="ck-ar"><span>' + esc(AREA[k]) + '</span><i><em style="width:' + Math.max(3, P[k]) + '%" class="' + tone(k) + '"></em></i><b>' + P[k] + '</b></div>'; }).join('') + '</div>' +
      psstHTML(sc, mx) +
      '<section class="ck-sec ok"><h3>1. 우리의 강점 <small>잘 준비된 점과 활용법</small></h3>' + (good.length ? '<ul>' + good.map(function (q) { return '<li><b>' + esc(AREA[q.a]) + '</b> · ' + esc(FB[q.id].g) + '</li>'; }).join('') + '</ul>' : '<p>아직 “잘 준비됐다”고 답한 항목은 없어요. 괜찮아요. 아래 보충할 점을 하나씩 채우면 강점이 생겨요.</p>') + '</section>' +
      '<section class="ck-sec chk"><h3>2. 보충하고 준비할 점 <small>점수가 낮은 영역부터</small></h3>' + (weak.length ? weak.map(function (k) { var qs = QS.filter(function (q) { return q.a === k && a[q.id] !== '2'; }); return '<div class="ck-area-fb ' + tone(k) + '"><h4>' + esc(AREA[k]) + ' <em>' + P[k] + '점</em></h4><p class="why">' + esc(TIP[k]) + '</p><ol>' + qs.map(function (q) { return '<li><b>' + esc(q.t) + '</b><span>지금: ' + esc((q.o.filter(function (o) { return o[0] === a[q.id]; })[0] || [])[1] || '') + '</span>' + esc(a[q.id] === '1' ? FB[q.id].m : FB[q.id].l) + '</li>'; }).join('') + '</ol><p class="help">사람과세상 도움: <b>' + esc(HELP[k]) + '</b></p></div>'; }).join('') : '<p>모든 영역이 잘 준비되어 있어요.</p>') + '</section>' +
      (plan.length ? '<section class="ck-sec"><h3>3. 4주 실행 계획 <small>가장 급한 것부터 한 주에 하나씩</small></h3><ol class="ck-plan">' + plan.map(function (x) { return '<li><span>' + x.w + '주차</span><div><b>' + esc(x.area) + '</b><p>' + esc(x.t) + '</p></div></li>'; }).join('') + '</ol></section>' : '') +
      '<div class="ck-next"><b>다음 단계</b><div class="btns">' + next + '</div></div>' +
      '<p class="ck-note">이 결과는 입력하신 답으로 만든 참고용 진단입니다. SMILE 5단계는 사람과세상이 만든 틀로, 사회적 린 캔버스, 변화이론(Theory of Change), 곤도 테츠로의 비즈니스 모델 도해, 창업진흥원 사업계획서(PSST), 소상공인 창업 점검 항목, 사회적기업가 육성사업 심사 관점, 사회적가치지표(SVI) 등을 참고했습니다.</p>' + sendForm();
    box.querySelector('input[name=result]').value = JSON.stringify(last);
    if (window.PNSForms) window.PNSForms.bind(box.querySelector('form'));
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.pnsTrack) window.pnsTrack('check-done', '창업 준비: ' + all + '점');
  }
  function result() {
    if (mode === 'start') return resultStart();
    var R = judge(), c = { ok: 0, no: 0, chk: 0 }; R.forEach(function (x) { c[x.s]++; });
    var title = mode === 'pre' ? '예비사회적기업 지정' : '사회적기업 인증';
    var verdict = c.no ? '더 준비할 것이 ' + c.no + '개 있어요' + (c.chk ? ' (확인할 것 ' + c.chk + '개)' : '') + '. 아래 안내를 보고 하나씩 준비해 보세요.' : c.chk > c.ok ? '확인할 것이 ' + c.chk + '개 있어요. 아래 안내대로 하나씩 확인해 보세요.' : c.chk ? '대부분 갖췄어요. ' + c.chk + '개만 더 확인해 보세요.' : '자가진단으로는 신청 요건을 모두 갖춘 것으로 보여요!';
    last = { mode: mode, title: title, verdict: verdict, c: c, items: R, answers: JSON.parse(JSON.stringify(A[mode])) };
    var box = root.querySelector('.ck-res');
    box.hidden = false;
    box.innerHTML = '<div class="ck-sum ' + (c.no ? 'no' : c.chk ? 'chk' : 'ok') + '"><span>' + esc(title) + ' 자가진단 결과</span><b>' + esc(verdict) + '</b><div class="ck-cnt"><i class="ok">충족 ' + c.ok + '</i><i class="no">부족 ' + c.no + '</i><i class="chk">확인 필요 ' + c.chk + '</i></div></div>' +
      grouped(R) + docsHTML() +
      '<p class="ck-note">이 결과는 입력하신 답으로 만든 참고용 진단입니다. 실제 ' + esc(title) + '은 공고와 서류 검토·현장실사·심사로 정해지며, 지역(지자체)·부처 공고마다 세부 조건이 다를 수 있습니다. 근거: 사회적기업 육성법·시행령, 2026 사회적기업 인증·지정 교육자료, 2026년도 예비사회적기업 지정 공고.</p>' +
      sendForm();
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
  var MODES = (root.getAttribute('data-modes') || 'start,pre,cert').split(','); mode = MODES[0];
  if (MODES.length < 2) root.querySelector('.ck-tabs').hidden = true; else root.querySelector('.ck-tabs').style.gridTemplateColumns = 'repeat(' + MODES.length + ',1fr)';
  var p = new URLSearchParams(location.search).get('t'); if (MODES.indexOf(p) >= 0) mode = p;
  draw();
})();
