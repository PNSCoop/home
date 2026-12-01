/* [지금 확인] 버튼: GitHub의 영상 확인 작업을 바로 실행 */
import { json, gh } from '../_lib.js';
export async function onRequestPost({ env }) {
  await gh(env, `/repos/${env.GH_OWNER}/home/actions/workflows/youtube.yml/dispatches`, 'POST', { ref: 'main' });
  return json({ ok: true });
}
