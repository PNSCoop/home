/* 관리자 메뉴 '문서 템플릿'
   GET ?            → 목록(templates.json)
   GET ?f=thumbs/o-f.json | pages/o-f/deck.json → 미리보기 그림 묶음
   GET ?f=files/o-f/deck.pptx&n=받을 이름        → 템플릿 파일 내려받기
   파일은 비공개 저장소(home-archive)의 templates/ 폴더에만 있음. 로그인 확인은 _middleware.js가 함 */
import { json, REPOS } from '../_lib.js';
const OK = /^(thumbs\/[on]-[fms]\.json|pages\/[on]-[fms]\/[a-z0-9]+\.json|files\/[on]-[fms]\/[a-z0-9]+\.(pptx|hwpx)|zip\/([on]-[fms]|fonts)\.zip)$/;
const TYPE = { json: 'application/json; charset=utf-8', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', hwpx: 'application/hwp+zip', zip: 'application/zip' };
export async function onRequestGet({ request, env, data }) {
  if (data.user && data.user.role === 'guest') return json({ error: '정식 직원만 볼 수 있는 메뉴입니다.' }, 403);
  const q = new URL(request.url).searchParams, f = q.get('f') || 'templates.json';
  if (f !== 'templates.json' && !OK.test(f)) return json({ error: '없는 파일입니다.' }, 404);
  const r = await fetch(`https://api.github.com/repos/${env.GH_OWNER}/${REPOS.private}/contents/templates/${f}`, {
    headers: { Authorization: 'Bearer ' + env.GH_TOKEN, 'User-Agent': 'pns-admin', Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' }
  });
  if (!r.ok) return json({ error: r.status === 404 ? '템플릿 파일이 아직 올라가지 않았습니다.' : '템플릿을 불러오지 못했습니다 (' + r.status + ')' }, r.status === 404 ? 404 : 502);
  const ext = f.split('.').pop(), h = { 'content-type': TYPE[ext], 'x-content-type-options': 'nosniff', 'cache-control': f === 'templates.json' ? 'no-store' : 'private, max-age=604800' };
  if (ext !== 'json') {
    const n = (q.get('n') || f.split('/').pop()).replace(/[\\/:*?"<>|\r\n]/g, '').slice(0, 120);
    h['content-disposition'] = `attachment; filename="template.${ext}"; filename*=UTF-8''${encodeURIComponent(n).replace(/['()]/g, c => '%' + c.charCodeAt(0).toString(16))}`;
  }
  return new Response(r.body, { headers: h });
}
