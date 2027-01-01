<?php
/* 로그인한 직원용 /api/* — Cloudflare판 functions/api/*.js와 같은 동작 */
if (!defined('PNS_API')) { http_response_code(404); exit; }

/* 게스트(임시 계정)가 쓸 수 있는 메뉴만 */
const GUEST_OK = ['me', 'password', 'mindmap', 'jandi'];

function api_route($p, $u) {
  $m = method();
  if ((isset($u['role']) ? $u['role'] : '') === 'guest' && !in_array(explode('?', $p)[0], GUEST_OK, true)) out(['error' => '임시 계정으로는 쓸 수 없는 메뉴입니다.'], 403);
  switch ($p) {
    case 'me': out(['user' => $u, 'files' => cfg('FILES_PROVIDER', 'none'), 'media' => 'https://' . strtolower(owner()) . '.github.io/home-media/', 'backend' => 'nas', 'version' => PNS_VERSION]);
    case 'staff':
      if (!can_staff($u)) out(['error' => '슈퍼관리자·관리자만 볼 수 있습니다.'], 403);
      out(['staff' => array_map(function ($x) { $hasPw = !empty($x['pw']['h']); $hasMs = !empty($x['msid']); unset($x['pw'], $x['msid']); return $x + ['hasPw' => $hasPw, 'hasMs' => $hasMs]; }, staff_list(true))]);
    case 'password': if ($m === 'POST') api_password($u); break;
    case 'commit': if ($m === 'POST') api_commit($u); break;
    case 'nas-sign': if ($m === 'POST') api_nas_sign(); break;
    case 'jandi': api_jandi($u); break;
    case 'backup': api_backup($u); break;
    case 'templates': api_templates(); break;
    case 'mindmap': api_mindmap($u); break;
    case 'donate-id': if ($m === 'POST') api_donate_id($u); break;
    case 'recruit-links': $t = read_file(REPOS['private'], 'recruit-links.json'); out(['links' => $t ? (json_decode($t, true) ?: new stdClass) : new stdClass]);
    case 'youtube': if ($m === 'POST') { gh('/repos/' . owner() . '/home/actions/workflows/youtube.yml/dispatches', 'POST', ['ref' => 'main']); out(['ok' => true]); } break;
    case 'inbox': api_inbox($u); break;
    case 'mail-backlog': if ($m === 'POST') api_mail_backlog($u); break;
    case 'newsletter': api_newsletter($u, $m); break;
    case 'reports': api_reports(); break;
    case 'search': require __DIR__ . '/search.php'; api_search(); break;
    case 'shares': api_shares($u); break;
    case 'stats': require __DIR__ . '/stats.php'; api_stats(); break;
    case 'summary': api_summary($u); break;
    case 'weekly': require __DIR__ . '/stats.php'; require __DIR__ . '/weekly.php'; api_weekly($u); break;
    case 'fb-post': api_fb($u); break;
    case 'upload': if ($m === 'POST') api_upload(); break;
    case 'nas-update': if ($m === 'POST') { require __DIR__ . '/update.php'; self_update($u); } break;
  }
  out(['error' => '없는 주소입니다.'], 404);
}

function api_password($u) {
  $b = body_json();
  if ($bad = pw_rule(isset($b['password']) ? $b['password'] : '')) out(['error' => $bad], 400);
  $list = staff_list(true); $k = null;
  foreach ($list as $i => $x) if (isset($x['email']) && $x['email'] === $u['email']) { $k = $i; break; }
  if ($k !== null && !empty($list[$k]['pw']) && !pw_ok($list[$k], (string)(isset($b['current']) ? $b['current'] : ''))) out(['error' => '지금 비밀번호가 맞지 않습니다.'], 403);
  if ($k === null) { $list[] = ['name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']]; $k = count($list) - 1; }
  $list[$k]['pw'] = hash_pw((string)$b['password']);
  save_staff($list, '비밀번호 변경: ' . $list[$k]['name'], ['name' => $list[$k]['name'], 'email' => $list[$k]['email']]);
  out(['ok' => true]);
}

