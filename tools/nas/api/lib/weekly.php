<?php
/* 주간 운영 리포트 — Cloudflare판 functions/_weekly.js와 같은 내용
   보내기: GitHub Actions(weekly-report.yml)가 월요일 아침 ?r=/cron/weekly 를 부름(월요일에만, 주마다 한 번만) */
if (!defined('PNS_API')) { http_response_code(404); exit; }

const W_SRC = ['direct' => '직접 방문·즐겨찾기', 'naver-search' => '네이버 검색', 'naver' => '네이버(블로그·카페 등)', 'google' => '구글', 'daum' => '다음', 'kakao' => '카카오톡·카카오', 'bing' => '빙', 'facebook' => '페이스북', 'instagram' => '인스타그램', 'youtube' => '유튜브', 'newsletter' => '뉴스레터', 'blog' => '블로그', 'other' => '그 밖의 사이트'];
const W_KIND = [['partner', '사업제휴(협업 제안)'], ['apply', '입사 지원'], ['pool', '전문가 풀 등록'], ['donate', '후원 신청'], ['check', '자가진단 결과'], ['subscribe', '모집 알림 신청']];
const W_BOARD = ['notice' => '공지사항', 'insight' => '인사이트 칼럼', 'news' => '사회연대경제 소식', 'data' => '자료실', 'blog' => '블로그', 'press' => '보도자료·뉴스레터'];

