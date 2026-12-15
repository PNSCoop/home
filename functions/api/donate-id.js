/* 후원 신청의 주민·사업자·법인등록번호 보기 (승인 권한자만, 영수증 발급용) */
import { json, readFile, CAN, REPOS } from '../_lib.js';
import { open } from '../_crypt.js';
export async function onRequestPost({ request, env, data }) {
  if (!CAN.approve(data.user)) return json({ error: '권한이 없습니다.' }, 403);
  if (!env.DONATE_KEY) return json({ error: '암호화 키(DONATE_KEY)가 설정되지 않았습니다.' }, 400);
  const b = await request.json().catch(() => ({}));
  const t = await readFile(env, REPOS.private, 'inbox/donate.json');
  const x = (t ? JSON.parse(t) : []).find(r => r.id === b.id);
  if (!x || !x.idEnc) return json({ error: '저장된 번호가 없습니다.' }, 404);
  try { return json(JSON.parse(await open(env, x.idEnc))); } catch (e) { return json({ error: '번호를 풀지 못했습니다. 암호화 키가 바뀌었는지 확인해 주세요.' }, 500); }
}