function api_commit($u) {
  $b = body_json(); $files = isset($b['files']) && is_array($b['files']) ? $b['files'] : [];
  if (!$files) out(['error' => '저장할 내용이 없습니다.'], 400);
  $groups = [];
  foreach ($files as $f) {
    $target = isset($f['target']) ? $f['target'] : 'home'; $path = isset($f['path']) ? (string)$f['path'] : '';
    if (!isset(REPOS[$target])) out(['error' => '알 수 없는 저장 위치: ' . $target], 400);
    if (!preg_match('#^[\w\-./가-힣]+$#u', $path) || strpos($path, '..') !== false) out(['error' => '잘못된 파일 경로: ' . $path], 400);
    if ($target === 'home' && !preg_match('#^data/|^assets/chatbot-data\.js$#', $path)) out(['error' => '관리자 화면에서 바꿀 수 없는 파일입니다: ' . $path], 403);
    if ($target === 'home' && $path === 'assets/chatbot-data.js' && !can_approve($u)) out(['error' => '챗봇 답 게시는 승인 권한이 필요합니다.'], 403);
    if ($target === 'private' && $path === 'staff.json') $f['text'] = merge_staff($u, isset($f['text']) ? $f['text'] : '[]');
    $one = ['path' => $path];
    if (!empty($f['delete'])) $one['delete'] = true; elseif (isset($f['base64'])) $one['base64'] = $f['base64']; else $one['text'] = (string)(isset($f['text']) ? $f['text'] : '');
    $groups[$target][] = $one;
  }
  $msg = mb_substr((string)(isset($b['message']) ? $b['message'] : '관리자 화면 저장'), 0, 200) . ' (' . $u['name'] . ')';
  $outc = [];
  foreach (['media', 'private', 'home'] as $t) if (!empty($groups[$t])) $outc[$t] = commit_files(REPOS[$t], $groups[$t], $msg, $u);
  if (!empty($groups['private'])) @unlink(data_dir() . '/cache-staff.json');
  out(['ok' => true, 'commits' => $outc]);
}
/* 직원 명단 저장: 비밀번호·회사 계정 고유번호는 서버에 있는 값을 지킴 (Cloudflare판과 같은 규칙) */
function merge_staff($u, $text) {
  if (!can_staff($u)) out(['error' => '직원 명단은 슈퍼관리자·관리자만 바꿀 수 있습니다.'], 403);
  $old = staff_list(true); $inc = json_decode($text, true); if (!is_array($inc)) out(['error' => '직원 명단 형식이 맞지 않습니다.'], 400);
  $byEmail = []; foreach ($old as $o) if (isset($o['email'])) $byEmail[$o['email']] = $o;
  $sup = supers(); $isSuper = function ($o) use ($sup) { return $o && ((isset($o['role']) ? $o['role'] : '') === 'super' || in_array(isset($o['email']) ? $o['email'] : '', $sup, true)); };
  foreach ($inc as $x) if ((isset($x['role']) ? $x['role'] : '') === 'super' && $u['role'] !== 'super' && !(isset($byEmail[$x['email']]) && (isset($byEmail[$x['email']]['role']) ? $byEmail[$x['email']]['role'] : '') === 'super')) out(['error' => '슈퍼관리자 지정은 슈퍼관리자만 할 수 있습니다.'], 403);
  $low = function ($v) { return strtolower(trim((string)$v)); };
  foreach ($inc as $i => $x) {
    unset($x['hasPw'], $x['hasMs'], $x['msid']);
    $o = isset($x['email']) && isset($byEmail[$x['email']]) ? $byEmail[$x['email']] : null;
    if ($o && !empty($o['pw'])) $x['pw'] = $o['pw']; else unset($x['pw']);
    $x['ms'] = array_key_exists('ms', $x) ? $low($x['ms']) : $low($o ? (isset($o['ms']) ? $o['ms'] : '') : '');
    if ($u['role'] !== 'super' && ($isSuper($o) || $isSuper($x)) && $x['ms'] !== $low($o ? (isset($o['ms']) ? $o['ms'] : '') : '')) out(['error' => '슈퍼관리자의 회사 계정은 슈퍼관리자만 바꿀 수 있습니다.'], 403);
    if ($x['ms'] && !preg_match("/^[a-z0-9._%+'#-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/", $x['ms'])) out(['error' => '회사 계정을 이메일 모양으로 적어 주세요: ' . $x['name']], 400);
    if ($o && !empty($o['msid']) && $x['ms'] === $low(isset($o['ms']) ? $o['ms'] : '')) $x['msid'] = $o['msid'];
    if (!$x['ms']) unset($x['ms']);
    if (!empty($x['exp']) && !preg_match('/^\d{4}-\d\d-\d\d$/', $x['exp'])) out(['error' => '사용 기간은 YYYY-MM-DD로 적어 주세요: ' . $x['name']], 400);
    $inc[$i] = $x;
  }
  $mss = array_values(array_filter(array_map(function ($x) { return isset($x['ms']) ? $x['ms'] : ''; }, $inc)));
  if (count(array_unique($mss)) !== count($mss)) out(['error' => '같은 회사 계정이 두 명에게 적혀 있습니다.'], 400);
  return js_pretty($inc);
}

function api_nas_sign() {
  if (!cfg('NAS_SECRET') || !cfg('NAS_ENDPOINT')) out(['error' => '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.'], 501);
  $b = body_json(); $act = (isset($b['act']) ? $b['act'] : '') === 'del' ? 'del' : 'put';
  $paths = array_slice(isset($b['paths']) && is_array($b['paths']) ? $b['paths'] : [], 0, 200);
  $exp = time() + 7200; $items = [];
  foreach ($paths as $p) {
    if (!is_string($p) || !preg_match('#^(new|share)/#', $p) || strpos($p, '..') !== false) out(['error' => '허용되지 않은 위치: ' . $p], 400);
    $items[] = ['path' => $p, 'exp' => $exp, 'sig' => hmac_hex(cfg('NAS_SECRET'), "$act|$p|$exp")];
  }
  out(['endpoint' => cfg('NAS_ENDPOINT'), 'base' => rtrim(cfg('FILES_PUBLIC_BASE'), '/'), 'site' => cfg('PUBLIC_SITE', 'https://pnscoop.github.io/home/'), 'act' => $act, 'items' => $items]);
}

