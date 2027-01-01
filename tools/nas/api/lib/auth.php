<?php
/* 로그인 관련: /auth/login, /auth/logout, /auth/setpw, /auth/mindmap, /auth/kpi, /auth/microsoft/(start|callback|link)
   나스판은 쿠키 대신 로그인 토큰을 돌려주고, 관리자 화면이 그 토큰을 Authorization 머리글로 보냅니다. */
if (!defined('PNS_API')) { http_response_code(404); exit; }
require_once __DIR__ . '/ms.php';

function auth_route($p) {
  $m = method();
  if ($p === 'login' && $m === 'POST') auth_login();
  if ($p === 'logout') out(['ok' => true]);
  if ($p === 'setpw' && $m === 'POST') auth_setpw();
  if ($p === 'mindmap' && $m === 'POST') auth_mindmap();
  if ($p === 'kpi') auth_kpi($m);
  if ($p === 'microsoft/start') ms_start_route();
  if ($p === 'microsoft/callback') ms_callback_route();
  if ($p === 'microsoft/link') ms_link_route();
  out(['error' => '없는 주소입니다.'], 404);
}

function slow_fail() { usleep(900000); }

function auth_login() {
  if (rate_limited('login', 20, 600)) out(['error' => '로그인 시도가 너무 많습니다. 10분 뒤 다시 해 주세요.'], 429);
  $b = body_json();
  $email = strtolower(trim((string)(isset($b['email']) ? $b['email'] : ''))); $pw = (string)(isset($b['password']) ? $b['password'] : '');
  $s = null;
  if ($email) foreach (staff_list(true) as $x) if (isset($x['email']) && $x['email'] === $email) { $s = $x; break; }
  if (!pw_ok($s, $pw)) {
    slow_fail();
    out(['error' => $s && empty($s['pw']) ? '아직 비밀번호가 없습니다. 관리자에게 비밀번호 설정 링크를 받아 주세요.' : '이메일 또는 비밀번호가 맞지 않습니다.'], 401);
  }
  if (!empty($s['exp']) && kst_today() > $s['exp']) out(['error' => '사용 기간(' . $s['exp'] . ')이 끝난 임시 계정입니다. 담당자에게 연장을 요청해 주세요.'], 403);
  out(['ok' => true, 'name' => $s['name'], 'token' => make_session($email), 'hours' => SESSION_HOURS]);
}

function auth_setpw() {
  if (rate_limited('setpw', 20, 600)) out(['error' => '시도가 너무 많습니다. 잠시 뒤 다시 해 주세요.'], 429);
  $b = body_json(); $token = (string)(isset($b['token']) ? $b['token'] : ''); $pw = (string)(isset($b['password']) ? $b['password'] : '');
  if (strlen($token) < 20) out(['error' => '링크가 올바르지 않습니다.'], 400);
  if ($bad = pw_rule($pw)) out(['error' => $bad], 400);
  $list = staff_list(true); $i = null;
  foreach ($list as $k => $x) if (isset($x['invite']) && hash_equals((string)$x['invite'], $token)) { $i = $k; break; }
  if ($i === null) out(['error' => '이미 사용했거나 취소된 링크입니다. 관리자에게 다시 요청해 주세요.'], 404);
  if (!empty($list[$i]['inviteExp']) && time() * 1000 > $list[$i]['inviteExp']) out(['error' => '링크 기간(7일)이 지났습니다. 관리자에게 다시 요청해 주세요.'], 410);
  $list[$i]['pw'] = hash_pw($pw);
  unset($list[$i]['invite'], $list[$i]['inviteExp']);
  $list[$i]['joined'] = kst_today();
  $s = $list[$i];
  save_staff($list, '비밀번호 설정: ' . $s['name'], ['name' => $s['name'], 'email' => $s['email']]);
  out(['ok' => true, 'name' => $s['name'], 'token' => make_session($s['email']), 'hours' => SESSION_HOURS]);
}

/* 마인드맵(같은 나스) 입장권: Cloudflare판과 같은 형식 */
function ticket_no($who, $kind = 'mindmap') { return substr(sig($kind . '-no:' . $who), 0, 32); }
function make_ticket($who, $kind = 'mindmap') {
  $body = b64u(json_encode(['i' => ticket_no($who, $kind), 'x' => (time() + 90) * 1000, 'j' => bin2hex(random_bytes(8))]));
  return $body . '.' . sig($kind . ':' . $body);
}
function read_ticket($t, $people, $kind = 'mindmap') {
  $j = read_signed($t, $kind . ':');
  if (!$j || empty($j['i'])) return null;
  foreach ($people as $who) if (hash_equals(ticket_no($who, $kind), (string)$j['i'])) return $who;
  return null;
}
function auth_mindmap() {
  $b = body_json();
  $staff = staff_list(true); $list = [];
  foreach ($staff as $x) if (!empty($x['email']) && !empty($x['name'])) $list[] = ['e' => strtolower($x['email']), 'n' => $x['name']];
  $raw = array_values(array_filter(array_map(function ($x) { return isset($x['email']) ? $x['email'] : ''; }, $staff)));
  $cands = array_values(array_unique(array_merge($raw, array_column($list, 'e'), supers())));
  $u = who_is(read_ticket(isset($b['ticket']) ? $b['ticket'] : '', $cands));
  if (!$u) out(['error' => '입장 시간이 지났습니다. 관리자 화면에서 마인드맵을 다시 눌러 주세요.'], 401);
  $ue = strtolower($u['email']);
  if (!in_array($ue, array_column($list, 'e'), true)) $list[] = ['e' => $ue, 'n' => $u['name']];
  out(['user' => ['e' => $ue, 'n' => $u['name']], 'staff' => $list]);
}
/* 성과관리(KPI): GET → 입장권을 붙인 주소, POST {ticket} → 누구인지. Cloudflare판 functions/auth/kpi.js와 같은 형식 */
function auth_kpi($m) {
  $url = 'https://lgnas-ksr.duckdns.org:8821/admin/kpi/';
  if ($m === 'GET') {
    if (isset($_GET['check'])) out(['ok' => true]);
    $u = who_is(session_email());
    if (!$u) out(['error' => '로그인이 필요합니다.', 'login' => true], 401);
    out(['url' => $url . '#home=' . ($u['role'] === 'guest' ? 'guest' : make_ticket($u['email'], 'kpi'))]);
  }
  if ($m !== 'POST') out(['error' => '없는 주소입니다.'], 404);
  $b = body_json(); $raw = array_values(array_filter(array_map(function ($x) { return isset($x['email']) ? $x['email'] : ''; }, staff_list(true))));
  $u = who_is(read_ticket(isset($b['ticket']) ? $b['ticket'] : '', array_values(array_unique(array_merge($raw, supers()))), 'kpi'));
  if (!$u || $u['role'] === 'guest') out(['error' => '입장 시간이 지났습니다. 관리자 화면에서 KPI 관리를 다시 눌러 주세요.'], 401);
  out(['user' => ['e' => strtolower($u['email']), 'n' => $u['name']]]);
}
