<?php
/* Microsoft(회사 계정) 로그인 — Cloudflare판 functions/_ms.js와 같은 확인 절차
   켜는 법: config.php에 MS_LOGIN_SECRET(Entra 앱 '사람과세상 업무시스템'의 클라이언트 암호 값)을 넣고,
   Entra 앱 등록의 리디렉션 URI에 이 프로그램의 ?r=/auth/microsoft/callback 주소를 추가합니다(README 참고).
   나스판 차이: 홈페이지와 주소가 달라 쿠키 대신 토큰을 #뒤(서버 기록에 남지 않는 곳)에 붙여 관리자 화면으로 돌려보냄 */
if (!defined('PNS_API')) { http_response_code(404); exit; }

const MS_TENANT = 'd68ac32c-fbc6-4c26-9493-1fe091dc3c04';
const MS_CLIENT = '28205618-f411-40cd-a76a-1058abf561c9';
function ms_host() { return rtrim(cfg('MS_LOGIN_HOST', 'https://login.microsoftonline.com'), '/'); }
function self_url() { return rtrim(cfg('PUBLIC_URL'), '/') . '/'; }
function ms_back() { return cfg('MS_LOGIN_REDIRECT', self_url() . '?r=/auth/microsoft/callback'); }
function admin_url() { return cfg('ADMIN_URL', 'https://www.pns.or.kr/admin/'); }
function ms_ready() { return cfg('MS_LOGIN_SECRET') !== '' && cfg('PUBLIC_URL') !== ''; }
function cookie_path() { $d = rtrim(str_replace('\\', '/', dirname(isset($_SERVER['SCRIPT_NAME']) ? $_SERVER['SCRIPT_NAME'] : '/')), '/'); return ($d ?: '') . '/'; }

function ms_set_cookie($kind, $data) {
  $body = b64u(json_encode($data + ['x' => (time() + 600) * 1000]));
  header('Set-Cookie: pns_ms_' . $kind . '=' . $body . '.' . sig('ms-' . $kind . ':' . $body) . '; Path=' . cookie_path() . '; HttpOnly; Secure; SameSite=Lax; Max-Age=600', false);
}
function ms_clear_cookie($kind) { header('Set-Cookie: pns_ms_' . $kind . '=; Path=' . cookie_path() . '; HttpOnly; Secure; SameSite=Lax; Max-Age=0', false); }
function ms_read_cookie($kind) {
  $v = isset($_COOKIE['pns_ms_' . $kind]) ? $_COOKIE['pns_ms_' . $kind] : '';
  return read_signed($v, 'ms-' . $kind . ':');
}
/* 관리자 화면으로 돌려보내기: #ms=결과 (&t=로그인 토큰 | &l=연결 확인표) */
function ms_go($what, $extra = []) {
  $h = $what === '' && !$extra ? '' : '#ms=' . rawurlencode($what === '' ? 'ok' : $what);
  foreach ($extra as $k => $v) $h .= '&' . $k . '=' . rawurlencode($v);
  redirect(admin_url() . $h);
}

function ms_start_route() {
  if (empty($_GET['go'])) out(['on' => ms_ready(), 'nav' => true]);
  if (!ms_ready()) ms_go('server');
  $f = ['s' => b64u(random_bytes(32)), 'n' => b64u(random_bytes(32)), 'v' => b64u(random_bytes(48))];
  ms_set_cookie('f', $f);
  $q = ['client_id' => MS_CLIENT, 'response_type' => 'code', 'response_mode' => 'query', 'redirect_uri' => ms_back(), 'scope' => 'openid profile email',
    'state' => $f['s'], 'nonce' => $f['n'], 'code_challenge' => b64u(hash('sha256', $f['v'], true)), 'code_challenge_method' => 'S256'];
  if (!empty($_GET['pick'])) $q['prompt'] = 'select_account';
  redirect(ms_host() . '/' . MS_TENANT . '/oauth2/v2.0/authorize?' . http_build_query($q, '', '&', PHP_QUERY_RFC3986));
}

