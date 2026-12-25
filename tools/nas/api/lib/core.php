<?php
/* 사람과세상 홈페이지 중계 프로그램 (나스판) 공통
   Cloudflare Pages Functions(functions/)와 같은 일을 나스의 PHP로 합니다. PHP 7.4 이상.
   비밀값은 config.php(나스에만 있음, 저장소에 넣지 않음)에서 읽습니다. */

if (!defined('PNS_API')) { http_response_code(404); exit; }

const PNS_VERSION = '2026.12.25-1';
const REPOS = ['home' => 'home', 'media' => 'home-media', 'private' => 'home-archive'];
const SESSION_HOURS = 12;

/* ---------- 설정 ---------- */
function cfg($k, $def = '') {
  global $PNS_CFG;
  return isset($PNS_CFG[$k]) && $PNS_CFG[$k] !== '' ? $PNS_CFG[$k] : $def;
}
function data_dir() {
  $d = cfg('DATA_DIR', '');
  if (!$d) { http_response_code(500); exit('{"error":"DATA_DIR not set"}'); }
  if (!is_dir($d)) @mkdir($d, 0700, true);
  return rtrim($d, '/');
}

/* ---------- 요청·응답 ---------- */
$REQ = ['headers' => [], 'json' => null];
function req_header($name) {
  $k = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
  if ($name === 'Content-Type') return isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
  return isset($_SERVER[$k]) ? $_SERVER[$k] : '';
}
function method() { return strtoupper(isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET'); }
function raw_body() { static $b = null; if ($b === null) $b = (string)file_get_contents('php://input'); return $b; }
function body_json() {
  $j = json_decode(raw_body(), true);
  return is_array($j) ? $j : [];
}
function client_ip() {
  /* 나스 앞에 공유기·역방향 프록시가 있으면 그쪽이 알려 준 주소를 씀(설정에서 켤 때만) */
  if (cfg('TRUST_PROXY') === '1' && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) return trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
  return isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
}
function ua() { return isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : ''; }

/* 홈페이지(다른 주소)에서 부르므로 허용된 곳에만 CORS 허락. 로그인은 쿠키가 아니라 Authorization 머리글 */
function allowed_origins() {
  $base = ['https://www.pns.or.kr', 'https://pns.or.kr', 'https://pns-home.pages.dev', 'https://pnscoop.github.io', 'http://localhost:8811'];
  $extra = array_filter(array_map('trim', explode(',', cfg('EXTRA_ORIGINS', ''))));
  return array_merge($base, $extra);
}
function origin_ok($o) {
  return in_array($o, allowed_origins(), true) || preg_match('#^https://[a-z0-9-]+\.pns-home\.pages\.dev$#', $o);
}
function send_cors() {
  $o = req_header('Origin');
  if ($o && origin_ok($o)) {
    header('Access-Control-Allow-Origin: ' . $o);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Max-Age: 86400');
  }
}
function out($data, $status = 200, $extra = []) {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  foreach ($extra as $h) header($h);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function no_content() { http_response_code(204); exit; }
function redirect($url) { http_response_code(302); header('Location: ' . $url); header('Cache-Control: no-store'); header('Referrer-Policy: no-referrer'); exit; }
function clean($v, $max = 200) {
  $s = is_array($v) ? '' : (string)$v;
  $s = preg_replace('/[\x00-\x08\x0b\x0c\x0e-\x1f]/u', '', $s);
  return mb_substr(trim((string)$s), 0, $max, 'UTF-8');
}
function kst_now($fmt = 'Y-m-d H:i') { return gmdate($fmt, time() + 9 * 3600); }
function kst_today() { return gmdate('Y-m-d', time() + 9 * 3600); }
function new_id() { return gmdate('YmdHis', time() + 9 * 3600) . '-' . substr(base_convert(bin2hex(random_bytes(4)), 16, 36), 0, 5); }
function is_email($s) { return (bool)preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $s); }

/* ---------- 로봇·과다 요청 막기 ---------- */
const BOT_RE = '/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|kakaotalk-scrap|yeti|daum(oa)?|bingpreview|python|curl|wget|axios|node-fetch|go-http|java\/|okhttp|scrapy|httpclient|libwww|php\//i';
function is_bot() { $u = ua(); return $u === '' || preg_match(BOT_RE, $u); }
/* 같은 주소(IP 해시)에서 window초 동안 max번까지. 넘으면 true. 파일 하나에 몇 바이트씩만 씀 */
function rate_limited($bucket, $max, $window) {
  $dir = data_dir() . '/rate';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $key = substr(hash('sha256', $bucket . '|' . client_ip() . '|' . cfg('SESSION_SECRET')), 0, 24);
  $f = $dir . '/' . $key;
  $now = time(); $n = 0; $t0 = $now;
  $fp = @fopen($f, 'c+');
  if (!$fp) return false;
  flock($fp, LOCK_EX);
  $s = stream_get_contents($fp);
  if ($s && preg_match('/^(\d+) (\d+)$/', $s, $m)) { $t0 = (int)$m[1]; $n = (int)$m[2]; }
  if ($now - $t0 >= $window) { $t0 = $now; $n = 0; }
  $n++;
  ftruncate($fp, 0); rewind($fp); fwrite($fp, $t0 . ' ' . $n);
  flock($fp, LOCK_UN); fclose($fp);
  if (mt_rand(1, 500) === 1) rate_gc($dir);
  return $n > $max;
}
function rate_gc($dir) { foreach ((array)glob($dir . '/*') as $f) if (@filemtime($f) < time() - 86400) @unlink($f); }

/* ---------- 바깥으로 보내는 HTTP (GitHub·메일·Microsoft 등) ---------- */
function http($method, $url, $headers = [], $body = null, $timeout = 25) {
  $ch = curl_init($url);
  $h = [];
  foreach ($headers as $k => $v) $h[] = $k . ': ' . $v;
  curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $h,
    CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5,
    CURLOPT_HEADER => true, CURLOPT_USERAGENT => 'pns-nas-api/' . PNS_VERSION,
  ]);
  if (cfg('CA_BUNDLE') !== 'system') curl_setopt($ch, CURLOPT_CAINFO, PNS_DIR . '/cacert.pem');
  if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
  $res = curl_exec($ch);
  if ($res === false) { $e = curl_error($ch); curl_close($ch); throw new Exception('연결 실패: ' . $e); }
  $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
  $hs = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
  curl_close($ch);
  $rawH = substr($res, 0, $hs);
  /* 리디렉션을 따라갔으면 마지막 머리글만 */
  $blocks = preg_split("/\r\n\r\n/", trim($rawH));
  $last = end($blocks);
  $hdr = [];
  foreach (explode("\r\n", $last) as $line) { $p = strpos($line, ':'); if ($p) $hdr[strtolower(trim(substr($line, 0, $p)))] = trim(substr($line, $p + 1)); }
  return ['status' => $status, 'body' => substr($res, $hs), 'headers' => $hdr];
}
function http_json($method, $url, $headers = [], $data = null) {
  if ($data !== null && !is_string($data)) { $data = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); $headers['Content-Type'] = 'application/json'; }
  $r = http($method, $url, $headers, $data);
  $r['json'] = json_decode($r['body'], true);
  return $r;
}

