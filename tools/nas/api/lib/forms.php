<?php
/* 홈페이지 공개 신청서 /form/* — Cloudflare판 functions/form/*.js와 같은 검사·저장·확인 메일
   개인정보는 비공개 저장소(home-archive)의 inbox/ 에만 저장하고 나스에는 남기지 않습니다.
   나스판 홈페이지는 같은 이름 칸이 여러 개여도 받을 수 있게 f[이름][] 모양으로 보냅니다(assets/forms.js 나스 전환본). */
if (!defined('PNS_API')) { http_response_code(404); exit; }
require_once __DIR__ . '/mails.php';

function fd_all($k) {
  if (isset($_POST['f'][$k])) return array_values((array)$_POST['f'][$k]);
  if (isset($_POST[$k])) return array_values((array)$_POST[$k]);
  return [];
}
function fd($k) { $a = fd_all($k); return $a ? (string)$a[0] : ''; }
function fd_keys() { return isset($_POST['f']) && is_array($_POST['f']) ? array_keys($_POST['f']) : array_keys($_POST); }
function fd_files($k) {
  $out = [];
  if (isset($_FILES['f']['name'][$k])) {
    foreach ((array)$_FILES['f']['name'][$k] as $i => $n) {
      $e = is_array($_FILES['f']['error'][$k]) ? $_FILES['f']['error'][$k][$i] : $_FILES['f']['error'][$k];
      if ($e !== UPLOAD_ERR_OK) continue;
      $out[] = ['name' => $n, 'size' => is_array($_FILES['f']['size'][$k]) ? $_FILES['f']['size'][$k][$i] : $_FILES['f']['size'][$k], 'tmp' => is_array($_FILES['f']['tmp_name'][$k]) ? $_FILES['f']['tmp_name'][$k][$i] : $_FILES['f']['tmp_name'][$k]];
    }
  } elseif (isset($_FILES[$k]) && $_FILES[$k]['error'] === UPLOAD_ERR_OK) $out[] = ['name' => $_FILES[$k]['name'], 'size' => $_FILES[$k]['size'], 'tmp' => $_FILES[$k]['tmp_name']];
  return $out;
}
function file_b64($f) { return base64_encode((string)file_get_contents($f['tmp'])); }

function form_route($kind) {
  if (method() !== 'POST') out(['error' => 'POST만 받습니다.'], 405);
  $o = req_header('Origin');
  if ($o && !origin_ok($o)) out(['error' => '허용되지 않은 곳에서 보낸 신청입니다.'], 403);
  if (is_bot()) out(['ok' => true]); /* 로봇은 조용히 무시 */
  if (rate_limited('form', 12, 3600)) out(['error' => '신청이 너무 많이 들어왔습니다. 잠시 뒤 다시 시도하거나 전화(031-894-5120)로 알려 주세요.'], 429);
  if (empty($_POST) && empty($_FILES)) out(['error' => '보낸 내용이 너무 크거나 비어 있습니다.'], 400);
  if (clean(fd('website'))) out(['ok' => true]); /* 자동 등록 차단용 빈칸 */
  $fn = 'form_' . $kind;
  if (!in_array($kind, ['apply', 'check', 'donate', 'partner', 'pool', 'subscribe'], true)) out(['error' => '없는 신청서입니다.'], 404);
  $en = fd('lang') === 'en';
  try { $fn($en); }
  catch (Throwable $e) {
    error_log('pns-form ' . $kind . ' ' . $e->getMessage());
    out(['error' => $en ? 'Something went wrong. Please try again later or call +82-31-894-5120.' : '저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 전화(031-894-5120)로 알려 주세요.', 'detail' => mb_substr($e->getMessage(), 0, 120)], 500);
  }
}
function too_fast($ms) { $t0 = (float)fd('t0'); return $t0 && microtime(true) * 1000 - $t0 < $ms; }
function need_fields($r, $need, $en = false) { foreach ($need as $k => $label) if (empty($r[$k])) out(['error' => $en ? 'Please enter: ' . $label : $label . '을(를) 적어 주세요.'], 400); }
const DOC_EXT = '/\.(pdf|hwp|hwpx|doc|docx)$/i';