function last_week() {
  $today = kst_today(); $dow = ((int)gmdate('w', strtotime($today . ' UTC')) + 6) % 7;
  $mon = shift_day($today, -$dow);
  return ['from' => shift_day($mon, -7), 'to' => shift_day($mon, -1), 'today' => $today, 'thisMon' => $mon];
}
function weekly_recipients() {
  try { $t = read_file(REPOS['private'], 'report.json'); $j = $t ? json_decode($t, true) : []; return array_values(array_filter((array)($j['weekly']['to'] ?? []), 'is_email')); } catch (Exception $e) { return []; }
}
function weekly_build() {
  $W = last_week(); $from = $W['from']; $to = $W['to']; $pfrom = shift_day($from, -7); $pto = shift_day($from, -1);
  $E = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }; $N = function ($x) { return number_format((int)$x); };
  $visits = null; $pages = $srcs = $miss = $chatMiss = [];
  try {
    $tot = function ($f, $t) { return q_one("SELECT COUNT(*) pv, COUNT(DISTINCT day||vid) v, SUM(newv) nv FROM hits WHERE kind='pv' AND day BETWEEN ? AND ?", [$f, $t]); };
    $c = $tot($from, $to); $p = $tot($pfrom, $pto);
    $visits = ['pv' => (int)$c['pv'], 'v' => (int)$c['v'], 'nv' => (int)$c['nv'], 'pv0' => (int)$p['v']];
    $pages = q_all("SELECT path k, MAX(title) t, COUNT(*) c FROM hits WHERE kind='pv' AND day BETWEEN ? AND ? GROUP BY path ORDER BY c DESC LIMIT 5", [$from, $to]);
    $srcs = q_all("SELECT CASE WHEN src LIKE 'other:%' THEN 'other' ELSE src END k, COUNT(*) c FROM hits WHERE kind='pv' AND src<>'internal' AND day BETWEEN ? AND ? GROUP BY k ORDER BY c DESC LIMIT 5", [$from, $to]);
    $miss = q_all("SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='404' AND day BETWEEN ? AND ? GROUP BY label ORDER BY c DESC LIMIT 5", [$from, $to]);
    $chatMiss = q_all("SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat-miss' AND day BETWEEN ? AND ? GROUP BY label ORDER BY c DESC LIMIT 5", [$from, $to]);
  } catch (Exception $e) { $visits = null; }
  $inW = function ($x) use ($from, $to) { $d = substr((string)($x['at'] ?? ''), 0, 10); return $d >= $from && $d <= $to; };
  $rows = []; $inbox = [];
  foreach (W_KIND as $kk) { $L = read_inbox($kk[0]); $inbox[$kk[0]] = $L; $rows[] = ['name' => $kk[1], 'week' => count(array_filter($L, $inW)), 'open' => $kk[0] === 'subscribe' ? null : count(array_filter($L, function ($x) { return ($x['status'] ?? '') === 'new'; }))]; }
  $partners = array_map(function ($x) { return ($x['org'] ?? '') . (!empty($x['interest']) ? ' — ' . $x['interest'] : ''); }, array_values(array_filter($inbox['partner'], $inW)));
  $thisSun = shift_day($W['thisMon'], 6); $postedBy = []; $closing = [];
  foreach (W_BOARD as $b => $bn) {
    $d = site_data($b . '.json'); if (!$d) continue;
    foreach ((array)($d['posts'] ?? []) as $p) {
      if (($p['d'] ?? '') >= $from && ($p['d'] ?? '') <= $to) $postedBy[$bn] = ($postedBy[$bn] ?? 0) + 1;
      if (isset($p['r']) && is_array($p['r']) && !empty($p['r']['e']) && $p['r']['e'] >= $W['today'] && $p['r']['e'] <= $thisSun) $closing[] = ['t' => $p['t'], 'e' => $p['r']['e'], 'u' => 'https://www.pns.or.kr/board/p/' . $b . '/' . rawurlencode($p['id'])];
    }
  }
  $pct = function ($a, $b) { if (!$b) return ''; $v = round(($a - $b) / $b * 100); return ($v >= 0 ? '+' : '') . $v . '%'; };
  $fmt = function ($d) { return str_replace('-', '.', substr($d, 5)); };
  $H = []; $T = [];
  $h2 = function ($t) use (&$H, &$T, $E) { $H[] = '<h2 style="font-size:16px;margin:24px 0 8px;color:#1f3a5c">' . $E($t) . '</h2>'; $T[] = "\n■ " . $t; };
  $li = function ($L) use (&$H, &$T, $E) { $H[] = '<ul style="margin:0;padding-left:18px;line-height:1.7">' . implode('', array_map(function ($x) use ($E) { return '<li>' . ($x[1] ?? $E($x[0])) . '</li>'; }, $L)) . '</ul>'; foreach ($L as $x) $T[] = '- ' . $x[0]; };
  $sub = function ($t) use (&$H, &$T) { $H[] = '<p style="margin:10px 0 4px;font-weight:700">' . $t . '</p>'; $T[] = $t; };
  $H[] = '<p style="margin:0 0 4px;color:#5b636b">' . $fmt($from) . '(월) ~ ' . $fmt($to) . '(일)</p>'; $T[] = "기간: $from ~ $to";
  $h2('방문');
  if ($visits) $li([['방문 ' . $N($visits['v']) . '회 (지난 주 대비 ' . ($pct($visits['v'], $visits['pv0']) ?: '-') . ') · 페이지뷰 ' . $N($visits['pv']) . ' · 처음 온 방문 ' . ($visits['v'] ? round($visits['nv'] / $visits['v'] * 100) : 0) . '%']]);
  else $li([['방문 통계가 아직 연결되지 않았습니다.']]);
  $clean = function ($t) { return preg_replace('/ [|·] .*$/u', '', $t); };
  if ($pages) { $sub('많이 본 페이지'); $li(array_map(function ($p) use ($E, $N, $clean) { $t = $clean($p['t'] ?: $p['k']); return [$t . ' (' . $N($p['c']) . ')', '<a href="https://www.pns.or.kr' . $E($p['k']) . '" style="color:#1a56db">' . $E($t) . '</a> <span style="color:#5b636b">' . $N($p['c']) . '</span>']; }, $pages)); }
  if ($srcs) { $sub('어디서 들어왔나'); $li(array_map(function ($s) use ($N) { return [(W_SRC[$s['k']] ?? $s['k']) . ' ' . $N($s['c'])]; }, $srcs)); }
  $h2('신청·접수');
  $li(array_map(function ($r) use ($E) { return [$r['name'] . ': 지난주 ' . $r['week'] . '건' . ($r['open'] !== null ? ' · 아직 처리 안 함 ' . $r['open'] . '건' : ''), $E($r['name']) . ': 지난주 <b>' . $r['week'] . '</b>건' . ($r['open'] !== null ? ' · 아직 처리 안 함 <b style="color:' . ($r['open'] ? '#c2410c' : '#1f2427') . '">' . $r['open'] . '</b>건' : '')]; }, $rows));
  if ($partners) { $sub('지난주 들어온 협업 제안'); $li(array_map(function ($x) { return [$x]; }, $partners)); }
  $h2('게시글');
  $li([[$postedBy ? '지난주 올린 글: ' . implode(', ', array_map(function ($k, $v) { return "$k $v"; }, array_keys($postedBy), $postedBy)) : '지난주 올린 글이 없습니다.']]);
  if ($closing) { $sub('이번 주 마감되는 모집'); $li(array_map(function ($c) use ($E, $fmt) { return [$c['t'] . ' (' . $fmt($c['e']) . ' 마감)', '<a href="' . $E($c['u']) . '" style="color:#1a56db">' . $E($c['t']) . '</a> <span style="color:#5b636b">' . $fmt($c['e']) . ' 마감</span>']; }, $closing)); }
  if ($miss || $chatMiss) {
    $h2('살펴볼 것');
    if ($miss) { $sub('없는 주소로 들어옴 (링크 확인)'); $li(array_map(function ($m) { return [$m['k'] . ' (' . $m['c'] . '회)']; }, $miss)); }
    if ($chatMiss) { $sub('챗봇이 답하지 못한 질문 (답 추가 후보)'); $li(array_map(function ($m) { return [$m['k'] . ' (' . $m['c'] . '회)']; }, $chatMiss)); }
  }
  $H[] = '<p style="margin:28px 0 0"><a href="https://www.pns.or.kr/admin/" style="display:inline-block;background:#1f3a5c;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">관리자 화면 열기</a></p>';
  $T[] = "\n관리자 화면: https://www.pns.or.kr/admin/";
  return ['from' => $from, 'to' => $to, 'subject' => '주간 운영 리포트 (' . $fmt($from) . '~' . $fmt($to) . ')',
    'html' => '<div style="font-family:-apple-system,\'Malgun Gothic\',sans-serif;font-size:14.5px;color:#1f2427;max-width:640px"><h1 style="font-size:20px;margin:0 0 4px">사람과세상 홈페이지 주간 운영 리포트</h1>' . implode('', $H) . '<p style="margin:24px 0 0;font-size:12.5px;color:#8a9097">매주 월요일 아침 자동으로 보내는 메일입니다. 받는 사람은 관리자 &gt; 기본 정보에서 확인할 수 있습니다.</p></div>',
    'text' => "사람과세상 홈페이지 주간 운영 리포트\n" . implode("\n", $T)];
}
function weekly_send($to) { $r = weekly_build(); $ok = 0; foreach ($to as $t) if (send_mail($t, $r['subject'], $r['text'], $r['html'])) $ok++; return ['ok' => $ok, 'total' => count($to), 'from' => $r['from'], 'to' => $r['to']]; }