/* ---------- GitHub ---------- */
class GhError extends Exception { public $status; function __construct($m, $s) { parent::__construct($m); $this->status = $s; } }
function gh($path, $method = 'GET', $body = null) {
  $r = http_json($method, (cfg('GH_API') ?: 'https://api.github.com') . $path, [
    'Authorization' => 'Bearer ' . cfg('GH_TOKEN'), 'Accept' => 'application/vnd.github+json', 'X-GitHub-Api-Version' => '2022-11-28',
  ], $body);
  if ($r['status'] >= 300) throw new GhError('GitHub ' . $r['status'] . ': ' . substr($r['body'], 0, 200), $r['status']);
  return $r['status'] === 204 ? null : $r['json'];
}
function owner() { return cfg('GH_OWNER', 'PNSCoop'); }
function gh_path($path) { return implode('/', array_map('rawurlencode', explode('/', $path))); }
function read_file($repo, $path) {
  try {
    $d = gh('/repos/' . owner() . '/' . $repo . '/contents/' . gh_path($path));
    return base64_decode(str_replace("\n", '', $d['content']));
  } catch (GhError $e) { if ($e->status === 404) return null; throw $e; }
}
/* 여러 파일을 한 커밋으로. files: [['path'=>, 'text'=>|'base64'=>|'delete'=>true]] */
function commit_files($repo, $files, $message, $author) {
  $base = '/repos/' . owner() . '/' . $repo . '/git';
  for ($attempt = 0; $attempt < 3; $attempt++) {
    try {
      $ref = gh("$base/ref/heads/main");
      $head = gh("$base/commits/" . $ref['object']['sha']);
      $tree = [];
      foreach ($files as $f) {
        if (!empty($f['delete'])) { $tree[] = ['path' => $f['path'], 'mode' => '100644', 'type' => 'blob', 'sha' => null]; continue; }
        $content = isset($f['base64']) ? $f['base64'] : base64_encode($f['text']);
        $blob = gh("$base/blobs", 'POST', ['content' => $content, 'encoding' => 'base64']);
        $tree[] = ['path' => $f['path'], 'mode' => '100644', 'type' => 'blob', 'sha' => $blob['sha']];
      }
      $t = gh("$base/trees", 'POST', ['base_tree' => $head['tree']['sha'], 'tree' => $tree]);
      $c = gh("$base/commits", 'POST', ['message' => $message, 'tree' => $t['sha'], 'parents' => [$ref['object']['sha']],
        'author' => ['name' => $author['name'] ?: $author['email'], 'email' => $author['email'], 'date' => gmdate('c')]]);
      gh("$base/refs/heads/main", 'PATCH', ['sha' => $c['sha']]);
      return $c['sha'];
    } catch (GhError $e) { if ($e->status === 422 && $attempt < 2) continue; throw $e; }
  }
}
function jtext($v) { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT); }