/* 관리자 '하드 백업' — Cloudflare판 functions/api/backup.js와 같은 입장권 */
function api_backup($u) {
  if (!cfg('NAS_SECRET') || !cfg('NAS_ENDPOINT')) out(['error' => '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.'], 501);
  $email = strtolower(isset($u['email']) ? $u['email'] : ''); $sup = (isset($u['role']) ? $u['role'] : '') === 'super';
  $o = substr(hash('sha256', 'pnsbackup|' . $email), 0, 16);
  $body = b64u(json_encode(['o' => $o, 'e' => $email, 'n' => isset($u['name']) ? $u['name'] : '', 'a' => $sup ? 1 : 0, 'x' => time() + 10800], JSON_UNESCAPED_UNICODE));
  out(['ticket' => $body . '.' . hmac_hex(cfg('NAS_SECRET'), 'backup1|' . $body), 'owner' => $o, 'super' => $sup, 'endpoint' => preg_replace('#[^/]*$#', 'pns-backup.php', cfg('NAS_ENDPOINT'))]);
}

function api_jandi($u) {
  $FILE = 'jandi-map.json'; $sup = $u['role'] === 'super';
  if (!cfg('NAS_SECRET') || !cfg('NAS_ENDPOINT')) out(['error' => '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.'], 501);
  if (method() === 'GET') {
    $t = read_file(REPOS['private'], $FILE); $map = $t ? (json_decode($t, true) ?: []) : [];
    $me = (int)(isset($map[strtolower($u['email'])]) ? $map[strtolower($u['email'])] : 0);
    if (!$me && !$sup) out(['member' => 0]);
    $body = b64u(json_encode(['m' => $me, 'a' => $sup ? 1 : 0, 'x' => time() + 900]));
    $res = ['member' => $me, 'super' => $sup, 'ticket' => $body . '.' . hmac_hex(cfg('NAS_SECRET'), 'jandi1|' . $body), 'endpoint' => preg_replace('#[^/]*$#', 'pns-jandi.php', cfg('NAS_ENDPOINT'))];
    if ($sup) $res['map'] = $map ?: new stdClass;
    out($res);
  }
  if (!$sup) out(['error' => '슈퍼관리자만 바꿀 수 있습니다.'], 403);
  $b = body_json(); $staff = array_map(function ($x) { return strtolower(isset($x['email']) ? $x['email'] : ''); }, staff_list(true));
  $map = []; $used = [];
  foreach ((isset($b['map']) && is_array($b['map']) ? $b['map'] : []) as $k => $v) {
    $e = strtolower($k); $id = (int)$v; if (!$id) continue;
    if (!in_array($e, $staff, true) || $id < 0) out(['error' => '직원 명단에 없는 계정이거나 잘못된 번호입니다.'], 400);
    if (isset($used[$id])) out(['error' => '한 잔디 멤버를 두 직원에게 이을 수 없습니다.'], 400);
    $used[$id] = 1; $map[$e] = $id;
  }
  commit_files(REPOS['private'], [['path' => $FILE, 'text' => js_pretty($map ?: new stdClass)]], '잔디 보관함 직원 연결 (' . $u['name'] . ')', $u);
  out(['ok' => true, 'map' => $map ?: new stdClass]);
}

/* 마인드맵: ?json=1 이면 {url} (나스판 관리자 화면은 이 주소를 새 창으로 엶), 아니면 바로 이동 */
function api_mindmap($u) {
  require_once __DIR__ . '/auth.php';
  $t = read_file(REPOS['private'], 'mindmap.json'); $base = $t ? (string)(json_decode($t, true)['url'] ?? '') : '';
  if (!preg_match('#^https://#', $base)) { if (!empty($_GET['json'])) out(['error' => '마인드맵 주소가 아직 설정되지 않았습니다.'], 501); http_response_code(501); header('Content-Type: text/plain; charset=utf-8'); exit('마인드맵 주소가 아직 설정되지 않았습니다.'); }
  $url = $base . '#sso=' . make_ticket($u['email']);
  if (!empty($_GET['json'])) out(['url' => $url]);
  redirect($url);
}

function api_donate_id($u) {
  if (!can_approve($u)) out(['error' => '권한이 없습니다.'], 403);
  if (!cfg('DONATE_KEY')) out(['error' => '암호화 키(DONATE_KEY)가 설정되지 않았습니다.'], 400);
  $b = body_json();
  foreach (read_inbox('donate') as $x) if (isset($x['id']) && $x['id'] === (isset($b['id']) ? $b['id'] : null)) {
    if (empty($x['idEnc'])) break;
    $pt = unseal($x['idEnc']);
    if ($pt === null) out(['error' => '번호를 풀지 못했습니다. 암호화 키가 바뀌었는지 확인해 주세요.'], 500);
    out(json_decode($pt, true));
  }
  out(['error' => '저장된 번호가 없습니다.'], 404);
}