function api_weekly($u) {
  if (!can_approve($u)) out(['error' => '승인 권한이 필요합니다.'], 403);
  $to = weekly_recipients();
  if (method() === 'GET') { $r = weekly_build(); out(['to' => $to, 'subject' => $r['subject'], 'html' => $r['html'], 'from' => $r['from'], 'until' => $r['to']]); }
  if (!$to) out(['error' => '받는 사람이 정해지지 않았습니다.'], 400);
  out(weekly_send($to));
}
function cron_weekly() {
  $W = last_week();
  if ($W['today'] !== $W['thisMon']) out(['ok' => true, 'skip' => 'monday-only']);
  $k = 'weekly:' . $W['from'];
  $s = stats_db()->prepare("INSERT OR IGNORE INTO sent (k, at) VALUES (?, datetime('now'))"); $s->execute([$k]);
  if (!$s->rowCount()) out(['ok' => true, 'skip' => 'already', 'week' => $W['from']]);
  $to = weekly_recipients(); $r = ['ok' => 0];
  try { if ($to) $r = weekly_send($to); } catch (Throwable $e) {}
  if (!$r['ok']) stats_db()->prepare('DELETE FROM sent WHERE k = ?')->execute([$k]);
  out(['ok' => (bool)$r['ok'], 'sent' => $r['ok'], 'week' => $W['from']]);
}
