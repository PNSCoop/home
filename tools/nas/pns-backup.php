<?php
/* 사람과세상 관리자 화면 '하드 백업' → 나스에 폴더째 보관 (조각 업로드·이어 올리기)
   설치: 이 파일을 나스의 pns 폴더(pns-upload.php 옆)에 넣습니다. 비밀값은 pns-upload.php에 적어 둔 것을 그대로 읽어 씁니다.
   보관 위치: 인터넷에서 닿지 않는 'm10-01/pns_hdd_backup' 폴더(없으면 만듦). 이 프로그램만 거쳐 나갑니다.
   관리자 화면이 Cloudflare에서 받은 입장권(올린 사람 이메일·슈퍼관리자 여부가 서명됨)이 있어야 하고,
   올린 사람 본인과 슈퍼관리자만 그 백업을 볼 수 있습니다. */
$ORIGINS = array('https://www.pns.or.kr', 'https://pns.or.kr', 'https://pns-home.pages.dev'); /* 관리자 화면 주소 */
$SECRET  = '';   /* 비워 두면 pns-upload.php의 값을 씀 */
$DATA    = '';   /* 비워 두면 'm10-01' 폴더를 스스로 찾아 그 안에 'pns_hdd_backup'을 씀 */

$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (in_array($origin, $ORIGINS, true)) { header('Access-Control-Allow-Origin: ' . $origin); header('Access-Control-Allow-Methods: POST, OPTIONS'); header('Access-Control-Allow-Headers: Content-Type'); }
header('Vary: Origin');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;
@ini_set('display_errors', '0');
@set_time_limit(0);
function out($code, $a) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); $s = json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  if (strlen($s) > 20000 && function_exists('gzencode') && isset($_SERVER['HTTP_ACCEPT_ENCODING']) && strpos($_SERVER['HTTP_ACCEPT_ENCODING'], 'gzip') !== false && !ini_get('zlib.output_compression')) { $s = gzencode($s, 5); header('Content-Encoding: gzip'); }
  echo $s; exit; }
function b64u($s) { return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4), true); }
function secretOf($own) {
  if ($own !== '') return $own;
  $t = @file_get_contents(__DIR__ . '/pns-upload.php');
  return $t && preg_match('/^\s*\$SECRET\s*=\s*([\'"])(.+?)\1\s*;/m', $t, $m) ? $m[2] : '';
}
function dataOf($own) {
  if ($own !== '') return $own;
  $c = array(); $starts = array(__DIR__); if (!empty($_SERVER['DOCUMENT_ROOT'])) $starts[] = $_SERVER['DOCUMENT_ROOT'];
  foreach ($starts as $d) for ($i = 0; $i < 8; $i++) { $c[] = $d . '/m10-01'; $p = dirname($d); if ($p === $d) break; $d = $p; }
  foreach (array('/mnt/*', '/mnt/*/*', '/volume*', '/home', '/home/*', '/share', '/share/*') as $g) { $l = @glob($g . '/m10-01', GLOB_ONLYDIR); if ($l) $c = array_merge($c, $l); }
  global $DIAG; $DIAG = array('m10' => false, 'm10w' => false, 'dir' => false, 'dirw' => false);
  foreach ($c as $d) if (@is_dir($d . '/pns_hdd_backup')) { $DIAG['m10'] = $DIAG['dir'] = true; if (@is_writable($d . '/pns_hdd_backup')) { $DIAG['dirw'] = true; return $d . '/pns_hdd_backup'; } }
  foreach ($c as $d) if (@is_dir($d)) { $DIAG['m10'] = true; if (@is_writable($d)) { $DIAG['m10w'] = true; return $d . '/pns_hdd_backup'; } }
  return '';
}
function readJson($p) { $t = @file_get_contents($p); $j = $t === false ? null : json_decode($t, true); return is_array($j) ? $j : null; }
function writeJson($p, $a) { $t = $p . '.tmp' . mt_rand(); file_put_contents($t, json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)); @rename($t, $p); }
/* 백업 안 경로: 'a/b/c.txt' 꼴만. 위로 올라가기·숨은 제어문자 막음 */
function relOk($p) {
  if (!is_string($p) || $p === '' || strlen($p) > 1500 || strpos($p, "\0") !== false || strpos($p, '\\') !== false || $p[0] === '/') return false;
  foreach (explode('/', $p) as $s) if ($s === '' || $s === '.' || $s === '..' || preg_match('/[\x00-\x1f]/', $s)) return false;
  return true;
}
function setOk($s) { return is_string($s) && $s !== '' && strlen($s) <= 120 && relOk($s) && strpos($s, '/') === false && $s[0] !== '_' && $s[0] !== '.'; }
function ownerOk($o) { return is_string($o) && preg_match('/^[0-9a-f]{16}$/', $o); }