const INBOX_KINDS = ['apply', 'donate', 'subscribe', 'pool', 'check', 'partner'];
function api_inbox($u) {
  if (!can_approve($u)) out(['error' => '지원서·후원 신청은 슈퍼관리자·승인 권한자만 볼 수 있습니다.'], 403);
  if (method() === 'GET') {
    $file = isset($_GET['file']) ? (string)$_GET['file'] : '';
    if ($file !== '') {
      if (!preg_match('#^inbox/(apply|pool)/[\w-]+\.(pdf|hwp|hwpx|doc|docx|png|jpe?g)$#i', $file)) out(['error' => '잘못된 파일 경로'], 400);
      $r = http('GET', (cfg('GH_API') ?: 'https://api.github.com') . '/repos/' . owner() . '/' . REPOS['private'] . '/contents/' . $file, ['Authorization' => 'Bearer ' . cfg('GH_TOKEN'), 'Accept' => 'application/vnd.github.raw'], null, 60);
      if ($r['status'] >= 300) out(['error' => '파일을 찾지 못했습니다 (' . $r['status'] . ')'], $r['status']);
      header('Content-Type: application/octet-stream'); header('Cache-Control: no-store');
      header('Content-Disposition: attachment; filename="' . basename($file) . '"');
      echo $r['body']; exit;
    }
    $kind = isset($_GET['kind']) ? $_GET['kind'] : '';
    if (!in_array($kind, INBOX_KINDS, true)) out(['error' => 'kind 값이 필요합니다.'], 400);
    out(['items' => read_inbox($kind)]);
  }
  $b = body_json();
  if (!in_array(isset($b['kind']) ? $b['kind'] : '', INBOX_KINDS, true) || empty($b['id'])) out(['error' => '잘못된 요청'], 400);
  $who = $u['name'] ?: $u['email'];
  $res = update_inbox($b['kind'], function ($list) use ($b, $who) {
    foreach ($list as $i => $x) if ((isset($x['id']) ? $x['id'] : null) === $b['id']) {
      if (!empty($b['del'])) { array_splice($list, $i, 1); $ex = []; if (!empty($x['file']['path'])) $ex[] = ['path' => $x['file']['path'], 'delete' => true]; return ['list' => $list, 'extra' => $ex, 'result' => ['ok' => true, 'deleted' => true]]; }
      if (!empty($b['status'])) $list[$i]['status'] = mb_substr((string)$b['status'], 0, 20);
      if (isset($b['memo'])) $list[$i]['memo'] = mb_substr((string)$b['memo'], 0, 1000);
      $list[$i]['by'] = $who;
      return ['list' => $list, 'result' => ['ok' => true, 'item' => $list[$i]]];
    }
    return ['list' => $list, 'result' => ['error' => '없는 접수 건입니다.']];
  }, [], (!empty($b['del']) ? '접수 건 삭제 ' : '접수 건 처리 ') . $b['kind'] . ' ' . $b['id']);
  out($res, isset($res['error']) ? 404 : 200);
}

function api_mail_backlog($u) {
  require_once __DIR__ . '/mails.php';
  if (!can_approve($u)) out(['error' => '권한이 없습니다.'], 403);
  $b = body_json(); $kind = isset($b['kind']) ? $b['kind'] : '';
  if (!in_array($kind, ['apply', 'pool', 'donate', 'partner'], true)) out(['error' => 'kind 값이 필요합니다.'], 400);
  $todo = array_values(array_filter(read_inbox($kind), function ($x) { return (isset($x['mailed']) ? $x['mailed'] : null) !== true && !empty($x['email']); }));
  if (!empty($b['dry'])) out(['count' => count($todo), 'names' => array_column($todo, 'name')]);
  $sent = []; $fail = 0;
  foreach ($todo as $x) { list($s, $t) = mail_text($kind, $x); if (send_mail($x['email'], $s, $t)) $sent[] = $x['id']; else $fail++; }
  if ($sent) update_inbox($kind, function ($list) use ($sent) { foreach ($list as $i => $x) if (in_array(isset($x['id']) ? $x['id'] : '', $sent, true)) { $list[$i]['mailed'] = true; $list[$i]['mailedAt'] = kst_now(); } return ['list' => $list, 'result' => null]; }, [], '확인 메일 보냄 ' . count($sent) . '건');
  out(['sent' => count($sent), 'fail' => $fail]);
}

