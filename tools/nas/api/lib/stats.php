<?php
/* 방문 통계: POST /t (홈페이지 stats.js가 보냄), GET /api/stats (관리자 화면)
   저장소: 나스 data 폴더의 SQLite 파일(stats.sqlite). 표 모양은 Cloudflare D1판과 같아 옮겨 담을 수 있음.
   개인정보 없음: IP·쿠키 저장 안 함, 같은 날 같은 기기 구분용 짧은 해시만 */
if (!defined('PNS_API')) { http_response_code(404); exit; }

const STATS_SCHEMA = "CREATE TABLE IF NOT EXISTS hits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL, day TEXT NOT NULL, hour INTEGER, dow INTEGER,
  kind TEXT NOT NULL, path TEXT, title TEXT, ev TEXT, label TEXT,
  ref TEXT, src TEXT, campaign TEXT,
  country TEXT, region TEXT, city TEXT,
  device TEXT, browser TEXT, vid TEXT, newv INTEGER, dur INTEGER, site TEXT
);
CREATE INDEX IF NOT EXISTS hits_day ON hits(day);
CREATE INDEX IF NOT EXISTS hits_kind_day ON hits(kind, day);
CREATE TABLE IF NOT EXISTS sent (k TEXT PRIMARY KEY, at TEXT);";

function stats_db() {
  static $db = null;
  if ($db) return $db;
  if (!class_exists('PDO') || !in_array('sqlite', PDO::getAvailableDrivers(), true)) throw new Exception('나스 PHP에 SQLite(PDO)가 없습니다.');
  $db = new PDO('sqlite:' . data_dir() . '/stats.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $db->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA synchronous=NORMAL;');
  $db->exec(STATS_SCHEMA);
  @chmod(data_dir() . '/stats.sqlite', 0600);
  return $db;
}
function q_all($sql, $a = []) { $s = stats_db()->prepare($sql); $s->execute($a); return $s->fetchAll(); }
function q_one($sql, $a = []) { $s = stats_db()->prepare($sql); $s->execute($a); $r = $s->fetch(); return $r ?: []; }
function num_rows($rows) { return array_map(function ($r) { foreach ($r as $k => $v) if (is_string($v) && preg_match('/^-?\d+(\.\d+)?$/', $v) && !in_array($k, ['k', 'day', 'label', 'ev', 't', 'r', 'f'], true)) $r[$k] = $v + 0; return $r; }, $rows); }

function src_of($ref, $host) {
  if (!$ref) return 'direct';
  $h = preg_replace('/^www\./', '', (string)parse_url($ref, PHP_URL_HOST));
  if (!$h) return 'other';
  if ($h === $host || preg_match('/(^|\.)pns\.or\.kr$|pnscoop\.github\.io|pns-home\.pages\.dev/', $h)) return 'internal';
  if (preg_match('/naver\.com|naver\.me/', $h)) return preg_match('/search\.naver/', $h) ? 'naver-search' : 'naver';
  if (preg_match('/google\./', $h)) return 'google';
  if (preg_match('/daum\.net|kakao\.com/', $h)) return preg_match('/kakao/', $h) ? 'kakao' : 'daum';
  if (preg_match('/bing\.com/', $h)) return 'bing';
  if (preg_match('/facebook\.com|fb\.com/', $h)) return 'facebook';
  if (preg_match('/instagram\.com/', $h)) return 'instagram';
  if (preg_match('/youtube\.com|youtu\.be/', $h)) return 'youtube';
  if (preg_match('/stibee\.com|stib\.ee/', $h)) return 'newsletter';
  if (preg_match('/blog\.naver|tistory|brunch/', $h)) return 'blog';
  return 'other:' . substr($h, 0, 40);
}
function device_of($ua, $sw) {
  if (preg_match('/ipad|tablet/i', $ua) || ($sw >= 700 && $sw < 1024 && preg_match('/android/i', $ua))) return 'tablet';
  if (preg_match('/mobi|iphone|android/i', $ua)) return 'mobile';
  return 'pc';
}
function browser_of($ua) {
  if (preg_match('/KAKAOTALK/i', $ua)) return '카카오톡';
  if (preg_match('/NAVER\(inapp|Whale/i', $ua)) return preg_match('/Whale/i', $ua) ? '웨일' : '네이버앱';
  if (preg_match('/SamsungBrowser/i', $ua)) return '삼성인터넷';
  if (preg_match('/Edg\//', $ua)) return '엣지';
  if (preg_match('/Chrome\//', $ua)) return '크롬';
  if (preg_match('/Safari\//', $ua)) return '사파리';
  if (preg_match('/Firefox\//', $ua)) return '파이어폭스';
  return '기타';
}
const SEOUL_GU = [['Jongno',37.5735,126.9790],['Jung',37.5641,126.9979],['Yongsan',37.5326,126.9905],['Seongdong',37.5634,127.0369],['Gwangjin',37.5385,127.0823],['Dongdaemun',37.5744,127.0400],['Jungnang',37.6066,127.0927],['Seongbuk',37.5894,127.0167],['Gangbuk',37.6397,127.0256],['Dobong',37.6688,127.0471],['Nowon',37.6542,127.0568],['Eunpyeong',37.6027,126.9291],['Seodaemun',37.5791,126.9368],['Mapo',37.5663,126.9019],['Yangcheon',37.5170,126.8664],['Gangseo',37.5510,126.8495],['Guro',37.4954,126.8874],['Geumcheon',37.4569,126.8955],['Yeongdeungpo',37.5264,126.8962],['Dongjak',37.5124,126.9393],['Gwanak',37.4784,126.9516],['Seocho',37.4837,127.0324],['Gangnam',37.5173,127.0473],['Songpa',37.5145,127.1059],['Gangdong',37.5301,127.1238]];
function city_of($region, $city, $la, $lo) {
  if (preg_match('/^seoul/i', $region) && (!$city || preg_match('/^seoul/i', $city))) {
    if ($la && $lo && !(abs($la - 37.5665) < 0.006 && abs($lo - 126.978) < 0.006)) {
      $best = ''; $bd = 1e9;
      foreach (SEOUL_GU as $g) { $d = pow($la - $g[1], 2) + pow(($lo - $g[2]) * 0.79, 2); if ($d < $bd) { $bd = $d; $best = $g[0]; } }
      if (sqrt($bd) < 0.05) return $best . '-gu';
    }
  }
  return $city;
}