$secret = secretOf($SECRET); $root = dataOf($DATA);
$act = isset($_GET['act']) ? $_GET['act'] : '';
if ($act === 'ping') out(200, array('ok' => strlen($secret) >= 24 && $root !== '', 'secret' => strlen($secret) >= 24, 'data' => $root !== '', 'check' => $DIAG));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, array('error' => 'POST만 받습니다.'));
if (strlen($secret) < 24) out(500, array('error' => '나스 비밀값을 찾지 못했습니다(pns-upload.php 확인).'));
if ($root === '') out(500, array('error' => '나스에서 보관 폴더(m10-01)를 찾지 못했습니다.'));
if (!is_dir($root) && !@mkdir($root, 0770, true)) out(500, array('error' => '보관 폴더를 만들 수 없습니다(권한 확인).'));
if (!file_exists($root . '/.htaccess')) @file_put_contents($root . '/.htaccess', "Require all denied\nDeny from all\n");

/* 입장권: 본문(k) 또는 주소(k) — 큰 조각 올릴 때는 주소에 실음 */
$k = isset($_POST['k']) ? (string)$_POST['k'] : (isset($_GET['k']) ? (string)$_GET['k'] : '');
if (!preg_match('/^([\w-]{10,800})\.([0-9a-f]{64})$/', $k, $m) || !hash_equals(hash_hmac('sha256', 'backup1|' . $m[1], $secret), $m[2])) out(403, array('error' => '입장권이 맞지 않습니다. 화면을 새로 고쳐 주세요.', 'ticket' => true));
$t = json_decode(b64u($m[1]), true);
if (!is_array($t) || !isset($t['x']) || $t['x'] < time()) out(403, array('error' => '입장권 시간이 지났습니다.', 'ticket' => true));
$me = isset($t['o']) ? (string)$t['o'] : ''; $sup = !empty($t['a']);
if (!ownerOk($me)) out(403, array('error' => '입장권이 맞지 않습니다.'));
$mine = $root . '/' . $me;
if (!is_dir($mine)) { @mkdir($mine, 0770, true); }
writeJson($mine . '/_owner.json', array('email' => isset($t['e']) ? $t['e'] : '', 'name' => isset($t['n']) ? $t['n'] : '', 'seen' => date('c')));

/* 읽을 수 있는 주인: 본인, 슈퍼관리자는 전부 */
function ownerFor($want) {
  global $me, $sup;
  if ($want === '' || $want === $me) return $me;
  if (!$sup || !ownerOk($want)) out(403, array('error' => '본인이 올린 백업만 볼 수 있습니다.'));
  return $want;
}
function scanSet($dir) {
  $o = array(); $n = strlen($dir) + 1;
  if (!is_dir($dir)) return $o;
  $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::SELF_FIRST);
  foreach ($it as $f) { if ($f->isFile()) $o[] = array(substr($f->getPathname(), $n), $f->getSize(), $f->getMTime()); }
  return $o;
}
function setInfo($owner, $set) {
  global $root; $meta = readJson("$root/$owner/_sets/$set.json") ?: array();
  $idx = "$root/$owner/_sets/$set.idx.json";
  $files = (is_file($idx) && !is_file("$root/$owner/_sets/$set.dirty")) ? readJson($idx) : null;
  if (!is_array($files)) { $files = scanSet("$root/$owner/$set"); @mkdir("$root/$owner/_sets", 0770, true); writeJson($idx, $files); @unlink("$root/$owner/_sets/$set.dirty"); }
  return array($meta, $files);
}

