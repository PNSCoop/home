<?php
/* 처음 설치 화면: config.php가 없을 때만, 나스와 같은 사무실 네트워크(사설 IP)에서만 열림.
   여기서 넣은 값은 나스의 config.php에만 저장되고 어디에도 보내지 않습니다. */
if (!defined('PNS_API')) { http_response_code(404); exit; }

function is_lan($ip) {
  if ($ip === '127.0.0.1' || $ip === '::1') return true;
  return (bool)filter_var($ip, FILTER_VALIDATE_IP) && !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
}
function setup_guess() {
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  $host = $_SERVER['HTTP_HOST'] ?? '';
  $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
  $self = ($https ? 'https' : 'http') . '://' . $host . $dir . '/';
  $parent = ($https ? 'https' : 'http') . '://' . $host . rtrim(dirname($dir), '/') . '/';
  $secret = '';
  $up = dirname(__DIR__, 2) . '/pns-upload.php';
  if (is_file($up) && preg_match('/\$SECRET\s*=\s*\'([^\']{24,})\'/', (string)file_get_contents($up), $m) && strpos($m[1], '여기에') !== 0) $secret = $m[1];
  return ['PUBLIC_URL' => $self, 'NAS_ENDPOINT' => is_file($up) ? $parent . 'pns-upload.php' : '', 'FILES_PUBLIC_BASE' => is_dir(dirname(__DIR__, 2) . '/첨부파일') ? $parent . '첨부파일' : '', 'NAS_SECRET' => $secret];
}

