/* 월간 리포트 초안(비공개 저장소 reports/)
   GET /api/reports          초안 목록 [{m,status,made,updated}]
   GET /api/reports?m=YYYY-MM 초안 한 건
   저장은 관리자 화면의 저장 대기(private:reports/YYYY-MM.json)로 합니다. */
import { json, gh, readFile, REPOS } from '../_lib.js';

export async function onRequestGet({ request, env }) {
  const m = (new URL(request.url).searchParams.get('m') || '').match(/^\d{4}-\d\d$/);
  if (m) {
    const t = await readFile(env, REPOS.private, `reports/${m[0]}.json`);
    return json({ item: t ? JSON.parse(t) : null });
  }
  let files = [];
  try { files = await gh(env, `/repos/${env.GH_OWNER}/${REPOS.private}/contents/reports`); } catch (e) { if (e.status !== 404) throw e; }
  const L = await Promise.all((files || []).filter(f => /^\d{4}-\d\d\.json$/.test(f.name)).map(async f => {
    try { const d = JSON.parse(await readFile(env, REPOS.private, f.path)); return { m: d.m, status: d.status, made: d.made, updated: d.updated, by: d.by, en: !!(d.en && d.en.summary) }; } catch (e) { return { m: f.name.slice(0, 7), status: '?' }; }
  }));
  L.sort((a, b) => (a.m < b.m ? 1 : -1));
  return json({ items: L });
}
