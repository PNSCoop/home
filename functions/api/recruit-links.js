/* 모집 글의 '신청 결과 보기' 링크(비공개 저장소 recruit-links.json)  GET /api/recruit-links → { "<글 id>": {url, t, e} }
   신청 결과(응답 시트 등)에는 개인정보가 있어 공개 저장소가 아니라 비공개 저장소에만 둡니다. 저장은 관리자 화면의 저장 대기(private:recruit-links.json)로 합니다. */
import { json, readFile, REPOS } from '../_lib.js';
export async function onRequestGet({ env }) {
  const t = await readFile(env, REPOS.private, 'recruit-links.json');
  return json({ links: t ? JSON.parse(t) : {} });
}
