/* GET /auth/microsoft/start → 켜져 있는지, POST {pick?} → Microsoft 로그인 주소 */
import { authJson } from '../../_lib.js';
import { msReady, msStart, msOff } from '../../_ms.js';
export const onRequestGet = ({ request, env }) => authJson({ on: msReady(request, env) });
export async function onRequestPost({ request, env }) {
  if (!msReady(request, env)) return msOff();
  const b = await request.json().catch(() => ({})), r = await msStart(env, !!b.pick);
  return authJson({ url: r.url }, 200, r.cookie);
}
