<?php
/* 사람과세상 관리자 화면 → 나스 파일 받기 (조각 업로드, 용량 제한 없음)
   설치: 이 파일을 나스의 pns 폴더(첨부파일 폴더 바로 위)에 넣고, 아래 $SECRET을 Cloudflare의 NAS_SECRET과 같은 값으로 바꿉니다.
   관리자 화면이 Cloudflare에서 받은 서명(2시간 유효)이 있어야만 쓰고 지울 수 있습니다. */
$SECRET  = '여기에-긴-비밀값을-넣으세요';
$ORIGINS = ['https://pns-home.pages.dev'];          /* 관리자 화면 주소 */
$ROOT    = __DIR__ . '/첨부파일';

$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (in_array($origin, $ORIGINS, true)) { header('Access-Control-Allow-Origin: ' . $origin); header('Vary: Origin'); }
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($code, $a) { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['error' => 'POST만 받습니다.']);
if (strlen($SECRET) < 24 || strpos($SECRET, '여기에') === 0) out(500, ['error' => '나스 비밀값이 설정되지 않았습니다.']);
$act  = isset($_GET['act'])  ? $_GET['act']  : '';
$path = isset($_GET['path']) ? $_GET['path'] : '';
$exp  = isset($_GET['exp'])  ? intval($_GET['exp']) : 0;
$sig  = isset($_GET['sig'])  ? $_GET['sig']  : '';
if ($exp < time()) out(403, ['error' => '서명이 만료되었습니다. 다시 시도해 주세요.']);
if (!hash_equals(hash_hmac('sha256', $act . '|' . $path . '|' . $exp, $SECRET), $sig)) out(403, ['error' => '서명이 맞지 않습니다.']);

/* 쓸 수 있는 곳: 첨부파일/new/…, 첨부파일/share/… 만. 실행 파일·숨김 파일은 막음 */
if (!preg_match('#^(new|share)/#', $path) || strpos($path, '..') !== false || strpos($path, "\0") !== false || strpos($path, '\\') !== false || preg_match('#(^|/)\.#', $path)) out(400, ['error' => '허용되지 않은 위치입니다.']);
if (preg_match('/\.(php\d?|phtml|pht|phar|inc|htaccess|htpasswd|shtml|cgi|pl|py|sh|asp|aspx|jsp)$/i', $path)) out(400, ['error' => '올릴 수 없는 파일 형식입니다.']);
$full = $ROOT . '/' . $path;

if ($act === 'put') {
  $off = isset($_GET['off']) ? intval($_GET['off']) : 0;
  if (!is_dir(dirname($full)) && !mkdir(dirname($full), 0775, true)) out(500, ['error' => '폴더를 만들 수 없습니다(권한 확인).']);
  if ($off > 0 && (!file_exists($full) || filesize($full) !== $off)) out(409, ['error' => '이어 올릴 위치가 맞지 않습니다.', 'size' => file_exists($full) ? filesize($full) : 0]);
  $in = fopen('php://input', 'rb');
  $fp = fopen($full, $off === 0 ? 'wb' : 'ab');
  if (!$fp) out(500, ['error' => '파일을 쓸 수 없습니다(권한 확인).']);
  stream_copy_to_stream($in, $fp); fclose($fp); fclose($in);
  clearstatcache();
  out(200, ['ok' => true, 'size' => filesize($full)]);
}
if ($act === 'del') {
  if (is_dir($full)) {
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($full, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) { $f->isDir() ? @rmdir($f->getPathname()) : @unlink($f->getPathname()); }
    @rmdir($full);
  } elseif (file_exists($full)) { @unlink($full); }
  out(200, ['ok' => true]);
}
out(400, ['error' => '알 수 없는 요청입니다.']);
