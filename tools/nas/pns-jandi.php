<?php
/* 사람과세상 관리자 화면 '잔디 보관함' → 나스에 보관한 잔디 글·첨부 읽기
   설치: 이 파일을 나스의 pns 폴더(pns-upload.php 옆)에 넣습니다. 비밀값은 pns-upload.php에 적어 둔 것을 그대로 읽어 씁니다.
   글과 첨부는 인터넷에서 닿지 않는 폴더(web 바깥의 'm10-01/jandi file')에 두고, 이 프로그램만 거쳐 나갑니다.
   관리자 화면이 Cloudflare에서 받은 입장권(15분 유효, 잔디 멤버 번호가 서명되어 있음)이 있어야 하고, 그 멤버가 참여한 방만 내줍니다. */
$ORIGINS = array('https://www.pns.or.kr', 'https://pns.or.kr', 'https://pns-home.pages.dev'); /* 관리자 화면 주소 */
$SECRET  = '';   /* 비워 두면 pns-upload.php의 값을 씀 */
$DATA    = '';   /* 비워 두면 'm10-01/jandi file' 폴더를 스스로 찾음 */

$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (in_array($origin, $ORIGINS, true)) { header('Access-Control-Allow-Origin: ' . $origin); }
header('Vary: Origin');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
@ini_set('display_errors', '0');
function out($code, $a) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function b64u($s) { return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4), true); }
function secretOf($own) {
  if ($own !== '') return $own;
  $t = @file_get_contents(__DIR__ . '/pns-upload.php');
  return $t && preg_match('/^\s*\$SECRET\s*=\s*([\'"])(.+?)\1\s*;/m', $t, $m) ? $m[2] : '';
}
function dataOf($own) {
  $c = $own !== '' ? array($own) : array();
  $starts = array(__DIR__); if (!empty($_SERVER['DOCUMENT_ROOT'])) $starts[] = $_SERVER['DOCUMENT_ROOT'];
  foreach ($starts as $d) for ($i = 0; $i < 8; $i++) { $c[] = $d . '/m10-01/jandi file'; $p = dirname($d); if ($p === $d) break; $d = $p; }
  foreach (array('/mnt/*', '/mnt/*/*', '/volume*', '/home', '/home/*', '/share', '/share/*') as $g) { $l = @glob($g . '/m10-01/jandi file', GLOB_ONLYDIR); if ($l) $c = array_merge($c, $l); }
  foreach ($c as $d) if (@is_readable($d . '/_jandi_web/index.json')) return $d;
  return '';
}
function readJson($p) { $t = @file_get_contents($p); $j = $t === false ? null : json_decode($t, true); return is_array($j) ? $j : null; }

$secret = secretOf($SECRET); $data = dataOf($DATA);
$act = isset($_GET['act']) ? $_GET['act'] : '';
/* 설치 확인용: 되는지 여부만 알려 줌 */
if ($act === 'ping') out(200, array('ok' => strlen($secret) >= 24 && $data !== '', 'secret' => strlen($secret) >= 24, 'data' => $data !== ''));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, array('error' => 'POST만 받습니다.'));
if (strlen($secret) < 24) out(500, array('error' => '나스 비밀값을 찾지 못했습니다(pns-upload.php 확인).'));
if ($data === '') out(500, array('error' => '나스에서 잔디 보관 폴더(m10-01/jandi file/_jandi_web)를 읽지 못했습니다.'));

$k = isset($_POST['k']) ? (string)$_POST['k'] : '';
if (!preg_match('/^([\w-]{10,600})\.([0-9a-f]{64})$/', $k, $m) || !hash_equals(hash_hmac('sha256', 'jandi1|' . $m[1], $secret), $m[2])) out(403, array('error' => '입장권이 맞지 않습니다. 화면을 새로 고쳐 주세요.', 'ticket' => true));
$t = json_decode(b64u($m[1]), true);
if (!is_array($t) || !isset($t['x']) || $t['x'] < time()) out(403, array('error' => '입장권 시간이 지났습니다.', 'ticket' => true));
$me = isset($t['m']) ? (int)$t['m'] : 0;
$w = $data . '/_jandi_web/';
$idx = readJson($w . 'index.json'); if (!$idx) out(500, array('error' => '방 목록을 읽지 못했습니다.'));

