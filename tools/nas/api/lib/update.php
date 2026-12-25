<?php
/* 나스판 스스로 고치기 (슈퍼관리자만): POST /api/nas-update {what:'code'|'geo'}
   code: GitHub PNSCoop/home 의 tools/nas/api/ 최신 파일을 받아 이 폴더에 덮어씀(설정·자료 폴더는 건드리지 않음, 이전 파일은 자료 폴더에 보관)
   → 나중에 고칠 일이 생겨도 나스에 파일을 다시 복사할 필요가 없음
   geo: 접속 지역 자료(DB-IP Lite) 받기/새로 받기 */
if (!defined('PNS_API')) { http_response_code(404); exit; }

function self_update($u) {
  if ($u['role'] !== 'super') out(['error' => '슈퍼관리자만 할 수 있습니다.'], 403);
  @set_time_limit(900);
  $b = body_json(); $what = $b['what'] ?? 'code';
  if ($what === 'geo') { require_once __DIR__ . '/mmdb.php'; out(geo_download()); }
  $ref = preg_match('/^[\w.\-\/]{1,80}$/', $b['ref'] ?? '') ? $b['ref'] : 'main';
  $tree = gh('/repos/' . owner() . '/home/git/trees/' . rawurlencode($ref) . '?recursive=1');
  $pre = 'tools/nas/api/'; $files = [];
  foreach ($tree['tree'] as $t) {
    if ($t['type'] !== 'blob' || strpos($t['path'], $pre) !== 0) continue;
    $rel = substr($t['path'], strlen($pre));
    if ($rel === 'config.php' || strpos($rel, '..') !== false || !preg_match('#^(lib/)?[\w.\-]+\.(php|pem|md|txt)$|^\.htaccess$#', $rel)) continue;
    $files[$rel] = $t['sha'];
  }
  if (!isset($files['index.php']) || !isset($files['lib/core.php'])) out(['error' => '받을 파일 목록이 이상합니다. 바꾸지 않았습니다.'], 502);
  $stage = data_dir() . '/update-' . gmdate('YmdHis'); @mkdir($stage . '/lib', 0700, true);
  foreach ($files as $rel => $sha) {
    $blob = gh('/repos/' . owner() . '/home/git/blobs/' . $sha);
    $body = base64_decode(str_replace("\n", '', $blob['content']));
    if (substr($rel, -4) === '.php' && strpos($body, '<?php') !== 0) out(['error' => '받은 파일이 이상합니다: ' . $rel], 502);
    file_put_contents($stage . '/' . $rel, $body);
  }
  /* 문법 확인이 가능하면(php 실행 파일이 있으면) 확인 */
  $bin = defined('PHP_BINARY') ? PHP_BINARY : '';
  if ($bin && is_executable($bin) && function_exists('exec') && stripos($bin, 'fpm') === false) {
    foreach (array_keys($files) as $rel) if (substr($rel, -4) === '.php') { $o = []; $rc = 0; @exec(escapeshellarg($bin) . ' -l ' . escapeshellarg($stage . '/' . $rel) . ' 2>&1', $o, $rc); if ($rc !== 0) out(['error' => '문법 오류가 있어 바꾸지 않았습니다: ' . $rel . ' ' . implode(' ', $o)], 502); }
  }
  $backup = data_dir() . '/backup-' . gmdate('YmdHis'); @mkdir($backup . '/lib', 0700, true);
  $changed = 0;
  foreach (array_keys($files) as $rel) {
    $dst = PNS_DIR . '/' . $rel; $src = $stage . '/' . $rel;
    if (is_file($dst) && hash_file('sha256', $dst) === hash_file('sha256', $src)) continue;
    if (is_file($dst)) copy($dst, $backup . '/' . $rel);
    if (!is_dir(dirname($dst))) @mkdir(dirname($dst), 0755, true);
    if (!@copy($src, $dst . '.new') || !@rename($dst . '.new', $dst)) out(['error' => '파일을 쓰지 못했습니다(쓰기 권한 확인): ' . $rel, 'backup' => basename($backup)], 500);
    $changed++;
  }
  foreach (array_keys($files) as $rel) @unlink($stage . '/' . $rel); @rmdir($stage . '/lib'); @rmdir($stage);
  if (function_exists('opcache_reset')) @opcache_reset();
  out(['ok' => true, 'changed' => $changed, 'files' => count($files), 'backup' => basename($backup), 'ref' => $ref]);
}