function form_apply() {
  if (too_fast(4000)) out(['error' => '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.'], 400);
  if (fd('agree') !== 'y') out(['error' => '개인정보 수집·이용에 동의해 주세요.'], 400);
  $r = ['name' => clean(fd('name'), 40), 'gender' => clean(fd('gender'), 10), 'birth' => clean(fd('birth'), 4), 'addr' => clean(fd('addr'), 200), 'email' => clean(fd('email'), 120), 'phone' => clean(fd('phone'), 30),
    'field' => clean(fd('field'), 60), 'edu' => clean(fd('edu'), 60), 'major' => clean(fd('major'), 80), 'careers' => [], 'msg' => clean(fd('msg'), 1000)];
  foreach ([1, 2, 3] as $i) { $c = ['org' => clean(fd("c{$i}_org"), 80), 'term' => clean(fd("c{$i}_term"), 40), 'role' => clean(fd("c{$i}_role"), 200)]; if ($c['org'] || $c['role']) $r['careers'][] = $c; }
  need_fields($r, ['name' => '이름', 'gender' => '성별', 'birth' => '출생연도', 'addr' => '주소', 'email' => '이메일', 'phone' => '전화번호', 'field' => '지원분야', 'edu' => '최종학력']);
  if (!preg_match('/^(19|20)\d\d$/', $r['birth'])) out(['error' => '출생연도는 4자리 숫자로 적어 주세요.'], 400);
  if (!is_email($r['email'])) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
  $file = fd_files('resume'); $file = $file ? $file[0] : null;
  if (!$file || !$file['size']) out(['error' => '이력서 파일을 첨부해 주세요.'], 400);
  if ($file['size'] > 10 * 1024 * 1024) out(['error' => '이력서는 10MB 이하로 올려 주세요.'], 400);
  if (!preg_match(DOC_EXT, $file['name'], $m)) out(['error' => '이력서는 PDF, 한글(HWP/HWPX), 워드(DOC/DOCX) 파일만 받습니다.'], 400);
  $id = new_id(); $path = "inbox/apply/$id" . strtolower($m[0]);
  $r += ['id' => $id, 'at' => kst_now(), 'status' => 'new', 'memo' => '', 'file' => ['path' => $path, 'name' => clean($file['name'], 120), 'size' => $file['size']]];
  list($s, $t) = mail_text('apply', $r); $r['mailed'] = send_mail($r['email'], $s, $t);
  update_inbox('apply', function ($list) use ($r, $id) { array_unshift($list, $r); return ['list' => $list, 'result' => $id]; }, [['path' => $path, 'base64' => file_b64($file)]], '입사 지원서 접수 ' . $id);
  out(['ok' => true, 'id' => $id]);
}

function check_mail_html($r) {
  $R = $r['result']; $st = $R['mode'] === 'start'; $E = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); };
  $mk = $st ? ['ok' => ['✓', '잘 준비됨', '#15803d'], 'no' => ['✕', '더 준비', '#b91c1c'], 'chk' => ['!', '보완', '#b45309']] : ['ok' => ['✓', '충족', '#15803d'], 'no' => ['✕', '부족', '#b91c1c'], 'chk' => ['?', '확인 필요', '#b45309']];
  $rows = '';
  foreach ($R['items'] as $x) $rows .= '<tr><td style="padding:10px 8px;border-bottom:1px solid #eee;vertical-align:top;width:90px;color:' . $mk[$x['s']][2] . ';font-weight:700">' . $mk[$x['s']][0] . ' ' . $mk[$x['s']][1] . '</td><td style="padding:10px 8px;border-bottom:1px solid #eee"><b>' . $E($x['n']) . '</b><br>' . $E($x['m']) . '</td></tr>';
  return '<div style="font-family:\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;max-width:620px;margin:0 auto;color:#111;line-height:1.6">
