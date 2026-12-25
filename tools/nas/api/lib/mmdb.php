<?php
/* 접속 지역 찾기용 MaxMind DB(.mmdb) 읽기 — 외부 라이브러리 없이 최소 기능만.
   지역 자료: DB-IP Lite (https://db-ip.com, CC BY 4.0). 관리자가 [지역 자료 받기]를 누르면 나스가 받아 data 폴더에 둠.
   Cloudflare판은 Cloudflare가 국가·지역·도시를 알려 줬지만, 나스판은 이 자료가 있을 때만 채움(없으면 빈칸) */
if (!defined('PNS_API')) { http_response_code(404); exit; }

class Mmdb {
  private $fp; private $nodes; private $rec; private $ipv; private $dataStart; private $treeSize;
  function __construct($file) {
    $this->fp = fopen($file, 'rb'); if (!$this->fp) throw new Exception('mmdb open');
    $size = filesize($file); $tail = min($size, 128 * 1024);
    fseek($this->fp, $size - $tail); $buf = fread($this->fp, $tail);
    $p = strrpos($buf, "\xAB\xCD\xEFMaxMind.com"); if ($p === false) throw new Exception('mmdb meta');
    $metaOff = $size - $tail + $p + 14;
    list($meta) = $this->decode($metaOff, $metaOff);
    $this->nodes = $meta['node_count']; $this->rec = $meta['record_size']; $this->ipv = $meta['ip_version'];
    $this->treeSize = $this->nodes * $this->rec * 2 / 8; $this->dataStart = $this->treeSize + 16;
  }
  private function read($off, $n) { if ($n <= 0) return ''; fseek($this->fp, $off); return (string)fread($this->fp, $n); }
  private function uint($s) { $v = 0; for ($i = 0, $l = strlen($s); $i < $l; $i++) $v = $v * 256 + ord($s[$i]); return $v; }
  private function record($node, $bit) {
    $rs = $this->rec; $base = $node * $rs * 2 / 8;
    if ($rs === 24) { $b = $this->read($base + $bit * 3, 3); return $this->uint($b); }
    if ($rs === 32) { $b = $this->read($base + $bit * 4, 4); return $this->uint($b); }
    $b = $this->read($base, 7); /* 28비트 */
    return $bit === 0 ? ((ord($b[3]) & 0xF0) << 20) | $this->uint(substr($b, 0, 3)) : ((ord($b[3]) & 0x0F) << 24) | $this->uint(substr($b, 4, 3));
  }
  function lookup($ip) {
    $bin = @inet_pton($ip); if ($bin === false) return null;
    $bits = strlen($bin) * 8; $node = 0;
    if ($this->ipv === 6 && $bits === 32) { for ($i = 0; $i < 96 && $node < $this->nodes; $i++) $node = $this->record($node, 0); }
    for ($i = 0; $i < $bits && $node < $this->nodes; $i++) { $bit = (ord($bin[$i >> 3]) >> (7 - ($i & 7))) & 1; $node = $this->record($node, $bit); }
    if ($node <= $this->nodes) return null;
    $off = $node - $this->nodes - 16 + $this->dataStart;
    list($v) = $this->decode($off, $this->dataStart);
    return $v;
  }
  /* 돌려줌: [값, 다음 위치] */
  private function decode($off, $base) {
    $ctrl = ord($this->read($off, 1)); $off++;
    $type = $ctrl >> 5;
    if ($type === 1) { /* 포인터 */
      $ss = ($ctrl >> 3) & 3; $vv = $ctrl & 7; $n = $ss + 1; $b = $this->read($off, $n); $off += $n;
      $p = [0 => (($vv << 8) | ord($b[0])), 1 => (($vv << 16) | $this->uint($b)) + 2048, 2 => (($vv << 24) | $this->uint($b)) + 526336, 3 => $this->uint($b)][$ss];
      list($v) = $this->decode($base + $p, $base); return [$v, $off];
    }
    if ($type === 0) { $type = 7 + ord($this->read($off, 1)); $off++; }
    $size = $ctrl & 31;
    if ($size >= 29) { $n = $size - 28; $b = $this->uint($this->read($off, $n)); $off += $n; $size = [1 => 29 + $b, 2 => 285 + $b, 3 => 65821 + $b][$n]; }
    switch ($type) {
      case 2: return [$this->read($off, $size), $off + $size];
      case 3: return [unpack('E', $this->read($off, 8))[1], $off + 8];
      case 4: return [$this->read($off, $size), $off + $size];
      case 5: case 6: case 9: case 10: return [$this->uint($this->read($off, $size)), $off + $size];
      case 7: $m = []; for ($i = 0; $i < $size; $i++) { list($k, $off) = $this->decode($off, $base); list($v, $off) = $this->decode($off, $base); $m[$k] = $v; } return [$m, $off];
      case 8: $v = $this->uint($this->read($off, $size)); if ($size === 4 && $v >= 2147483648) $v -= 4294967296; return [$v, $off + $size];
      case 11: $a = []; for ($i = 0; $i < $size; $i++) { list($v, $off) = $this->decode($off, $base); $a[] = $v; } return [$a, $off];
      case 14: return [$size !== 0, $off];
      case 15: return [unpack('G', $this->read($off, 4))[1], $off + 4];
    }
    return [null, $off + $size];
  }
}

/* IP → [country, region, city, lat, lon] (자료가 없으면 빈 값) */
function geo_of($ip) {
  static $db = false;
  $f = data_dir() . '/geo.mmdb';
  if ($db === false) { $db = null; if (is_file($f)) { try { $db = new Mmdb($f); } catch (Exception $e) { $db = null; } } }
  if (!$db || !$ip) return ['', '', '', 0, 0];
  try { $r = $db->lookup($ip); } catch (Exception $e) { $r = null; }
  if (!$r) return ['', '', '', 0, 0];
  return [$r['country']['iso_code'] ?? '', $r['subdivisions'][0]['names']['en'] ?? '', $r['city']['names']['en'] ?? '', $r['location']['latitude'] ?? 0, $r['location']['longitude'] ?? 0];
}
function geo_download() {
  $dir = data_dir(); $tmp = $dir . '/geo.tmp.gz';
  foreach ([0, 1] as $back) {
    $ym = gmdate('Y-m', strtotime("-$back month"));
    $url = "https://download.db-ip.com/free/dbip-city-lite-$ym.mmdb.gz";
    $fp = fopen($tmp, 'wb'); $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_FILE => $fp, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 600, CURLOPT_USERAGENT => 'pns-nas-api']);
    if (cfg('CA_BUNDLE') !== 'system') curl_setopt($ch, CURLOPT_CAINFO, PNS_DIR . '/cacert.pem');
    $ok = curl_exec($ch); $st = curl_getinfo($ch, CURLINFO_RESPONSE_CODE); curl_close($ch); fclose($fp);
    if ($ok && $st === 200 && filesize($tmp) > 1000000) {
      $in = gzopen($tmp, 'rb'); $out = fopen($dir . '/geo.new', 'wb');
      while (!gzeof($in)) fwrite($out, gzread($in, 1 << 20));
      gzclose($in); fclose($out); @unlink($tmp);
      new Mmdb($dir . '/geo.new'); /* 열리는지 확인 */
      rename($dir . '/geo.new', $dir . '/geo.mmdb');
      return ['ok' => true, 'month' => $ym, 'bytes' => filesize($dir . '/geo.mmdb')];
    }
  }
  @unlink($tmp);
  return ['ok' => false, 'error' => '지역 자료를 받지 못했습니다.'];
}
