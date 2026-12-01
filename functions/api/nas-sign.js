/* 나스 업로드·삭제 서명 발급 (2시간 유효). 파일 자체는 브라우저가 나스로 바로 보냄 → 용량 제한 없음
   환경 변수: NAS_SECRET(비밀, 나스 pns-upload.php와 같은 값), NAS_ENDPOINT(예: https://lgnas-ksr.duckdns.org/neo1/pns/pns-upload.php),
             FILES_PUBLIC_BASE(예: https://lgnas-ksr.duckdns.org/neo1/pns/첨부파일), PUBLIC_SITE(예: https://pnscoop.github.io/home/) */
import { json } from '../_lib.js';
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function onRequestPost({ request, env }) {
  if (!env.NAS_SECRET || !env.NAS_ENDPOINT) return json({ error: '나스 연결(NAS_SECRET, NAS_ENDPOINT)이 아직 설정되지 않았습니다.' }, 501);
  const b = await request.json(), act = b.act === 'del' ? 'del' : 'put';
  const paths = (Array.isArray(b.paths) ? b.paths : []).slice(0, 200);
  const exp = Math.floor(Date.now() / 1000) + 7200;
  const out = [];
  for (const p of paths) {
    if (typeof p !== 'string' || !/^(new|share)\//.test(p) || p.includes('..')) return json({ error: '허용되지 않은 위치: ' + p }, 400);
    out.push({ path: p, exp, sig: await hmac(env.NAS_SECRET, `${act}|${p}|${exp}`) });
  }
  return json({ endpoint: env.NAS_ENDPOINT, base: String(env.FILES_PUBLIC_BASE || '').replace(/\/$/, ''), site: env.PUBLIC_SITE || 'https://pnscoop.github.io/home/', act, items: out });
}