/* ---------- 직원 명단 (비공개 저장소 staff.json, 60초 보관) ---------- */
function staff_list($fresh = false) {
  $f = data_dir() . '/cache-staff.json';
  if (!$fresh && is_file($f) && filemtime($f) > time() - 60) { $j = json_decode((string)file_get_contents($f), true); if (is_array($j)) return $j; }
  $t = read_file(REPOS['private'], 'staff.json');
  $list = $t ? json_decode($t, true) : [];
  if (!is_array($list)) $list = [];
  @file_put_contents($f, json_encode($list, JSON_UNESCAPED_UNICODE), LOCK_EX);
  @chmod($f, 0600);
  return $list;
}
function save_staff($list, $msg, $who) {
  commit_files(REPOS['private'], [['path' => 'staff.json', 'text' => js_pretty($list)]], $msg, $who);
  @unlink(data_dir() . '/cache-staff.json');
}
/* JS의 JSON.stringify(x, null, 1)과 같은 모양(한 칸 들여쓰기) */
function js_pretty($v) {
  $s = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  return preg_replace_callback('/^( {4})+/m', function ($m) { return str_repeat(' ', strlen($m[0]) / 4); }, $s);
}
function supers() { return array_values(array_filter(array_map('trim', explode(',', strtolower(cfg('SUPER_ADMINS', '')))))); }
function who_is($email) {
  if (!$email) return null;
  $sup = supers();
  foreach (staff_list() as $x) {
    if ((isset($x['email']) && $x['email'] === $email) || (!empty($x['kakao']) && $x['kakao'] === $email) || (!empty($x['ids']) && in_array($email, $x['ids'], true))) {
      /* 임시 계정(게스트·단기 인력): exp(YYYY-MM-DD)가 지나면 로그인 막음 */
      if (!empty($x['exp']) && kst_today() > $x['exp']) return null;
      return ['name' => $x['name'], 'email' => $x['email'], 'role' => !empty($x['role']) ? $x['role'] : (in_array($x['email'], $sup, true) ? 'super' : 'writer')] + (!empty($x['exp']) ? ['exp' => $x['exp']] : []);
    }
  }
  if (in_array($email, $sup, true)) return ['name' => explode('@', $email)[0], 'email' => $email, 'role' => 'super'];
  return null;
}
function can_approve($u) { return $u && in_array($u['role'], ['super', 'admin', 'approver'], true); }
function can_staff($u) { return $u && in_array($u['role'], ['super', 'admin'], true); }