$b = array(); if (isset($_SERVER['CONTENT_TYPE']) && stripos($_SERVER['CONTENT_TYPE'], 'application/json') !== false) { $b = json_decode(file_get_contents('php://input'), true); if (!is_array($b)) $b = array(); }
$P = function ($n, $d = '') use ($b) { return isset($b[$n]) ? $b[$n] : (isset($_POST[$n]) ? $_POST[$n] : (isset($_GET[$n]) ? $_GET[$n] : $d)); };

/* 목록: 내 백업(슈퍼관리자는 모두) */
if ($act === 'sets') {
  $owners = $sup ? array_values(array_filter(array_map('basename', glob($root . '/*', GLOB_ONLYDIR) ?: array()), 'ownerOk')) : array($me);
  $o = array();
  foreach ($owners as $ow) {
    $who = readJson("$root/$ow/_owner.json") ?: array();
    foreach (glob("$root/$ow/*", GLOB_ONLYDIR) ?: array() as $d) {
      $s = basename($d); if (!setOk($s)) continue;
      $meta = readJson("$root/$ow/_sets/$s.json") ?: array();
      $o[] = array('owner' => $ow, 'who' => isset($who['name']) ? $who['name'] : '', 'set' => $s, 'at' => isset($meta['at']) ? $meta['at'] : '', 'last' => isset($meta['last']) ? $meta['last'] : '', 'done' => isset($meta['done']) ? $meta['done'] : '', 'files' => isset($meta['files']) ? $meta['files'] : 0, 'bytes' => isset($meta['bytes']) ? $meta['bytes'] : 0, 'mine' => $ow === $me);
    }
  }
  out(200, array('me' => $me, 'super' => $sup, 'sets' => $o));
}
/* 파일 목록(탐색·검색용) */
if ($act === 'files') {
  $ow = ownerFor((string)$P('owner')); $set = (string)$P('set');
  if (!setOk($set) || !is_dir("$root/$ow/$set")) out(404, array('error' => '없는 백업입니다.'));
  list($meta, $files) = setInfo($ow, $set);
  out(200, array('owner' => $ow, 'set' => $set, 'meta' => $meta, 'files' => $files));
}
/* 이어 올리기 확인: 이미 있는 파일 크기·시각 */
if ($act === 'stat') {
  $set = (string)$P('set'); if (!setOk($set)) out(400, array('error' => '백업 이름이 맞지 않습니다.'));
  $dir = "$mine/$set"; $have = array();
  foreach ((array)$P('paths', array()) as $p) { if (!relOk($p)) continue; $f = "$dir/$p"; if (is_file($f)) $have[$p] = array(filesize($f), filemtime($f)); }
  out(200, array('have' => $have ?: new stdClass));
}
/* 시작/끝 기록 */
if ($act === 'begin' || $act === 'done') {
  $set = (string)$P('set'); if (!setOk($set)) out(400, array('error' => '백업 이름이 맞지 않습니다.'));
  @mkdir("$mine/$set", 0770, true); @mkdir("$mine/_sets", 0770, true);
  $mf = "$mine/_sets/$set.json"; $meta = readJson($mf) ?: array('at' => date('c'));
  if ($act === 'begin') { $meta['last'] = date('c'); $meta['total'] = (int)$P('files', 0); $meta['totalBytes'] = (float)$P('bytes', 0); $meta['src'] = substr((string)$P('src', ''), 0, 400); }
  else { $meta['done'] = date('c'); $fl = scanSet("$mine/$set"); writeJson("$mine/_sets/$set.idx.json", $fl); @unlink("$mine/_sets/$set.dirty"); $meta['files'] = count($fl); $sum = 0; foreach ($fl as $x) $sum += $x[1]; $meta['bytes'] = $sum; }
  writeJson($mf, $meta); out(200, array('ok' => true, 'meta' => $meta));
}
/* 조각 올리기: ?act=put&k=&set=&p=&off=&mt= (본문=조각) */
if ($act === 'put') {
  $set = (string)$P('set'); $p = (string)$P('p'); $off = (int)$P('off', 0); $mt = (int)$P('mt', 0);
  if (!setOk($set) || !relOk($p)) out(400, array('error' => '허용되지 않은 경로입니다.'));
  $full = "$mine/$set/$p";
  if (!is_dir(dirname($full)) && !@mkdir(dirname($full), 0770, true)) out(500, array('error' => '폴더를 만들 수 없습니다(권한 확인).'));
  clearstatcache();
  $cur = is_file($full) ? filesize($full) : 0;
  if ($off > 0 && $cur !== $off) out(409, array('error' => '이어 올릴 위치가 맞지 않습니다.', 'size' => $cur));
  $in = fopen('php://input', 'rb'); $fp = @fopen($full, $off === 0 ? 'wb' : 'ab');
  if (!$fp) out(500, array('error' => '파일을 쓸 수 없습니다(권한 확인).'));
  stream_copy_to_stream($in, $fp); fclose($fp); fclose($in); clearstatcache();
  if ($mt > 0 && (int)$P('last', 0)) @touch($full, $mt);
  @touch("$mine/_sets/$set.dirty");
  out(200, array('ok' => true, 'size' => filesize($full)));
}
/* 내려받기: 양식(POST)으로 받아 바로 저장 */
if ($act === 'get') {
  $ow = ownerFor((string)$P('owner')); $set = (string)$P('set'); $p = (string)$P('p');
  if (!setOk($set) || !relOk($p)) out(400, array('error' => '허용되지 않은 경로입니다.'));
  $full = "$root/$ow/$set/$p"; if (!is_file($full)) out(404, array('error' => '없는 파일입니다.'));
  $name = basename($p); $size = filesize($full);
  $inline = (string)$P('view') === '1' && preg_match('/\.(jpe?g|png|gif|webp|pdf|txt)$/i', $name);
  $types = array('jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif', 'webp' => 'image/webp', 'pdf' => 'application/pdf', 'txt' => 'text/plain; charset=utf-8');
  $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
  header('Content-Type: ' . ($inline && isset($types[$ext]) ? $types[$ext] : 'application/octet-stream'));
  header("Content-Disposition: " . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($name));
  header('Content-Security-Policy: sandbox; default-src none; img-src data: blob:; style-src unsafe-inline');
  header('Content-Length: ' . $size);
  while (ob_get_level()) ob_end_clean();
  readfile($full); exit;
}
/* 지우기: 본인 백업(슈퍼관리자는 모두). 폴더 통째 또는 파일 하나 */
if ($act === 'del') {
  $ow = ownerFor((string)$P('owner')); $set = (string)$P('set'); $p = (string)$P('p', '');
  if (!setOk($set)) out(400, array('error' => '백업 이름이 맞지 않습니다.'));
  $target = $p === '' ? "$root/$ow/$set" : (relOk($p) ? "$root/$ow/$set/$p" : '');
  $meta0 = "$root/$ow/_sets/$set.json";
  if ($target === '' || (!file_exists($target) && !($p === '' && file_exists($meta0)))) out(404, array('error' => '없는 항목입니다.'));
  if (!file_exists($target)) { }
  elseif (is_dir($target)) {
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($target, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) { $f->isDir() ? @rmdir($f->getPathname()) : @unlink($f->getPathname()); }
    @rmdir($target);
  } else @unlink($target);
  if ($p === '') { foreach (array('json', 'idx.json', 'dirty') as $x) @unlink("$root/$ow/_sets/$set.$x"); }
  else @touch("$root/$ow/_sets/$set.dirty");
  out(200, array('ok' => true));
}
out(400, array('error' => '알 수 없는 요청입니다.'));