function api_reports() {
  $m = isset($_GET['m']) ? (string)$_GET['m'] : '';
  if (preg_match('/^\d{4}-\d\d$/', $m)) { $t = read_file(REPOS['private'], "reports/$m.json"); out(['item' => $t ? json_decode($t, true) : null]); }
  $files = [];
  try { $files = gh('/repos/' . owner() . '/' . REPOS['private'] . '/contents/reports'); } catch (GhError $e) { if ($e->status !== 404) throw $e; }
  $L = [];
  foreach ((array)$files as $f) {
    if (!preg_match('/^\d{4}-\d\d\.json$/', $f['name'])) continue;
    try { $d = json_decode(read_file(REPOS['private'], $f['path']), true); $L[] = ['m' => $d['m'], 'status' => $d['status'] ?? null, 'made' => $d['made'] ?? null, 'updated' => $d['updated'] ?? null, 'by' => $d['by'] ?? null, 'en' => !empty($d['en']['summary'])]; }
    catch (Exception $e) { $L[] = ['m' => substr($f['name'], 0, 7), 'status' => '?']; }
  }
  usort($L, function ($a, $b) { return strcmp($b['m'], $a['m']); });
  out(['items' => $L]);
}

function api_shares($u) {
  $load = function () { $t = read_file(REPOS['private'], 'shares.json'); return $t ? (json_decode($t, true) ?: []) : []; };
  $save = function ($list, $msg) use ($u) { commit_files(REPOS['private'], [['path' => 'shares.json', 'text' => js_pretty(array_values($list))]], $msg . ' (' . $u['name'] . ')', $u); };
  $m = method();
  if ($m === 'GET') out(['shares' => $load()]);
  if ($m === 'POST') {
    $b = body_json(); $code = isset($b['code']) ? (string)$b['code'] : '';
    if (!preg_match('/^[A-Za-z0-9]{6,16}$/', $code)) out(['error' => '잘못된 공유 코드'], 400);
    $files = array_map(function ($f) { return ['name' => (string)$f['name'], 'url' => (string)$f['url'], 'bytes' => (int)($f['bytes'] ?? 0)]; }, array_slice(isset($b['files']) && is_array($b['files']) ? $b['files'] : [], 0, 200));
    $list = $load(); array_unshift($list, ['code' => $code, 'title' => mb_substr((string)($b['title'] ?? ''), 0, 200), 'link' => (string)($b['link'] ?? ''), 'files' => $files, 'by' => $u['name'], 'at' => gmdate('Y-m-d\TH:i:s.000\Z')]);
    $save(array_slice($list, 0, 1000), '파일 공유: ' . ((string)($b['title'] ?? '') ?: $code));
    out(['ok' => true]);
  }
  if ($m === 'DELETE') {
    $code = isset($_GET['code']) ? (string)$_GET['code'] : '';
    $save(array_filter($load(), function ($x) use ($code) { return $x['code'] !== $code; }), '파일 공유 삭제 ' . $code);
    out(['ok' => true]);
  }
}

function api_summary($u) {
  $month = isset($_GET['month']) && preg_match('/^\d{4}-\d\d$/', $_GET['month']) ? $_GET['month'] : '';
  $can = can_approve($u); $o = ['can' => $can];
  if (!$can) out($o);
  $d = []; foreach (INBOX_KINDS as $k) $d[$k] = read_inbox($k);
  $inM = function ($x) use ($month) { return $month && strpos((string)($x['at'] ?? ''), $month) === 0; };
  $cnt = function ($L, $f) { return count(array_filter($L, $f)); };
  $isNew = function ($x) { return ($x['status'] ?? '') === 'new'; };
  $rec = function ($L, $f) { return array_map($f, array_slice($L, 0, 3)); };
  $o['apply'] = ['total' => count($d['apply']), 'new' => $cnt($d['apply'], $isNew), 'month' => $cnt($d['apply'], $inM), 'recent' => $rec($d['apply'], function ($x) { return ['at' => $x['at'] ?? null, 'name' => $x['name'] ?? null, 'field' => $x['field'] ?? null, 'status' => $x['status'] ?? null]; })];
  $o['donate'] = ['total' => count($d['donate']), 'new' => $cnt($d['donate'], $isNew), 'month' => $cnt($d['donate'], $inM), 'amount' => array_sum(array_map(function ($x) { return (int)($x['amount'] ?? 0); }, array_filter($d['donate'], $inM))), 'recent' => $rec($d['donate'], function ($x) { return ['at' => $x['at'] ?? null, 'name' => $x['name'] ?? null, 'kind' => $x['kind'] ?? null, 'status' => $x['status'] ?? null]; })];
  $o['subscribe'] = ['on' => $cnt($d['subscribe'], function ($x) { return ($x['status'] ?? '') !== 'off'; }), 'month' => $cnt($d['subscribe'], $inM), 'off' => $cnt($d['subscribe'], function ($x) { return ($x['status'] ?? '') === 'off'; })];
  $o['pool'] = ['total' => count($d['pool']), 'new' => $cnt($d['pool'], $isNew), 'month' => $cnt($d['pool'], $inM), 'recent' => $rec($d['pool'], function ($x) { return ['at' => $x['at'] ?? null, 'name' => $x['name'] ?? null, 'top' => implode(', ', array_column($x['fields'] ?? [], 'top')), 'status' => $x['status'] ?? null]; })];
  $o['check'] = ['total' => count($d['check']), 'new' => $cnt($d['check'], $isNew), 'month' => $cnt($d['check'], $inM), 'recent' => $rec($d['check'], function ($x) { return ['at' => $x['at'] ?? null, 'name' => $x['org'] ?? null, 'top' => $x['result']['title'] ?? null, 'status' => $x['status'] ?? null]; })];
  $o['partner'] = ['total' => count($d['partner']), 'new' => $cnt($d['partner'], $isNew), 'month' => $cnt($d['partner'], $inM), 'recent' => $rec($d['partner'], function ($x) { return ['at' => $x['at'] ?? null, 'name' => $x['org'] ?? null, 'top' => $x['person'] ?? null, 'status' => $x['status'] ?? null]; })];
  $last = function ($L) { $m = ''; foreach ($L as $x) if ((string)($x['at'] ?? '') > $m) $m = (string)$x['at']; return $m; };
  $o['last'] = []; foreach (INBOX_KINDS as $k) $o['last'][$k] = $last($d[$k]);
  out($o);
}