/* RSA 공개키(JWK n,e) → PEM */
function der_len($n) { if ($n < 128) return chr($n); $s = ''; while ($n > 0) { $s = chr($n & 255) . $s; $n >>= 8; } return chr(0x80 | strlen($s)) . $s; }
function der_int($b) { if (ord($b[0]) > 127) $b = "\0" . $b; return "\x02" . der_len(strlen($b)) . $b; }
function jwk_pem($n, $e) {
  $rsa = der_int(unb64u($n)) . der_int(unb64u($e));
  $rsa = "\x30" . der_len(strlen($rsa)) . $rsa;
  $bit = "\x03" . der_len(strlen($rsa) + 1) . "\0" . $rsa;
  $alg = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";
  $spki = "\x30" . der_len(strlen($alg . $bit)) . $alg . $bit;
  return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($spki), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

function ms_identity($code, $f) {
  $r = http('POST', ms_host() . '/' . MS_TENANT . '/oauth2/v2.0/token', ['Content-Type' => 'application/x-www-form-urlencoded'],
    http_build_query(['client_id' => MS_CLIENT, 'client_secret' => cfg('MS_LOGIN_SECRET'), 'grant_type' => 'authorization_code', 'code' => $code, 'redirect_uri' => ms_back(), 'code_verifier' => $f['v'], 'scope' => 'openid profile email']));
  $j = json_decode($r['body'], true) ?: [];
  if (empty($j['id_token'])) { preg_match('/AADSTS\d+/', (string)(isset($j['error_description']) ? $j['error_description'] : ''), $m); $n = $m ? $m[0] : ''; return ['error' => in_array($n, ['AADSTS7000222', 'AADSTS7000215'], true) ? 'key' : 'server', 'why' => 'token ' . $r['status'] . ' ' . $n]; }
  $P = explode('.', $j['id_token']);
  if (count($P) !== 3) return ['error' => 'server', 'why' => 'id_token'];
  $h = json_decode(unb64u($P[0]), true); $c = json_decode(unb64u($P[1]), true);
  if (!$h || !$c || (isset($h['alg']) ? $h['alg'] : '') !== 'RS256' || !is_string(isset($h['kid']) ? $h['kid'] : null)) return ['error' => 'server', 'why' => 'alg'];
  $iss = ms_host() . '/' . MS_TENANT . '/v2.0';
  $k = http_json('GET', ms_host() . '/' . MS_TENANT . '/discovery/v2.0/keys');
  $jwk = null;
  foreach ((array)(isset($k['json']['keys']) ? $k['json']['keys'] : []) as $x)
    if ($x['kid'] === $h['kid'] && $x['kty'] === 'RSA' && (empty($x['use']) || $x['use'] === 'sig') && (empty($x['issuer']) || str_replace('{tenantid}', MS_TENANT, $x['issuer']) === $iss)) { $jwk = $x; break; }
  if (!$jwk) return ['error' => 'server', 'why' => 'key'];
  if (openssl_verify($P[0] . '.' . $P[1], unb64u($P[2]), jwk_pem($jwk['n'], $jwk['e']), OPENSSL_ALGO_SHA256) !== 1) return ['error' => 'server', 'why' => 'signature'];
  if ((isset($c['iss']) ? $c['iss'] : '') !== $iss || (isset($c['tid']) ? $c['tid'] : '') !== MS_TENANT) return ['error' => 'company', 'why' => 'tenant'];
  if ((isset($c['aud']) ? $c['aud'] : '') !== MS_CLIENT || empty($f['n']) || (isset($c['nonce']) ? $c['nonce'] : '') !== $f['n']) return ['error' => 'server', 'why' => 'aud/nonce'];
  $t = time(); if (!(isset($c['exp']) && $c['exp'] > $t - 300) || (!empty($c['nbf']) && $c['nbf'] > $t + 300)) return ['error' => 'server', 'why' => 'time'];
  $upn = strtolower((string)(isset($c['preferred_username']) ? $c['preferred_username'] : ''));
  $guest = (!empty($c['idp']) && strpos($c['idp'], MS_TENANT) === false) || strpos($upn, '#ext#') !== false || (isset($c['acct']) && $c['acct'] === 1);
  if (!preg_match('/^[0-9a-f-]{36}$/', (string)(isset($c['oid']) ? $c['oid'] : ''))) return ['error' => 'server', 'why' => 'oid'];
  return ['oid' => $c['oid'], 'upn' => $upn, 'guest' => $guest];
}
function ms_free($list, $si, $id) {
  foreach ($list as $k => $x) if ($k !== $si && ((!empty($x['msid']) && $x['msid'] === $id['oid']) || ($id['upn'] && strtolower(isset($x['ms']) ? $x['ms'] : '') === $id['upn']))) return false;
  $s = $list[$si];
  return !empty($s['msid']) ? $s['msid'] === $id['oid'] : (empty($s['ms']) || strtolower($s['ms']) === $id['upn']);
}
function ms_find($list, $id) {
  $one = function ($f) use ($list) { $r = array_keys(array_filter($list, $f)); return count($r) === 1 ? $r[0] : null; };
  $a = $one(function ($x) use ($id) { return !empty($x['msid']) && $x['msid'] === $id['oid']; }); if ($a !== null) return $a;
  if (!$id['upn']) return null;
  foreach ([function ($x) use ($id) { return strtolower(isset($x['ms']) ? $x['ms'] : '') === $id['upn']; }, function ($x) use ($id) { return strtolower(isset($x['email']) ? $x['email'] : '') === $id['upn']; }] as $f) {
    $k = $one($f); if ($k !== null && ms_free($list, $k, $id)) return $k;
  }
  return null;
}
/* 팀즈 게스트(다른 회사·개인 MS 계정)는 직원 명단에 그 계정(ms)이 적혀 있고 role이 guest일 때만 허용(설정 MS_ALLOW_GUESTS=1) */
function guest_allowed($list, $k) { return $k !== null && cfg('MS_ALLOW_GUESTS') === '1' && (isset($list[$k]['role']) ? $list[$k]['role'] : '') === 'guest'; }

function ms_callback_route() {
  if (!ms_ready()) ms_go('server');
  $f = ms_read_cookie('f'); ms_clear_cookie('f');
  $state = isset($_GET['state']) ? $_GET['state'] : '';
  if (!$f || !$state || !hash_equals($f['s'], $state)) ms_go('expired');
  if (!empty($_GET['error'])) {
    preg_match('/AADSTS\d+/', (string)(isset($_GET['error_description']) ? $_GET['error_description'] : ''), $m); $n = $m ? $m[0] : '';
    ms_go($n === 'AADSTS65004' || ($_GET['error'] === 'access_denied' && !$n) ? '' : (preg_match('/^AADSTS(65001|90094|90095)$/', $n) ? 'consent' : (preg_match('/^AADSTS(50020|50105)$/', $n) ? 'company' : 'server')));
  }
  try {
    $id = ms_identity((string)(isset($_GET['code']) ? $_GET['code'] : ''), $f);
    if (isset($id['error'])) { error_log('ms-login ' . $id['why']); ms_go($id['error']); }
    $list = staff_list(true); $k = ms_find($list, $id);
    if ($id['guest'] && !guest_allowed($list, $k)) ms_go('company');
    if ($k === null) {
      $body = b64u(json_encode(['oid' => $id['oid'], 'upn' => $id['upn'], 'x' => (time() + 600) * 1000]));
      ms_go('new', ['l' => $body . '.' . sig('ms-l:' . $body)]);
    }
    if (!empty($list[$k]['exp']) && kst_today() > $list[$k]['exp']) ms_go('expired-account');
    if ((isset($list[$k]['msid']) ? $list[$k]['msid'] : '') !== $id['oid'] || (isset($list[$k]['ms']) ? $list[$k]['ms'] : '') !== $id['upn']) {
      $list[$k]['msid'] = $id['oid']; $list[$k]['ms'] = $id['upn'];
      save_staff($list, '회사 계정 연결: ' . $list[$k]['name'], ['name' => $list[$k]['name'], 'email' => $list[$k]['email']]);
    }
    ms_go('ok', ['t' => make_session($list[$k]['email'])]);
  } catch (Throwable $e) { error_log('ms-login ' . $e->getMessage()); ms_go('server'); }
}

function ms_link_route() {
  if (method() === 'GET') { $l = read_signed(isset($_GET['l']) ? $_GET['l'] : '', 'ms-l:'); out(['upn' => $l ? $l['upn'] : '']); }
  if (!ms_ready()) out(['error' => 'Microsoft 로그인이 아직 준비되지 않았습니다.'], 404);
  if (rate_limited('mslink', 20, 600)) out(['error' => '시도가 너무 많습니다. 잠시 뒤 다시 해 주세요.'], 429);
  $b = body_json();
  $id = read_signed(isset($b['l']) ? $b['l'] : '', 'ms-l:');
  if (!$id) out(['error' => '시간이 지났습니다. Microsoft로 로그인을 다시 눌러 주세요.'], 410);
  $email = strtolower(trim((string)(isset($b['email']) ? $b['email'] : ''))); $pw = (string)(isset($b['password']) ? $b['password'] : '');
  $list = staff_list(true); $k = null;
  foreach ($list as $i => $x) if ($email && isset($x['email']) && $x['email'] === $email) { $k = $i; break; }
  if ($k === null || !pw_ok($list[$k], $pw)) { slow_fail(); out(['error' => '이메일 또는 비밀번호가 맞지 않습니다.'], 401); }
  if (!ms_free($list, $k, $id)) out(['error' => '이 직원이나 회사 계정은 이미 다른 쪽과 연결되어 있습니다. 관리자에게 문의하세요.'], 409);
  $list[$k]['msid'] = $id['oid']; $list[$k]['ms'] = $id['upn'];
  save_staff($list, '회사 계정 연결: ' . $list[$k]['name'], ['name' => $list[$k]['name'], 'email' => $list[$k]['email']]);
  out(['ok' => true, 'name' => $list[$k]['name'], 'token' => make_session($list[$k]['email']), 'hours' => SESSION_HOURS]);
}
