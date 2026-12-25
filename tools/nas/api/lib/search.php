<?php
/* 검색엔진 노출 통계 GET /api/search — Cloudflare판 functions/api/search.js와 같음
   GSC_KEY(구글 서비스 계정 JSON), BING_KEY가 있으면 API로, 없으면 비공개 저장소 search/snapshot.json */
if (!defined('PNS_API')) { http_response_code(404); exit; }
const SEARCH_SITE = 'https://www.pns.or.kr/';

function google_token() {
  $sa = json_decode(cfg('GSC_KEY'), true); if (!$sa) throw new Exception('GSC_KEY 형식 오류');
  $now = time();
  $head = b64u(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
  $body = b64u(json_encode(['iss' => $sa['client_email'], 'scope' => 'https://www.googleapis.com/auth/webmasters.readonly', 'aud' => 'https://oauth2.googleapis.com/token', 'iat' => $now, 'exp' => $now + 3600]));
  $sig = ''; if (!openssl_sign("$head.$body", $sig, $sa['private_key'], OPENSSL_ALGO_SHA256)) throw new Exception('구글 키 서명 실패');
  $r = http_json('POST', 'https://oauth2.googleapis.com/token', ['Content-Type' => 'application/x-www-form-urlencoded'], 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' . "$head.$body." . b64u($sig));
  if (empty($r['json']['access_token'])) throw new Exception('구글 인증 실패: ' . ($r['json']['error_description'] ?? $r['json']['error'] ?? $r['status']));
  return $r['json']['access_token'];
}
function search_google($from, $to) {
  $tok = google_token();
  $q = function ($dims, $rows) use ($tok, $from, $to) {
    $r = http_json('POST', 'https://www.googleapis.com/webmasters/v3/sites/' . rawurlencode(SEARCH_SITE) . '/searchAnalytics/query', ['Authorization' => 'Bearer ' . $tok], ['startDate' => $from, 'endDate' => $to, 'dimensions' => $dims, 'rowLimit' => $rows, 'dataState' => 'all']);
    if (!empty($r['json']['error'])) throw new Exception('서치 콘솔: ' . $r['json']['error']['message']);
    return $r['json']['rows'] ?? [];
  };
  $tot = $q([], 1); $days = $q(['date'], 500); $queries = $q(['query'], 25); $pages = $q(['page'], 15); $countries = $q(['country'], 12); $devices = $q(['device'], 5); $cq = $q(['country', 'query'], 1000);
  $cqs = [];
  foreach ($cq as $r) $cqs[$r['keys'][0]][] = ['k' => $r['keys'][1], 'clicks' => $r['clicks'], 'impr' => $r['impressions'], 'pos' => round($r['position'], 1)];
  foreach ($cqs as $k => $L) { usort($L, function ($a, $b) { return $b['clicks'] <=> $a['clicks'] ?: $b['impr'] <=> $a['impr']; }); $cqs[$k] = array_slice($L, 0, 30); }
  $t = $tot[0] ?? ['clicks' => 0, 'impressions' => 0, 'ctr' => 0, 'position' => 0];
  $row = function ($r) { return ['k' => $r['keys'][0], 'clicks' => $r['clicks'], 'impr' => $r['impressions'], 'pos' => round($r['position'], 1)]; };
  return ['source' => 'api', 'from' => $from, 'to' => $to, 'totals' => ['clicks' => $t['clicks'], 'impr' => $t['impressions'], 'ctr' => round($t['ctr'] * 100, 1), 'pos' => round($t['position'], 1)],
    'series' => array_map(function ($r) { return ['day' => $r['keys'][0], 'clicks' => $r['clicks'], 'impr' => $r['impressions']]; }, $days),
    'queries' => array_map($row, $queries), 'pages' => array_map($row, $pages), 'countries' => array_map($row, $countries), 'devices' => array_map($row, $devices), 'countryQueries' => $cqs ?: new stdClass];
}
function search_bing($from, $to) {
  $call = function ($m) { $r = http_json('GET', 'https://ssl.bing.com/webmaster/api.svc/json/' . $m . '?siteUrl=' . rawurlencode(SEARCH_SITE) . '&apikey=' . rawurlencode(cfg('BING_KEY'))); if ($r['status'] >= 300) throw new Exception("Bing $m " . $r['status']); return $r['json']['d'] ?? []; };
  $day = function ($s) { return preg_match('/Date\((\d+)/', (string)$s, $m) ? gmdate('Y-m-d', intdiv((int)$m[1], 1000) + 9 * 3600) : ''; };
  $traffic = $call('GetRankAndTrafficStats'); $qs = $call('GetQueryStats'); $ps = $call('GetPageStats');
  $inR = function ($x) use ($day, $from, $to) { $d = $day($x['Date'] ?? ''); return $d >= $from && $d <= $to; };
  $series = array_values(array_map(function ($x) use ($day) { return ['day' => $day($x['Date']), 'clicks' => $x['Clicks'] ?? 0, 'impr' => $x['Impressions'] ?? 0]; }, array_filter($traffic, $inR)));
  usort($series, function ($a, $b) { return strcmp($a['day'], $b['day']); });
  $agg = function ($list) use ($inR) { $M = []; foreach (array_filter($list, $inR) as $x) { $k = $x['Query']; if (!isset($M[$k])) $M[$k] = ['k' => $k, 'clicks' => 0, 'impr' => 0, 'ps' => 0]; $M[$k]['clicks'] += $x['Clicks'] ?? 0; $M[$k]['impr'] += $x['Impressions'] ?? 0; $M[$k]['ps'] += ($x['AvgImpressionPosition'] ?? 0) * ($x['Impressions'] ?? 0); }
    $L = array_map(function ($o) { return ['k' => $o['k'], 'clicks' => $o['clicks'], 'impr' => $o['impr'], 'pos' => $o['impr'] ? round($o['ps'] / $o['impr'], 1) : 0]; }, array_values($M));
    usort($L, function ($a, $b) { return $b['clicks'] <=> $a['clicks'] ?: $b['impr'] <=> $a['impr']; }); return array_slice($L, 0, 25); };
  $clicks = array_sum(array_column($series, 'clicks')); $impr = array_sum(array_column($series, 'impr'));
  $queries = $agg($qs); $pages = array_slice($agg($ps), 0, 15);
  $pw = 0; $iw = 0; foreach ($queries as $r) { $pw += $r['pos'] * $r['impr']; $iw += $r['impr']; }
  return ['source' => 'api', 'from' => $from, 'to' => $to, 'totals' => ['clicks' => $clicks, 'impr' => $impr, 'ctr' => $impr ? round($clicks / $impr * 100, 1) : 0, 'pos' => $iw ? round($pw / $iw, 1) : 0], 'series' => $series, 'queries' => $queries, 'pages' => $pages, 'countries' => [], 'devices' => []];
}
function api_search() {
  $D = function ($s) { return preg_match('/^\d{4}-\d\d-\d\d$/', (string)$s) ? $s : null; };
  $to = $D($_GET['to'] ?? '') ?: kst_today(); $from = $D($_GET['from'] ?? '') ?: gmdate('Y-m-d', strtotime($to) - 29 * 86400);
  $snap = []; try { $f = read_file(REPOS['private'], 'search/snapshot.json'); if ($f) $snap = json_decode($f, true) ?: []; } catch (Exception $e) {}
  $o = ['from' => $from, 'to' => $to, 'setup' => ['google' => (bool)cfg('GSC_KEY'), 'bing' => (bool)cfg('BING_KEY')], 'engines' => []];
  foreach (['google' => 'search_google', 'bing' => 'search_bing'] as $name => $fn) {
    $key = $name === 'google' ? 'GSC_KEY' : 'BING_KEY'; $err = null;
    if (cfg($key)) { try { $o['engines'][$name] = $fn($from, $to); continue; } catch (Exception $e) { $err = $e->getMessage(); $o['engines'][$name] = ['error' => $err]; } }
    if (!empty($snap[$name])) $o['engines'][$name] = array_merge(['source' => 'snapshot'], $snap[$name], $err ? ['error' => $err] : []);
  }
  foreach (['naver', 'daum'] as $k) if (!empty($snap[$k])) $o['engines'][$k] = array_merge(['source' => 'snapshot'], $snap[$k]);
  if (!$o['engines']) $o['engines'] = new stdClass;
  out($o);
}