function setup_page() {
  global $PNS_CFG;
  header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store');
  $E = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); };
  $page = function ($body) { echo '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>사람과세상 중계 프로그램 설치</title><style>body{font-family:-apple-system,"Malgun Gothic",sans-serif;max-width:720px;margin:32px auto;padding:0 16px;color:#1f2427;line-height:1.6}h1{color:#1f3a5c;font-size:22px}label{display:block;margin:14px 0 4px;font-weight:700}small{display:block;color:#5b636b;font-weight:400}input,textarea{width:100%;padding:8px;border:1px solid #c9ced3;border-radius:6px;font:inherit;box-sizing:border-box}button{margin-top:20px;background:#1f3a5c;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:16px;font-weight:700}.box{background:#f3f6fb;border-radius:10px;padding:14px 16px}.req{color:#c2410c}fieldset{border:1px solid #e3e6ea;border-radius:10px;margin:18px 0;padding:6px 16px 16px}legend{font-weight:700;color:#1f3a5c}</style>' . $body . '</html>'; exit; };
  if (!empty($PNS_CFG['SESSION_SECRET'])) $page('<h1>설치가 끝났습니다</h1><p>설정을 바꾸려면 나스의 api 폴더에 있는 <b>config.php</b>를 메모장으로 고치세요. 상태 점검: <a href="?r=/health&amp;net=1">?r=/health&amp;net=1</a></p>');
  $fwd = !empty($_SERVER['HTTP_X_FORWARDED_FOR']) || !empty($_SERVER['HTTP_X_REAL_IP']) || !empty($_SERVER['HTTP_FORWARDED']);
  if ($fwd || !is_lan($_SERVER['REMOTE_ADDR'] ?? '')) $page('<h1>사무실 안에서 열어 주세요</h1><p>처음 설치는 보안을 위해 나스와 같은 사무실 인터넷에 연결된 컴퓨터에서만 할 수 있습니다. (지금 접속 주소: ' . $E(client_ip()) . ')</p><p>사무실 밖이라면 api 폴더의 <b>config.sample.php</b>를 <b>config.php</b>로 복사해 직접 채워도 됩니다.</p>');
  $g = setup_guess();
  $F = [
    ['기본', [
      ['GH_TOKEN', 'GitHub 토큰', '필수. PNSCoop의 home·home-media·home-archive 저장소 쓰기(Contents) + Actions 쓰기 권한. Cloudflare에 넣었던 값과 같아도 되고 새로 만들어도 됩니다.', 1],
      ['SUPER_ADMINS', '슈퍼관리자 이메일', '직원 명단에 없을 때만 쓰는 예비 슈퍼관리자. 쉼표로 여러 명.', 1],
      ['PUBLIC_URL', '이 프로그램 주소', '자동으로 채웠습니다. 끝에 / 까지.', 1],
    ]],
    ['메일 (신청 확인 메일·주간 리포트)', [
      ['MAIL_HOOK', '메일 보내기 주소(Apps Script 웹앱)', 'Cloudflare의 MAIL_HOOK와 같은 값', 0],
      ['MAIL_HOOK_KEY', '메일 보내기 키', 'Cloudflare의 MAIL_HOOK_KEY와 같은 값', 0],
    ]],
    ['후원 신청 주민·사업자번호 암호화', [
      ['DONATE_KEY', '암호화 키', 'Cloudflare의 DONATE_KEY와 꼭 같은 값이어야 이미 받은 번호를 볼 수 있습니다. 모르면 비워 두세요(새 신청부터 다시 설정).', 0],
    ]],
    ['나스 첨부파일·잔디 보관함 (자동으로 채웠습니다)', [
      ['NAS_SECRET', '나스 비밀값', 'pns-upload.php에 넣은 값', 0],
      ['NAS_ENDPOINT', 'pns-upload.php 주소', '', 0],
      ['FILES_PUBLIC_BASE', '첨부파일 공개 주소', '', 0],
    ]],
    ['선택 (쓰는 것만)', [
      ['MS_LOGIN_SECRET', 'Microsoft 로그인 클라이언트 암호', 'Microsoft 계정 로그인을 쓸 때만. Entra 앱에 이 프로그램 주소 + ?r=/auth/microsoft/callback 을 리디렉션 URI로 추가해야 합니다.', 0],
      ['FB_PAGE_ID', '페이스북 페이지 번호', '', 0], ['FB_PAGE_TOKEN', '페이스북 페이지 토큰', '', 0],
      ['GSC_KEY', '구글 서치 콘솔 서비스 계정 JSON', '', 0], ['BING_KEY', 'Bing 웹마스터 API 키', '', 0],
    ]],
  ];
  if (method() === 'POST') {
    $c = [];
    foreach ($F as $grp) foreach ($grp[1] as $f) { $v = trim((string)($_POST[$f[0]] ?? '')); if ($f[3] && $v === '') $page('<h1>빠진 값이 있습니다</h1><p>' . $E($f[1]) . '을(를) 넣어 주세요. <a href="javascript:history.back()">돌아가기</a></p>'); $c[$f[0]] = $v; }
    if (!preg_match('/^(gh[pousr]_|github_pat_)/', $c['GH_TOKEN'])) $page('<h1>GitHub 토큰 모양이 아닙니다</h1><p>ghp_ 또는 github_pat_ 로 시작하는 값을 넣어 주세요. <a href="javascript:history.back()">돌아가기</a></p>');
    $c['GH_OWNER'] = 'PNSCoop';
    $c['SESSION_SECRET'] = bin2hex(random_bytes(32));
    $c['DATA_DIR'] = __DIR__ . '/../_data_' . bin2hex(random_bytes(8));
    $c['DATA_DIR'] = realpath(dirname($c['DATA_DIR'])) . '/' . basename($c['DATA_DIR']);
    if (!@mkdir($c['DATA_DIR'], 0700, true)) $page('<h1>폴더를 만들지 못했습니다</h1><p>api 폴더에 쓰기 권한이 있는지 확인해 주세요.</p>');
    @file_put_contents($c['DATA_DIR'] . '/index.html', '');
    @file_put_contents($c['DATA_DIR'] . '/.htaccess', "Require all denied\nDeny from all\n");
    $php = "<?php\n/* 사람과세상 중계 프로그램 설정 (나스에만 둠. 저장소·메일·대화창에 올리지 말 것) */\nif (!defined('PNS_API')) { http_response_code(404); exit; }\nreturn " . var_export($c, true) . ";\n";
    if (@file_put_contents(dirname(__DIR__) . '/config.php', $php, LOCK_EX) === false) $page('<h1>config.php를 쓰지 못했습니다</h1><p>api 폴더에 쓰기 권한이 있는지 확인해 주세요.</p>');
    @chmod(dirname(__DIR__) . '/config.php', 0600);
    $page('<h1>설치가 끝났습니다</h1><div class="box"><p>이제 상태 점검을 눌러 모두 <b>ok: true</b>인지 확인해 주세요.</p><p><a href="?r=/health&amp;net=1">상태 점검 열기</a></p></div><p>이 창을 닫아도 됩니다. 실제 전환은 담당자가 홈페이지 설정을 바꿀 때 이루어집니다.</p>');
  }
  $h = '<h1>사람과세상 중계 프로그램 설치</h1><p class="box">Cloudflare 대신 이 나스가 로그인·관리자 저장·신청서·방문 통계를 맡을 때 쓰는 설정입니다. 지금 넣어도 홈페이지는 바뀌지 않습니다. 값은 이 나스의 config.php에만 저장됩니다.</p><form method="post" autocomplete="off">';
  foreach ($F as $grp) {
    $h .= '<fieldset><legend>' . $E($grp[0]) . '</legend>';
    foreach ($grp[1] as $f) {
      $val = $g[$f[0]] ?? ''; $multi = $f[0] === 'GSC_KEY';
      $h .= '<label>' . $E($f[1]) . ($f[3] ? ' <span class="req">*</span>' : '') . ($f[2] ? '<small>' . $E($f[2]) . '</small>' : '') . '</label>' .
        ($multi ? '<textarea name="' . $f[0] . '" rows="3"></textarea>' : '<input name="' . $f[0] . '" value="' . $E($val) . '"' . (preg_match('/TOKEN|KEY|SECRET/', $f[0]) ? ' type="password"' : '') . '>');
    }
    $h .= '</fieldset>';
  }
  $page($h . '<button>저장하고 설치 끝내기</button></form>');
}