function api_fb($u) {
  $G = 'https://graph.facebook.com/v21.0/';
  if (method() === 'GET') {
    if (!cfg('FB_PAGE_ID') || !cfg('FB_PAGE_TOKEN')) out(['ready' => false]);
    try { $r = http_json('GET', $G . cfg('FB_PAGE_ID') . '?fields=name&access_token=' . rawurlencode(cfg('FB_PAGE_TOKEN'))); if (!empty($r['json']['error'])) out(['ready' => false, 'error' => $r['json']['error']['message']]); out(['ready' => true, 'page' => $r['json']['name'] ?? '']); }
    catch (Exception $e) { out(['ready' => false, 'error' => $e->getMessage()]); }
  }
  if (!cfg('FB_PAGE_ID') || !cfg('FB_PAGE_TOKEN')) out(['error' => '페이스북이 아직 연결되지 않았습니다.'], 400);
  $b = body_json();
  if (!preg_match('/^(notice|news|data|blog|press)$/', $b['board'] ?? '') || empty($b['id'])) out(['error' => '잘못된 요청'], 400);
  $link = 'https://www.pns.or.kr/board/p/' . $b['board'] . '/' . rawurlencode($b['id']);
  $title = mb_substr((string)($b['title'] ?? ''), 0, 200); $full = trim(preg_replace('/\s+/u', ' ', (string)($b['text'] ?? ''))); $text = mb_substr($full, 0, 400);
  $msg = $title . ($text ? "\n\n" . $text . (mb_strlen($full) > 400 ? '…' : '') : '') . "\n\n자세히 보기 👉 " . $link;
  $r = http_json('POST', $G . cfg('FB_PAGE_ID') . '/feed', ['Content-Type' => 'application/x-www-form-urlencoded'], http_build_query(['message' => $msg, 'link' => $link, 'access_token' => cfg('FB_PAGE_TOKEN')]));
  if (!empty($r['json']['error'])) out(['error' => '페이스북: ' . $r['json']['error']['message']], 502);
  out(['ok' => true, 'id' => $r['json']['id'] ?? '']);
}

/* (예비) 서버를 거쳐 나스 WebDAV로 올리기. 지금 관리자 화면은 nas-sign으로 나스에 바로 올림 */
function api_upload() {
  $file = $_FILES['file'] ?? null;
  if (!$file || $file['error'] !== UPLOAD_ERR_OK) out(['error' => '파일이 없습니다.'], 400);
  if ($file['size'] > 95 * 1024 * 1024) out(['error' => '95MB보다 큰 파일은 올릴 수 없습니다.'], 413);
  if (!cfg('DAV_URL')) out(['error' => '나스 연결(DAV_URL 등)이 아직 설정되지 않았습니다.'], 501);
  $kind = ($_POST['kind'] ?? '') === 'share' ? 'share' : 'post';
  $folder = preg_replace('/[^\w\-]/', '', (string)($_POST['folder'] ?? 'etc')) ?: 'etc';
  $safe = mb_substr(preg_replace('/[\\\\\/:*?"<>|#%]/u', '_', $file['name']), -120);
  $dir = $kind === 'share' ? ['share', gmdate('Y-m')] : ['new', $folder];
  $name = $kind === 'share' ? base_convert((string)floor(microtime(true) * 1000), 10, 36) . '_' . $safe : $safe;
  $auth = ['Authorization' => 'Basic ' . base64_encode(cfg('DAV_USER') . ':' . cfg('DAV_PASS'))];
  $p = rtrim(cfg('DAV_URL'), '/');
  foreach ($dir as $seg) { $p .= '/' . rawurlencode($seg); try { http('MKCOL', $p, $auth); } catch (Exception $e) {} }
  $rel = implode('/', array_map('rawurlencode', array_merge($dir, [$name])));
  $r = http('PUT', rtrim(cfg('DAV_URL'), '/') . '/' . $rel, $auth, file_get_contents($file['tmp_name']), 120);
  if ($r['status'] >= 300) out(['error' => '나스 업로드 실패 ' . $r['status']], 502);
  out(['ok' => true, 'url' => rtrim(cfg('FILES_PUBLIC_BASE'), '/') . '/' . $rel, 'rel' => $rel, 'name' => $file['name'], 'bytes' => $file['size']]);
}