<p style="color:#1f3b5c;font-weight:700;margin:0">사회적협동조합 사람과세상</p>
<h2 style="margin:4px 0 16px">' . $E($R['title']) . ' 자가진단 결과</h2>
<p>' . $E($r['org']) . ' ' . $E($r['name']) . '님, 자가진단을 해 주셔서 고맙습니다.</p>
<div style="background:#f3f6fb;border-radius:10px;padding:14px 16px;margin:12px 0"><b>' . $E($R['verdict']) . '</b><br>' . ($st ? '' : '<span style="font-size:13px;color:#555">충족 ' . $R['c']['ok'] . ' · 부족 ' . $R['c']['no'] . ' · 확인 필요 ' . $R['c']['chk'] . '</span>') . '</div>
<table style="width:100%;border-collapse:collapse;font-size:14px">' . $rows . '</table>
<p style="font-size:12px;color:#777;margin-top:16px">입력하신 답으로 만든 참고용 진단입니다. 실제 지정·인증은 공고와 서류 검토·현장실사·심사로 정해지며, 공고마다 세부 조건이 다를 수 있습니다.</p>
<p>부족한 요건을 어떻게 채울지 궁금하시면 편하게 연락 주세요.<br>사람과세상 031-894-5120 · <a href="https://www.pns.or.kr/">www.pns.or.kr</a></p></div>';
}
function form_check() {
  if (too_fast(3000)) out(['error' => '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.'], 400);
  if (fd('agree') !== 'y') out(['error' => '개인정보 수집·이용에 동의해 주세요.'], 400);
  $r = ['org' => clean(fd('org'), 80), 'name' => clean(fd('name'), 40), 'email' => clean(fd('email'), 120), 'phone' => clean(fd('phone'), 30), 'consult' => fd('consult') === 'y'];
  if (!$r['org']) out(['error' => '기업·팀 이름을 적어 주세요.'], 400);
  if (!is_email($r['email'])) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
  if (!$r['phone']) out(['error' => '연락처를 적어 주세요.'], 400);
  $res = json_decode(fd('result'), true);
  if (!$res || !isset($res['items']) || !is_array($res['items']) || empty($res['c'])) out(['error' => '진단 결과가 없습니다. 결과 보기를 다시 눌러 주세요.'], 400);
  $ans = []; foreach (array_slice((array)($res['answers'] ?? []), 0, 30, true) as $k => $v) $ans[clean($k, 10)] = clean($v, 20);
  $r['result'] = ['mode' => in_array($res['mode'] ?? '', ['start', 'pre', 'cert'], true) ? $res['mode'] : 'pre', 'title' => clean($res['title'] ?? '', 40), 'verdict' => clean($res['verdict'] ?? '', 300),
    'c' => ['ok' => (int)($res['c']['ok'] ?? 0), 'no' => (int)($res['c']['no'] ?? 0), 'chk' => (int)($res['c']['chk'] ?? 0)],
    'items' => array_map(function ($x) { return ['n' => clean($x['n'] ?? '', 80), 's' => in_array($x['s'] ?? '', ['ok', 'no', 'chk'], true) ? $x['s'] : 'chk', 'm' => clean($x['m'] ?? '', 800)]; }, array_slice($res['items'], 0, 40)),
    'answers' => $ans ?: new stdClass];
  $r += ['id' => new_id(), 'at' => kst_now(), 'status' => 'new', 'memo' => '', 'mailed' => false];
  $r['mailed'] = send_mail($r['email'], $r['result']['title'] . ' 자가진단 결과', '자가진단 결과지입니다. 메일이 제대로 보이지 않으면 홈페이지에서 다시 진단해 보실 수 있습니다.', check_mail_html($r));
  update_inbox('check', function ($list) use ($r) { array_unshift($list, $r); return ['list' => $list, 'result' => $r['id']]; }, [], '자가진단 결과 접수 ' . $r['id']);
  out(['ok' => true, 'mailed' => $r['mailed']]);
}

