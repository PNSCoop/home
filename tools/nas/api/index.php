<?php
/* 사람과세상 홈페이지 중계 프로그램 (나스판) — 들어오는 곳 하나
   주소: https://<나스>/…/api/?r=/api/me  처럼 r 에 Cloudflare판과 같은 경로를 넣어 부릅니다.
   설치·전환 방법: README.md */
define('PNS_API', 1);
define('PNS_DIR', __DIR__);
error_reporting(E_ALL & ~E_NOTICE & ~E_DEPRECATED);
ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

$PNS_CFG = [];
if (is_file(__DIR__ . '/config.php')) $PNS_CFG = (array)(include __DIR__ . '/config.php');
require __DIR__ . '/lib/core.php';

$route = isset($_GET['r']) ? '/' . trim((string)$_GET['r'], '/') : '/';
if ($route === '/' && !empty($_SERVER['PATH_INFO'])) $route = '/' . trim($_SERVER['PATH_INFO'], '/');

/* 설정 전: 설치 화면만 */
if (empty($PNS_CFG['SESSION_SECRET'])) { require __DIR__ . '/lib/setup.php'; setup_page(); exit; }

send_cors();
if (method() === 'OPTIONS') no_content();

try {
  if ($route === '/health') { require __DIR__ . '/lib/health.php'; health(); }
  if ($route === '/setup') { require __DIR__ . '/lib/setup.php'; setup_page(); exit; }
  if ($route === '/t') { require __DIR__ . '/lib/stats.php'; track(); }
  if (strpos($route, '/form/') === 0) { require __DIR__ . '/lib/forms.php'; form_route(substr($route, 6)); }
  if (strpos($route, '/auth/') === 0) { require __DIR__ . '/lib/auth.php'; auth_route(substr($route, 6)); }
  if ($route === '/cron/weekly') { require __DIR__ . '/lib/stats.php'; require __DIR__ . '/lib/weekly.php'; cron_weekly(); }
  if (strpos($route, '/api/') === 0) {
    $email = session_email();
    $USER = who_is($email);
    if (!$USER) out(['error' => $email ? '관리자 명단에 없는 계정입니다: ' . $email : '로그인이 필요합니다.', 'login' => true], 401);
    require __DIR__ . '/lib/api.php';
    api_route(substr($route, 5), $USER);
  }
  out(['error' => '없는 주소입니다.'], 404);
} catch (Throwable $e) {
  error_log('pns-api ' . $route . ' ' . $e->getMessage());
  out(['error' => '중계 프로그램 오류: ' . $e->getMessage()], 500);
}