/* POST /t : 로봇·다른 사이트·과다 요청은 저장하지 않고 바로 204 */
function track() {
  if (method() !== 'POST') no_content();
  $o = req_header('Origin');
  if (is_bot() || ($o && !origin_ok($o))) no_content();
  if (rate_limited('t', 120, 60)) no_content();
  $txt = raw_body(); if (strlen($txt) > 4000) no_content();
  $b = json_decode($txt ?: '{}', true); if (!is_array($b)) no_content();
  $kind = in_array($b['k'] ?? '', ['pv', 'ev', 'leave'], true) ? $b['k'] : null; if (!$kind) no_content();
  try {
    $now = (int)floor(microtime(true) * 1000); $k = time() + 9 * 3600;
    $day = gmdate('Y-m-d', $k); $hour = (int)gmdate('G', $k); $dow = (int)gmdate('w', $k);
    $ua = ua(); $ip = client_ip();
    $vid = substr(hash('sha256', implode('|', [$ip, $ua, $day, cfg('SESSION_SECRET')])), 0, 16);
    $host = (string)parse_url($o ?: 'https://www.pns.or.kr', PHP_URL_HOST);
    $sw = (int)($b['sw'] ?? 0);
    require_once __DIR__ . '/mmdb.php';
    list($cc, $rg, $ct, $la, $lo) = geo_of($ip);
    $s = stats_db()->prepare('INSERT INTO hits (ts,day,hour,dow,kind,path,title,ev,label,ref,src,campaign,country,region,city,device,browser,vid,newv,dur,site) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $c = function ($v, $n) { return mb_substr(trim(preg_replace('/[\x00-\x1f]/', ' ', (string)($v ?? ''))), 0, $n); };
    $s->execute([$now, $day, $hour, $dow, $kind, $c($b['p'] ?? '', 200), $c($b['ti'] ?? '', 120), $c($b['e'] ?? '', 40), $c($b['l'] ?? '', 160),
      $c($b['r'] ?? '', 300), $kind === 'pv' ? src_of($b['r'] ?? '', $host) : null, $c($b['c'] ?? '', 60),
      $c($cc, 4), $c($rg, 60), $c(city_of($rg, $ct, $la, $lo), 60), device_of($ua, $sw), browser_of($ua), $vid, !empty($b['n']) ? 1 : 0, min((int)($b['d'] ?? 0), 3600), $c($host, 40)]);
  } catch (Throwable $e) { error_log('pns-t ' . $e->getMessage()); }
  no_content();
}

function shift_day($day, $n) { return gmdate('Y-m-d', strtotime($day . ' 00:00:00 UTC') + $n * 86400); }
function api_stats() {
  try { stats_db(); } catch (Exception $e) { out(['setup' => true, 'error' => $e->getMessage()]); }
  $D = function ($s) { return preg_match('/^\d{4}-\d\d-\d\d$/', (string)$s) ? $s : null; };
  $to = $D($_GET['to'] ?? '') ?: kst_today(); $from = $D($_GET['from'] ?? '') ?: shift_day($to, -29);
  $n = (int)round((strtotime($to) - strtotime($from)) / 86400) + 1; $pfrom = shift_day($from, -$n); $pto = shift_day($from, -1);
  $totals = function ($f, $t) {
    $pv = q_one("SELECT COUNT(*) pv, COUNT(DISTINCT day||vid) visits, SUM(newv) newv FROM hits WHERE kind='pv' AND day BETWEEN ? AND ?", [$f, $t]);
    $dur = q_one("SELECT AVG(dur) d FROM hits WHERE kind='leave' AND dur BETWEEN 2 AND 3600 AND day BETWEEN ? AND ?", [$f, $t]);
    $single = q_one("SELECT COUNT(*) c FROM (SELECT day,vid,COUNT(*) n FROM hits WHERE kind='pv' AND day BETWEEN ? AND ? GROUP BY day,vid HAVING n=1)", [$f, $t]);
    return ['pv' => (int)($pv['pv'] ?? 0), 'visits' => (int)($pv['visits'] ?? 0), 'newv' => (int)($pv['newv'] ?? 0), 'dur' => (int)round($dur['d'] ?? 0), 'single' => (int)($single['c'] ?? 0)];
  };
  $W = 'day BETWEEN ? AND ?'; $ft = [$from, $to];
  $r = [
    'cities' => q_all("SELECT COALESCE(NULLIF(region,''),'?') r, COALESCE(NULLIF(city,''),'알 수 없음') k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND country='KR' AND $W GROUP BY r, k ORDER BY v DESC LIMIT 60", $ft),
    'series' => q_all("SELECT day, COUNT(*) pv, COUNT(DISTINCT vid) v FROM hits WHERE kind='pv' AND $W GROUP BY day ORDER BY day", $ft),
    'heat' => q_all("SELECT dow, hour, COUNT(*) c FROM hits WHERE kind='pv' AND $W GROUP BY dow, hour", $ft),
    'regions' => q_all("SELECT COALESCE(NULLIF(region,''),'알 수 없음') k, COUNT(DISTINCT day||vid) v, COUNT(*) pv FROM hits WHERE kind='pv' AND country='KR' AND $W GROUP BY k ORDER BY v DESC", $ft),
    'countries' => q_all("SELECT COALESCE(NULLIF(country,''),'??') k, COUNT(DISTINCT day||vid) v, COUNT(DISTINCT CASE WHEN path LIKE '%/en/%' THEN day||vid END) en FROM hits WHERE kind='pv' AND $W GROUP BY k ORDER BY v DESC LIMIT 15", $ft),
    'sources' => q_all("SELECT CASE WHEN src LIKE 'other:%' THEN 'other' ELSE src END k, COUNT(*) c FROM hits WHERE kind='pv' AND src<>'internal' AND $W GROUP BY k ORDER BY c DESC", $ft),
    'campaigns' => q_all("SELECT campaign k, COUNT(*) c FROM hits WHERE kind='pv' AND campaign<>'' AND $W GROUP BY k ORDER BY c DESC LIMIT 15", $ft),
    'pages' => q_all("SELECT path k, MAX(title) t, COUNT(*) pv, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND $W GROUP BY path ORDER BY pv DESC LIMIT 25", $ft),
    'events' => q_all("SELECT ev, label, COUNT(*) c FROM hits WHERE kind='ev' AND ev NOT IN ('chat','chat-miss') AND $W GROUP BY ev, label ORDER BY c DESC LIMIT 60", $ft),
    'chat' => q_all("SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat' AND $W GROUP BY label ORDER BY c DESC LIMIT 20", $ft),
    'miss' => q_all("SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat-miss' AND $W GROUP BY label ORDER BY c DESC LIMIT 20", $ft),
    'devices' => q_all("SELECT device k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND $W GROUP BY k ORDER BY v DESC", $ft),
    'browsers' => q_all("SELECT browser k, COUNT(DISTINCT day||vid) v FROM hits WHERE kind='pv' AND $W GROUP BY k ORDER BY v DESC", $ft),
    'funnel' => q_all("SELECT 'recruit' f, (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='pv' AND path LIKE '%/recruit/%' AND $W) a,
           (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='ev' AND ev='form-start' AND label='apply' AND $W) b,
           (SELECT COUNT(*) FROM hits WHERE kind='ev' AND ev='form-ok' AND label='apply' AND $W) c
         UNION ALL SELECT 'give', (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='pv' AND path LIKE '%/give/%' AND $W),
           (SELECT COUNT(DISTINCT day||vid) FROM hits WHERE kind='ev' AND ev='form-start' AND label='donate' AND $W),
           (SELECT COUNT(*) FROM hits WHERE kind='ev' AND ev='form-ok' AND label='donate' AND $W)", [$from, $to, $from, $to, $from, $to, $from, $to, $from, $to, $from, $to]),
  ];
  foreach ($r as $k => $v) $r[$k] = num_rows($v);
  $first = q_one('SELECT MIN(day) d FROM hits');
  out(['from' => $from, 'to' => $to, 'prev' => ['from' => $pfrom, 'to' => $pto], 'since' => $first['d'] ?? null, 'cur' => $totals($from, $to), 'prevTotals' => $totals($pfrom, $pto)] + $r + ['geo' => is_file(data_dir() . '/geo.mmdb')]);
}