function form_donate() {
  if (too_fast(4000)) out(['error' => '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.'], 400);
  if (fd('agree') !== 'y') out(['error' => '개인정보 수집·이용에 동의해 주세요.'], 400);
  $r = ['kind' => clean(fd('kind'), 20), 'who' => clean(fd('who'), 10), 'plan' => clean(fd('plan'), 30), 'name' => clean(fd('name'), 60), 'rep' => clean(fd('rep'), 40), 'email' => clean(fd('email'), 120), 'phone' => clean(fd('phone'), 30),
    'addr' => clean(fd('addr'), 200), 'amount' => preg_replace('/\D/', '', clean(fd('amount'), 20)), 'goods' => clean(fd('goods'), 200), 'cond' => clean(fd('cond'), 500), 'rest' => clean(fd('rest'), 200), 'receipt' => true, 'msg' => clean(fd('msg'), 1000)];
  if (!in_array($r['kind'], ['순수기부금', '지정기부금', '실명제기부금'], true)) out(['error' => '기부금 구분을 골라 주세요.'], 400);
  need_fields($r, ['name' => '성명(법인명)', 'email' => '이메일', 'phone' => '연락처', 'addr' => '주소']);
  if (!$r['amount'] && !$r['goods']) out(['error' => '기부금액이나 기부물품을 적어 주세요.'], 400);
  if ($r['kind'] === '지정기부금' && (!$r['cond'] || !$r['rest'])) out(['error' => '지정기부는 지정기부조건과 잔액처리방법을 적어 주세요.'], 400);
  if (!is_email($r['email'])) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
  $idno = preg_replace('/\D/', '', clean(fd('idno'), 20)); $corp = preg_replace('/\D/', '', clean(fd('corpno'), 20));
  if ($idno && strlen($idno) !== 13 && strlen($idno) !== 10) out(['error' => '주민등록번호(13자리) 또는 사업자등록번호(10자리)를 확인해 주세요. 비워 두셔도 신청됩니다.'], 400);
  if ($corp && strlen($corp) !== 13) out(['error' => '법인등록번호(13자리)를 확인해 주세요. 비워 두셔도 신청됩니다.'], 400);
  if ($idno || $corp) {
    $mask = strlen($idno) === 13 ? substr($idno, 0, 6) . '-*******' : ($idno ? substr($idno, 0, 3) . '-' . substr($idno, 3, 2) . '-*****' : '');
    if (cfg('DONATE_KEY')) { $r['idEnc'] = seal(json_encode(['idno' => $idno, 'corpno' => $corp])); $r['idMask'] = implode(' · ', array_filter([$mask, $corp ? '법인 ' . substr($corp, 0, 6) . '-*******' : ''])); }
    else $r['idNote'] = '번호를 적었지만 암호화 키가 없어 저장하지 않았습니다. 영수증 발급 때 전화로 확인해 주세요.';
  }
  $r += ['id' => new_id(), 'at' => kst_now(), 'status' => 'new', 'memo' => ''];
  list($s, $t) = mail_text('donate', $r); $r['mailed'] = send_mail($r['email'], $s, $t);
  update_inbox('donate', function ($list) use ($r) { array_unshift($list, $r); return ['list' => $list, 'result' => $r['id']]; }, [], '후원 신청 접수 ' . $r['id']);
  out(['ok' => true, 'id' => $r['id']]);
}