/* ---------- 서명·로그인 ---------- */
function b64u($s) { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function unb64u($s) { $s = strtr($s, '-_', '+/'); return base64_decode($s . str_repeat('=', (4 - strlen($s) % 4) % 4)); }
function sess_key() { return hash('sha256', 'pns-session:' . cfg('SESSION_SECRET'), true); }
function sig($data) { return hash_hmac('sha256', $data, sess_key()); }
function make_session($email) {
  $body = b64u(json_encode(['e' => $email, 'x' => (time() + SESSION_HOURS * 3600) * 1000]));
  return $body . '.' . sig($body);
}
function read_signed($tok, $prefix = '') {
  $p = explode('.', (string)$tok);
  if (count($p) !== 2 || !hash_equals(sig($prefix . $p[0]), $p[1])) return null;
  $j = json_decode(unb64u($p[0]), true);
  if (!is_array($j) || !isset($j['x']) || $j['x'] < time() * 1000) return null;
  return $j;
}
/* 관리자 화면은 로그인 토큰을 Authorization: Bearer 로 보냄 (홈페이지와 나스 주소가 달라 쿠키를 쓸 수 없음) */
function session_email() {
  $h = req_header('Authorization');
  if (!preg_match('/^Bearer\s+([\w-]+\.[0-9a-f]{64})$/', $h, $m)) return null;
  $j = read_signed($m[1]);
  return $j ? strtolower((string)$j['e']) : null;
}
function hash_pw($pw, $salt = null) {
  if ($salt === null) $salt = bin2hex(random_bytes(16));
  return ['s' => $salt, 'h' => hash_pbkdf2('sha256', $pw, $salt, 100000, 64)];
}
function pw_ok($s, $pw) { return $s && !empty($s['pw']['s']) && $pw !== '' && hash_equals($s['pw']['h'], hash_pbkdf2('sha256', $pw, $s['pw']['s'], 100000, 64)); }
function pw_rule($pw) {
  $pw = (string)$pw;
  if (mb_strlen($pw) < 8) return '비밀번호는 8자 이상으로 만들어 주세요.';
  if (!preg_match('/[A-Za-z]/', $pw) || !preg_match('/\d/', $pw)) return '비밀번호에 영문과 숫자를 함께 넣어 주세요.';
  return null;
}
function hmac_hex($secret, $msg) { return hash_hmac('sha256', $msg, $secret); }

/* ---------- 민감정보 암호화 (Cloudflare판 _crypt.js와 같은 형식: AES-256-GCM, iv.암호문+태그) ---------- */
function seal($text) {
  $key = hash('sha256', cfg('DONATE_KEY'), true); $iv = random_bytes(12); $tag = '';
  $ct = openssl_encrypt($text, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, '', 16);
  return base64_encode($iv) . '.' . base64_encode($ct . $tag);
}
function unseal($s) {
  $p = explode('.', (string)$s); if (count($p) !== 2) return null;
  $key = hash('sha256', cfg('DONATE_KEY'), true); $iv = base64_decode($p[0]); $all = base64_decode($p[1]);
  $pt = openssl_decrypt(substr($all, 0, -16), 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, substr($all, -16));
  return $pt === false ? null : $pt;
}

/* ---------- 메일 (Cloudflare판 sendMail과 같음) ---------- */
function send_mail($to, $subject, $text, $html = '') {
  if (!$to) return false;
  $en = preg_match('/^[\x00-\x7F■·]*$/u', $subject);
  $sign = $en ? "\n\nPeople & Society Social Cooperative\n+82-31-894-5120 · https://www.pns.or.kr/en/" : "\n\n사회적협동조합 사람과세상 드림\n대표전화 031-894-5120 · https://www.pns.or.kr";
  $subject = ($en ? '[People & Society] ' : '[사람과세상] ') . $subject; $text = (string)$text . $sign;
  try {
    if (cfg('MAIL_HOOK') && cfg('MAIL_HOOK_KEY')) {
      $r = http_json('POST', cfg('MAIL_HOOK'), [], ['key' => cfg('MAIL_HOOK_KEY'), 'to' => $to, 'subject' => $subject, 'text' => $text, 'html' => $html ?: '']);
      return !empty($r['json']['ok']);
    }
    if (cfg('RESEND_API_KEY') && cfg('MAIL_FROM')) {
      $b = ['from' => cfg('MAIL_FROM'), 'to' => [$to], 'subject' => $subject, 'text' => $text]; if ($html) $b['html'] = $html;
      $r = http_json('POST', 'https://api.resend.com/emails', ['Authorization' => 'Bearer ' . cfg('RESEND_API_KEY')], $b);
      return $r['status'] < 300;
    }
  } catch (Exception $e) {}
  return false;
}

/* ---------- 신청서 목록(inbox/<kind>.json) 고치기: 겹치면 다시 읽어 다시 시도 ---------- */
function update_inbox($kind, $mutate, $extra = [], $message = 'inbox') {
  $repo = REPOS['private']; $base = '/repos/' . owner() . "/$repo/git"; $path = "inbox/$kind.json";
  for ($attempt = 0; $attempt < 4; $attempt++) {
    $ref = gh("$base/ref/heads/main");
    $head = gh("$base/commits/" . $ref['object']['sha']);
    $list = [];
    try {
      $d = gh('/repos/' . owner() . "/$repo/contents/$path?ref=" . $ref['object']['sha']);
      $list = json_decode(base64_decode(str_replace("\n", '', $d['content'])), true) ?: [];
    } catch (GhError $e) { if ($e->status !== 404) throw $e; }
    $o = $mutate($list);
    $files = array_merge([['path' => $path, 'text' => js_pretty($o['list'])]], $extra, isset($o['extra']) ? $o['extra'] : []);
    $tree = [];
    foreach ($files as $f) {
      if (!empty($f['delete'])) { $tree[] = ['path' => $f['path'], 'mode' => '100644', 'type' => 'blob', 'sha' => null]; continue; }
      $blob = gh("$base/blobs", 'POST', ['content' => isset($f['base64']) ? $f['base64'] : base64_encode($f['text']), 'encoding' => 'base64']);
      $tree[] = ['path' => $f['path'], 'mode' => '100644', 'type' => 'blob', 'sha' => $blob['sha']];
    }
    $t = gh("$base/trees", 'POST', ['base_tree' => $head['tree']['sha'], 'tree' => $tree]);
    $c = gh("$base/commits", 'POST', ['message' => $message, 'tree' => $t['sha'], 'parents' => [$ref['object']['sha']],
      'author' => ['name' => 'homepage-form', 'email' => 'noreply@pns.or.kr', 'date' => gmdate('c')]]);
    try { gh("$base/refs/heads/main", 'PATCH', ['sha' => $c['sha'], 'force' => false]); return isset($o['result']) ? $o['result'] : null; }
    catch (GhError $e) { if ($e->status === 422 && $attempt < 3) continue; throw $e; }
  }
}
function read_inbox($kind) {
  try { $t = read_file(REPOS['private'], "inbox/$kind.json"); $j = $t ? json_decode($t, true) : []; return is_array($j) ? $j : []; } catch (Exception $e) { return []; }
}

/* ---------- 공개 데이터(data/*.json): 홈페이지 주소 대신 GitHub에서 읽음 (나스가 홈페이지에 못 닿아도 동작) ---------- */
function site_data($name) {
  $f = data_dir() . '/cache-site-' . preg_replace('/[^\w.-]/', '_', $name);
  if (is_file($f) && filemtime($f) > time() - 300) return json_decode((string)file_get_contents($f), true);
  $t = read_file(REPOS['home'], 'data/' . $name);
  if ($t !== null) @file_put_contents($f, $t, LOCK_EX);
  return $t ? json_decode($t, true) : null;
}