if ($act === 'members') { /* 직원 연결 표: 슈퍼관리자 입장권만 */
  if (empty($t['a'])) out(403, array('error' => '권한이 없습니다.'));
  $u = array(); foreach ($idx['users'] as $x) if (!empty($x['on'])) $u[] = array('id' => $x['id'], 'name' => $x['name']);
  out(200, array('users' => $u));
}
if ($me <= 0) out(403, array('error' => '잔디 멤버와 연결되지 않은 계정입니다.'));
$mine = array(); foreach ($idx['rooms'] as $r) if (in_array($me, $r['members'], true)) $mine[$r['id']] = $r;
if ($act === 'rooms') {
  $nm = array(); foreach ($idx['users'] as $x) $nm[$x['id']] = $x['name'];
  $o = array(); foreach ($mine as $r) {
    $who = array(); $oth = array(); foreach ($r['members'] as $i) { $n = isset($nm[$i]) ? $nm[$i] : '?'; $who[] = $n; if ($i !== $me) $oth[] = $n; }
    if (!empty($r['auto'])) $r['name'] = $oth ? implode(', ', $oth) : $nm[$me] . ' (혼자 남은 방)';
    unset($r['auto']); $r['members'] = $who; $o[] = $r;
  }
  out(200, array('at' => $idx['at'], 'rooms' => $o));
}
$room = isset($_POST['room']) ? (int)$_POST['room'] : 0;
if (!isset($mine[$room])) out(403, array('error' => '참여 중인 방이 아닙니다.'));
if ($act === 'msgs') {
  $s = @file_get_contents($w . 'r_' . $room . '.json'); if ($s === false) out(500, array('error' => '글을 읽지 못했습니다.'));
  header('Content-Type: application/json; charset=utf-8');
  if (function_exists('gzencode') && isset($_SERVER['HTTP_ACCEPT_ENCODING']) && strpos($_SERVER['HTTP_ACCEPT_ENCODING'], 'gzip') !== false && !ini_get('zlib.output_compression')) { $s = gzencode($s, 5); header('Content-Encoding: gzip'); }
  header('Content-Length: ' . strlen($s)); echo $s; exit;
}
if ($act === 'file') {
  $id = isset($_POST['id']) ? (string)$_POST['id'] : ''; $f = readJson($w . 'f_' . $room . '.json');
  if (!ctype_digit($id) || !$f || !isset($f[$id])) out(404, array('error' => '이 방에 없는 파일입니다.'));
  $n = $f[$id]['f'];
  if ($n === '' || $n[0] === '.' || $n[0] === '_' && strpos($n, '_jandi') === 0 || strpos($n, '/') !== false || strpos($n, '\\') !== false || strpos($n, "\0") !== false) out(400, array('error' => '잘못된 파일 이름입니다.'));
  $p = $data . '/' . $n;
  if (!is_file($p) && class_exists('Normalizer')) $p = $data . '/' . Normalizer::normalize($n, Normalizer::FORM_D);
  $h = is_file($p) ? @fopen($p, 'rb') : false; if (!$h) out(404, array('error' => '나스에서 파일을 찾지 못했습니다.'));
  @set_time_limit(0); while (ob_get_level()) ob_end_clean();
  header('Content-Type: application/octet-stream');
  header('Content-Disposition: attachment; filename="file"; filename*=UTF-8\'\'' . rawurlencode($f[$id]['n']));
  $size = filesize($p); if ($size > 0) header('Content-Length: ' . $size);
  while (!feof($h) && !connection_aborted()) { echo fread($h, 262144); flush(); }
  fclose($h); exit;
}
out(400, array('error' => '알 수 없는 요청입니다.'));