function form_partner($en) {
  $E = function ($ko, $eng) use ($en) { return $en ? $eng : $ko; };
  if (too_fast(3000)) out(['error' => $E('너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.', 'Submitted too quickly. Please try again in a moment.')], 400);
  if (fd('agree') !== 'y') out(['error' => $E('개인정보 수집·이용에 동의해 주세요.', 'Please agree to the collection and use of personal information.')], 400);
  $r = ['org' => clean(fd('org'), 80), 'person' => clean(fd('person'), 40), 'phone' => clean(fd('phone'), 30), 'email' => clean(fd('email'), 120), 'msg' => clean(fd('msg'), 1500), 'topic' => clean(fd('topic'), 20) ?: '사업제휴', 'lang' => $en ? 'en' : 'ko'];
  need_fields($r, $en ? ['org' => 'Organization name', 'person' => 'Contact person', 'phone' => 'Phone', 'email' => 'Email'] : ['org' => '업체·기관명', 'person' => '담당자 이름', 'phone' => '전화번호', 'email' => '이메일'], $en);
  if (!is_email($r['email'])) out(['error' => $E('이메일 주소를 확인해 주세요.', 'Please check the email address.')], 400);
  $r['interest'] = implode(', ', array_slice(array_values(array_filter(array_map(function ($x) { return clean($x, 30); }, fd_all('interest')))), 0, 8));
  $r += ['name' => $r['org'], 'id' => new_id(), 'at' => kst_now(), 'status' => 'new', 'memo' => ''];
  list($s, $t) = mail_text('partner', $r); $r['mailed'] = send_mail($r['email'], $s, $t);
  update_inbox('partner', function ($list) use ($r) { array_unshift($list, $r); return ['list' => $list, 'result' => $r['id']]; }, [], '사업제휴 신청 접수 ' . $r['id']);
  out(['ok' => true, 'id' => $r['id']]);
}

