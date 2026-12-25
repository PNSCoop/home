<?php
/* 상태 점검: ?r=/health  (비밀값은 '있음/없음'만 보여 줌)
   ?r=/health&net=1 이면 GitHub·메일 등 바깥 연결도 시험 */
if (!defined('PNS_API')) { http_response_code(404); exit; }

function health() {
  $ext = []; foreach (['curl', 'openssl', 'pdo_sqlite', 'mbstring', 'json', 'zlib'] as $e) $ext[$e] = extension_loaded($e);
  $dd = cfg('DATA_DIR'); $w = $dd && is_dir($dd) && is_writable($dd);
  $keys = []; foreach (['GH_TOKEN', 'SUPER_ADMINS', 'MAIL_HOOK', 'MAIL_HOOK_KEY', 'DONATE_KEY', 'NAS_SECRET', 'NAS_ENDPOINT', 'FILES_PUBLIC_BASE', 'PUBLIC_URL', 'MS_LOGIN_SECRET', 'FB_PAGE_TOKEN', 'GSC_KEY', 'BING_KEY'] as $k) $keys[$k] = cfg($k) !== '';
  $o = ['ok' => $ext['curl'] && $ext['openssl'] && $ext['pdo_sqlite'] && $w && $keys['GH_TOKEN'], 'version' => PNS_VERSION, 'php' => PHP_VERSION, 'ext' => $ext, 'dataWritable' => $w, 'geo' => $dd && is_file($dd . '/geo.mmdb'), 'keys' => $keys];
  if (!empty($_GET['net'])) {
    if (rate_limited('health', 10, 600)) out(['error' => '잠시 뒤 다시 해 주세요.'], 429);
    $net = [];
    $try = function ($name, $fn) use (&$net) { $t = microtime(true); try { $net[$name] = ['ok' => (bool)$fn(), 'ms' => (int)((microtime(true) - $t) * 1000)]; } catch (Throwable $e) { $net[$name] = ['ok' => false, 'error' => $e->getMessage()]; } };
    $try('github', function () { $r = gh('/repos/' . owner() . '/' . REPOS['private']); return !empty($r['private']); });
    $try('github_write', function () { $r = gh('/repos/' . owner() . '/' . REPOS['private']); return !empty($r['permissions']['push']); });
    $try('homepage', function () { $r = http('GET', 'https://www.pns.or.kr/robots.txt'); return $r['status'] === 200; });
    if (cfg('MAIL_HOOK')) $try('mail_hook', function () { $r = http('GET', cfg('MAIL_HOOK')); return $r['status'] < 500; });
    $try('stats_db', function () { require_once __DIR__ . '/stats.php'; stats_db(); return true; });
    $try('microsoft', function () { $r = http('GET', 'https://login.microsoftonline.com/common/discovery/v2.0/keys'); return $r['status'] === 200; });
    $o['net'] = $net;
  }
  out($o);
}