/* 관리자 '문서 템플릿' — Cloudflare판 functions/api/templates.js와 같은 규칙. 받은 파일은 나스 자료 폴더에 보관(버전별) */
const TPL_OK = '#^(thumbs/[on]-[fms]\.json|pages/[on]-[fms]/[a-z0-9]+\.json|files/[on]-[fms]/[a-z0-9]+\.(pptx|hwpx)|zip/([on]-[fms]|fonts)\.zip)$#';
function api_templates() {
  $f = isset($_GET['f']) ? (string)$_GET['f'] : 'templates.json';
  if ($f !== 'templates.json' && !preg_match(TPL_OK, $f)) out(['error' => '없는 파일입니다.'], 404);
  $ver = preg_replace('/[^\w.-]/', '', isset($_GET['v']) ? (string)$_GET['v'] : '');
  $cache = $f !== 'templates.json' && $ver !== '' ? data_dir() . '/cache-tpl/' . $ver . '/' . str_replace('/', '__', $f) : '';
  if ($cache && is_file($cache)) $body = file_get_contents($cache);
  else {
    $r = http('GET', (cfg('GH_API') ?: 'https://api.github.com') . '/repos/' . owner() . '/' . REPOS['private'] . '/contents/templates/' . $f, ['Authorization' => 'Bearer ' . cfg('GH_TOKEN'), 'Accept' => 'application/vnd.github.raw'], null, 120);
    if ($r['status'] >= 300) out(['error' => $r['status'] === 404 ? '템플릿 파일이 아직 올라가지 않았습니다.' : '템플릿을 불러오지 못했습니다 (' . $r['status'] . ')'], $r['status'] === 404 ? 404 : 502);
    $body = $r['body'];
    if ($cache) { @mkdir(dirname($cache), 0700, true); @file_put_contents($cache, $body, LOCK_EX); }
  }
  $ext = substr($f, strrpos($f, '.') + 1);
  $T = ['json' => 'application/json; charset=utf-8', 'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'hwpx' => 'application/hwp+zip', 'zip' => 'application/zip'];
  header('Content-Type: ' . $T[$ext]); header('X-Content-Type-Options: nosniff');
  header('Cache-Control: ' . ($f === 'templates.json' ? 'no-store' : 'private, max-age=604800'));
  if ($ext !== 'json') {
    $n = mb_substr(preg_replace('#[\\\\/:*?"<>|\r\n]#u', '', isset($_GET['n']) ? (string)$_GET['n'] : basename($f)), 0, 120);
    header('Content-Disposition: attachment; filename="template.' . $ext . '"; filename*=UTF-8\'\'' . rawurlencode($n));
  }
  header('Content-Length: ' . strlen($body));
  echo $body; exit;
}

/* 관리자 '뉴스레터 수신자' (functions/api/newsletter.js와 같은 동작) */
function nl_mail($post) {
  $SITE = 'https://www.pns.or.kr';
  $p = json_decode(@file_get_contents("$SITE/data/posts/press/$post.json"), true);
  if (!$p || ($p['cat'] ?? '') !== '뉴스레터') return null;
  $url = "$SITE/board/p/press/$post";
  $plain = trim(preg_replace('/\n\s*\n+/', "\n", preg_replace('/<[^>]+>/', "\n", preg_replace('/<(script|style)[\s\S]*?<\/\1>/', '', $p['body'] ?? ''))));
  $intro = ''; foreach (explode("\n", $plain) as $l) if (mb_strlen($l) > 40) { $intro = mb_substr($l, 0, 400); break; }
  $h = fn($x) => htmlspecialchars((string)$x, ENT_QUOTES);
  $html = @file_get_contents("$SITE/data/newsletter-mail/$post.html") ?: '';
  if (!$html) {
    $img = !empty($p['thumb']) ? (preg_match('/^https?:/', $p['thumb']) ? $p['thumb'] : $SITE . $p['thumb']) : '';
    $html = '<div style="background:#eef1f5;padding:20px 0"><table align="center" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#fff;border-radius:10px;font-family:\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif">'
      . ($img ? '<tr><td><a href="' . $url . '"><img src="' . $h($img) . '" width="640" alt="" style="display:block;width:100%"></a></td></tr>' : '')
      . '<tr><td style="padding:24px 28px;color:#1f2427"><h2 style="font-size:20px;margin:0 0 12px">' . $h($p['title']) . '</h2><p style="font-size:15px;line-height:1.7">' . $h($intro) . '</p><p style="text-align:center"><a href="' . $url . '" style="display:inline-block;background:#1f3a5c;color:#fff;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:6px">뉴스레터 전체 보기</a></p></td></tr></table></div>';
  }
  $foot = '<p style="font-size:12px;color:#999;text-align:center;margin:12px 0">이 메일은 사람과세상 소식 받기를 신청하신 분께 보내 드립니다. 더 받지 않으시려면 <a href="' . $SITE . '/notify/#unsub" style="color:#999">수신 거부</a>를 눌러 주세요.</p>';
  $html = strpos($html, '</body>') !== false ? str_replace('</body>', $foot . '</body>', $html) : $html . $foot;
  $subject = preg_match('/(\d{4})년\s*(\d{1,2})월호/u', $p['title'] ?? '', $mm) ? "뉴스레터 {$mm[1]}년 {$mm[2]}월호" : ($p['title'] ?? '뉴스레터');
  return ['subject' => $subject, 'text' => ($p['title'] ?? '') . "\n\n$intro\n\n뉴스레터 보기: $url\n\n수신 거부: $SITE/notify/#unsub", 'html' => $html];
}
function api_newsletter($u, $m) {
  if (!can_staff($u)) out(['error' => '슈퍼관리자·관리자만 할 수 있습니다.'], 403);
  if ($m === 'GET') out(['items' => read_inbox('newsletter')]);
  $b = body_json(); $op = $b['op'] ?? ''; $who = $u['name'] ?: $u['email'];
  if ($op === 'save') {
    $it = $b['item'] ?? []; $email = strtolower(clean($it['email'] ?? '', 120));
    if (!is_email($email)) out(['error' => '이메일 주소를 확인해 주세요.'], 400);
    $v = ['email' => $email, 'name' => clean($it['name'] ?? '', 60), 'org' => clean($it['org'] ?? '', 80), 'group' => clean($it['group'] ?? '', 20) ?: '일반', 'status' => ($it['status'] ?? '') === 'off' ? 'off' : 'on', 'memo' => clean($it['memo'] ?? '', 200)];
    $id = $it['id'] ?? '';
    $r = update_inbox('newsletter', function ($list) use ($v, $id, $who, $email) {
      foreach ($list as $x) if (($x['email'] ?? '') === $email && ($x['id'] ?? '') !== $id) return ['list' => $list, 'result' => ['error' => '이미 있는 이메일입니다: ' . ($x['name'] ?: $email)]];
      foreach ($list as $i => $x) if ($id && ($x['id'] ?? '') === $id) { $list[$i] = array_merge($x, $v, ['at2' => kst_now(), 'by' => $who]); return ['list' => $list, 'result' => ['ok' => true]]; }
      array_unshift($list, array_merge(['id' => new_id(), 'at' => kst_now(), 'src' => 'admin', 'by' => $who], $v));
      return ['list' => $list, 'result' => ['ok' => true]];
    }, [], '뉴스레터 수신자 저장');
    out($r, isset($r['error']) ? 400 : 200);
  }
  if ($op === 'del') { $id = $b['id'] ?? ''; out(update_inbox('newsletter', function ($list) use ($id) { return ['list' => array_values(array_filter($list, function ($x) use ($id) { return ($x['id'] ?? '') !== $id; })), 'result' => ['ok' => true]]; }, [], '뉴스레터 수신자 삭제')); }
  if ($op === 'send') {
    $post = (string)($b['post'] ?? '');
    if (!preg_match('/^[\w-]{3,40}$/', $post)) out(['error' => '보낼 뉴스레터를 골라 주세요.'], 400);
    $mm = nl_mail($post); if (!$mm) out(['error' => '뉴스레터 글을 찾지 못했습니다.'], 404);
    if (!empty($b['test'])) { $ok = send_mail($u['email'], '[테스트] ' . $mm['subject'], $mm['text'], $mm['html']); out($ok ? ['sent' => 1, 'fail' => 0, 'left' => 0, 'to' => $u['email']] : ['error' => '메일을 보내지 못했습니다.'], $ok ? 200 : 500); }
    $gs = is_array($b['groups'] ?? null) ? $b['groups'] : [];
    $todo = array_values(array_filter(read_inbox('newsletter'), function ($x) use ($post, $gs) { return ($x['status'] ?? '') !== 'off' && is_email($x['email'] ?? '') && empty($x['sent'][$post]) && (!$gs || in_array($x['group'] ?? '일반', $gs, true)); }));
    $now = array_slice($todo, 0, 25); $ok = []; $bad = [];
    foreach ($now as $x) { if (send_mail($x['email'], $mm['subject'], $mm['text'], $mm['html'])) $ok[] = $x['id']; else $bad[] = $x['id']; }
    if ($ok || $bad) update_inbox('newsletter', function ($list) use ($ok, $bad, $post) { foreach ($list as $i => $x) { if (in_array($x['id'] ?? '', $ok, true)) { $list[$i]['sent'] = array_merge((array)($x['sent'] ?? []), [$post => kst_now()]); unset($list[$i]['fail']); } elseif (in_array($x['id'] ?? '', $bad, true)) $list[$i]['fail'] = kst_now(); } return ['list' => $list, 'result' => null]; }, [], "뉴스레터 발송 $post " . count($ok) . '명');
    out(['sent' => count($ok), 'fail' => count($bad), 'left' => max(0, count($todo) - count($now)), 'stop' => !$ok]);
  }
  out(['error' => 'op 값이 필요합니다.'], 400);
}