function rows3($names, $max) {
  $cols = array_map(function ($n) { return array_map(function ($v) { return clean($v, 60); }, fd_all($n)); }, $names);
  $out = [];
  for ($i = 0; $i < min($max, count($cols[0])); $i++) { $r = array_map(function ($c) use ($i) { return $c[$i] ?? ''; }, $cols); if (array_filter($r)) $out[] = $r; }
  return $out;
}
function form_pool() {
  if (too_fast(4000)) out(['error' => '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.'], 400);
  if (fd('agree') !== 'y') out(['error' => '개인정보 수집·이용(필수)에 동의해 주세요.'], 400);
  if (fd('agree3') !== 'y') out(['error' => '개인정보 제3자 제공(필수)에 동의해 주세요.'], 400);
  $tops = array_slice(array_values(array_filter(array_map(function ($v) { return clean($v, 40); }, fd_all('f1')))), 0, 4);
  if (!$tops) out(['error' => '전문분야를 하나 이상 골라 주세요.'], 400);
  if (count($tops) > 3) out(['error' => '전문분야는 최대 3개까지 고를 수 있습니다.'], 400);
  $fields = array_map(function ($t) { return ['top' => $t, 'subs' => []]; }, $tops);
  $put = function ($top, $v) use (&$fields) { foreach ($fields as &$x) if ($x['top'] === $top && count($x['subs']) < 20) { $x['subs'][] = $v; break; } };
  foreach (fd_all('f2') as $v) { $p = explode(' > ', clean($v, 120)); if (count($p) === 2) $put($p[0], $p[1]); }
  foreach (fd_keys() as $k) if (strpos($k, 'f2etc|') === 0) { $val = clean(fd($k), 60); if ($val) $put(clean(substr($k, 6), 40), '기타: ' . $val); }
  foreach ($fields as $x) if (!$x['subs']) out(['error' => '"' . $x['top'] . '"의 세부 분야를 하나 이상 골라 주세요.'], 400);
  $f8 = function ($k, $n) { return array_slice(array_values(array_filter(array_map(function ($v) use ($n) { return clean($v, $n); }, fd_all($k)))), 0, 8); };
  $r = ['name' => clean(fd('name'), 40), 'org' => clean(fd('org'), 80), 'email' => clean(fd('email'), 120), 'phone' => clean(fd('phone'), 30), 'area' => $f8('area', 20),
    'years' => clean(fd('years'), 20), 'cert' => clean(fd('cert'), 200), 'exp' => $f8('exp', 40), 'career' => clean(fd('career'), 3000), 'msg' => clean(fd('msg'), 1000), 'fields' => $fields,
    'title' => clean(fd('title'), 40), 'birth' => clean(fd('birth'), 10), 'addr' => clean(fd('addr'), 120), 'edu' => rows3(['edu_p', 'edu_s', 'edu_m'], 3), 'certs' => rows3(['cert_d', 'cert_n', 'cert_o'], 4),
    'agreeOpt' => fd('agree_opt') === 'y', 'kosea' => true];
  need_fields($r, ['name' => '이름', 'email' => '이메일', 'phone' => '전화번호', 'birth' => '생년월일', 'addr' => '주소', 'org' => '소속', 'title' => '직책', 'years' => '해당 분야 경력', 'career' => '경력사항']);
  if (!$r['area']) out(['error' => '활동 가능 지역을 하나 이상 골라 주세요.'], 400);
  if (!is_email($r['email'])) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
  $file = fd_files('resume'); $file = $file ? $file[0] : null;
  if (!$file || !$file['size']) out(['error' => '이력서 파일을 첨부해 주세요.'], 400);
  if ($file['size'] > 10 * 1024 * 1024) out(['error' => '이력서는 10MB 이하로 올려 주세요.'], 400);
  if (!preg_match(DOC_EXT, $file['name'], $m)) out(['error' => '이력서는 PDF, 한글(HWP/HWPX), 워드(DOC/DOCX) 파일만 받습니다.'], 400);
  if ($r['birth'] && !preg_match('/^\d{4}-\d\d-\d\d$/', $r['birth'])) out(['error' => '생년월일을 확인해 주세요.'], 400);
  if (!preg_match('/^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/', fd('sign'), $sm) || strlen($sm[1]) < 200) out(['error' => '서명 칸에 서명해 주세요.'], 400);
  if (strlen($sm[1]) > 400000) out(['error' => '서명 이미지가 너무 큽니다. 다시 써 주세요.'], 400);
  $proofs = fd_files('proof');
  if (fd('kosea_ok') !== 'y') out(['error' => '한국사회적기업진흥원 외부 전문가 참여 유의사항을 확인하고 동의해 주세요.'], 400);
  if (!$proofs) out(['error' => '증빙서류(자격증 사본·법인등기부등본·경력증명서 중 1종 이상)를 올려 주세요.'], 400);
  if (count($proofs) > 5 || array_sum(array_column($proofs, 'size')) > 15 * 1024 * 1024) out(['error' => '증빙서류는 5개, 합쳐서 15MB 이하로 올려 주세요.'], 400);
  foreach ($proofs as $x) if (!preg_match('/\.(pdf|jpe?g|png|hwp|hwpx)$/i', $x['name'])) out(['error' => '증빙서류는 PDF·사진(JPG·PNG)·한글 파일만 받습니다: ' . clean($x['name'], 60)], 400);
  $id = new_id(); $path = "inbox/pool/$id" . strtolower($m[0]);
  $r += ['id' => $id, 'at' => kst_now(), 'status' => 'new', 'memo' => '', 'file' => ['path' => $path, 'name' => clean($file['name'], 120), 'size' => $file['size']], 'sign' => ['path' => "inbox/pool/$id-sign.png"], 'proofs' => []];
  $extra = [['path' => $path, 'base64' => file_b64($file)], ['path' => "inbox/pool/$id-sign.png", 'base64' => $sm[1]]];
  foreach ($proofs as $i => $x) { preg_match('/\.(pdf|jpe?g|png|hwp|hwpx)$/i', $x['name'], $pm); $pp = "inbox/pool/$id-proof" . ($i + 1) . strtolower($pm[0]); $r['proofs'][] = ['path' => $pp, 'name' => clean($x['name'], 120), 'size' => $x['size']]; $extra[] = ['path' => $pp, 'base64' => file_b64($x)]; }
  list($s, $t) = mail_text('pool', $r); $r['mailed'] = send_mail($r['email'], $s, $t);
  update_inbox('pool', function ($list) use ($r, $id) { array_unshift($list, $r); return ['list' => $list, 'result' => $id]; }, $extra, '전문가 풀 등록 접수 ' . $id);
  out(['ok' => true, 'id' => $id]);
}

function form_subscribe() {
  $TOPICS = ['창업지원 모집', '성장지원 모집', '교육·행사', '채용', '소식지(뉴스레터)'];
  if (too_fast(3000)) out(['error' => '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.'], 400);
  $email = strtolower(clean(fd('email'), 120));
  if (!is_email($email)) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
  if (fd('unsub') === 'y') {
    $r = update_inbox('subscribe', function ($list) use ($email) { foreach ($list as $i => $x) if (($x['email'] ?? '') === $email) { $list[$i]['status'] = 'off'; $list[$i]['offAt'] = kst_now(); } return ['list' => $list, 'result' => ['ok' => true]]; }, [], '알림 수신 거부');
    try { nl_join($email, null, false); } catch (Exception $e) {}
    out($r);
  }
  if (fd('agree') !== 'y') out(['error' => '개인정보 수집·이용에 동의해 주세요.'], 400);
  $topics = array_values(array_filter(array_map(function ($t) { return clean($t, 30); }, fd_all('topic')), function ($t) use ($TOPICS) { return in_array($t, $TOPICS, true); }));
  if (!$topics) out(['error' => '받고 싶은 알림을 하나 이상 골라 주세요.'], 400);
  $name = clean(fd('name'), 60); $org = clean(fd('org'), 80);
  $res = update_inbox('subscribe', function ($list) use ($email, $topics, $name, $org) {
    foreach ($list as $i => $x) if (($x['email'] ?? '') === $email) { $list[$i] = array_merge($x, ['topics' => $topics, 'name' => $name ?: ($x['name'] ?? ''), 'org' => $org ?: ($x['org'] ?? ''), 'status' => 'on', 'at2' => kst_now()]); return ['list' => $list, 'result' => ['ok' => true, 'again' => true]]; }
    array_unshift($list, ['id' => new_id(), 'at' => kst_now(), 'email' => $email, 'name' => $name, 'org' => $org, 'topics' => $topics, 'status' => 'on', 'memo' => '']);
    return ['list' => $list, 'result' => ['ok' => true]];
  }, [], '알림 신청 접수');
  try { nl_join($email, ['name' => $name, 'org' => $org], in_array('소식지(뉴스레터)', $topics, true)); } catch (Exception $e) {}
  if (!empty($res['ok']) && empty($res['again'])) { list($s, $t) = mail_text('subscribe', ['email' => $email, 'name' => $name, 'topics' => $topics]); send_mail($email, $s, $t); }
  out($res);
}

/* 뉴스레터 수신자 DB(inbox/newsletter.json)에 넣거나 받지 않음으로 (functions/form/subscribe.js toNewsletter와 같음) */
function nl_join($email, $who, $on) {
  update_inbox('newsletter', function ($list) use ($email, $who, $on) {
    foreach ($list as $i => $x) if (($x['email'] ?? '') === $email) {
      if ($on) { $list[$i] = array_merge($x, ['status' => 'on', 'name' => ($x['name'] ?? '') ?: $who['name'], 'org' => ($x['org'] ?? '') ?: $who['org'], 'at2' => kst_now()]); unset($list[$i]['offAt']); }
      elseif (($x['status'] ?? '') !== 'off' && (!$who || ($x['src'] ?? '') === 'subscribe')) { $list[$i]['status'] = 'off'; $list[$i]['offAt'] = kst_now(); }
      return ['list' => $list, 'result' => null];
    }
    if ($on) array_unshift($list, ['id' => new_id(), 'at' => kst_now(), 'email' => $email, 'name' => $who['name'], 'org' => $who['org'], 'group' => '일반', 'status' => 'on', 'src' => 'subscribe', 'memo' => '']);
    return ['list' => $list, 'result' => null];
  }, [], $on ? '뉴스레터 수신 신청' : '뉴스레터 수신 거부');
}

