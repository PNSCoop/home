/* 관리자 화면의 '저장 대기'를 한 번에 GitHub에 저장
   body: { message, files: [{ target: 'home'|'media'|'private', path, text?, base64?, delete? }] } */
import { json, commitFiles, REPOS, CAN, staffList } from '../_lib.js';
export async function onRequestPost({ request, env, data }) {
  const u = data.user, body = await request.json();
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length) return json({ error: '저장할 내용이 없습니다.' }, 400);
  const groups = {};
  for (const f of files) {
    const target = f.target || 'home';
    if (!REPOS[target]) return json({ error: '알 수 없는 저장 위치: ' + target }, 400);
    if (!/^[\w\-./가-힣]+$/.test(f.path) || f.path.includes('..')) return json({ error: '잘못된 파일 경로: ' + f.path }, 400);
    if (target === 'home' && !/^data\/|^assets\/chatbot-data\.js$/.test(f.path)) return json({ error: '관리자 화면에서 바꿀 수 없는 파일입니다: ' + f.path }, 403);
    if (target === 'home' && f.path === 'assets/chatbot-data.js' && !CAN.approve(u)) return json({ error: '챗봇 답 게시는 승인 권한이 필요합니다.' }, 403);
    if (target === 'private' && f.path === 'staff.json') {
      if (!CAN.staff(u)) return json({ error: '직원 명단은 슈퍼관리자·관리자만 바꿀 수 있습니다.' }, 403);
      /* 관리자 화면은 비밀번호 값을 모르므로, 저장할 때 기존 비밀번호를 이메일로 찾아 그대로 둠 */
      const old = await staffList(env, true), inc = JSON.parse(f.text || '[]');
      if (u.role !== 'super' && inc.some(x => x.role === 'super' && !old.some(o => o.email === x.email && o.role === 'super'))) return json({ error: '슈퍼관리자 지정은 슈퍼관리자만 할 수 있습니다.' }, 403);
      /* 회사 계정(ms)도 같은 방식: 고유번호(msid)는 서버에 있는 값만 쓰고, 회사 계정을 바꾸거나 비우면 연결을 끊음 */
      const low = v => String(v || '').trim().toLowerCase(), sup = String(env.SUPER_ADMINS || '').toLowerCase().split(',').map(s => s.trim());
      const isSuper = o => o && (o.role === 'super' || sup.includes(o.email));
      for (const x of inc) {
        delete x.hasPw; delete x.hasMs; delete x.msid;
        const o = old.find(y => y.email === x.email);
        if (o && o.pw) x.pw = o.pw; else delete x.pw;
        x.ms = x.ms === undefined ? low(o && o.ms) : low(x.ms);
        if (u.role !== 'super' && (isSuper(o) || isSuper(x)) && x.ms !== low(o && o.ms)) return json({ error: '슈퍼관리자의 회사 계정은 슈퍼관리자만 바꿀 수 있습니다.' }, 403);
        if (x.ms && !/^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x.ms)) return json({ error: '회사 계정을 이메일 모양으로 적어 주세요: ' + x.name }, 400);
        if (o && o.msid && x.ms === low(o.ms)) x.msid = o.msid;
        if (!x.ms) delete x.ms;
      }
      const mss = inc.map(x => x.ms).filter(Boolean); if (new Set(mss).size !== mss.length) return json({ error: '같은 회사 계정이 두 명에게 적혀 있습니다.' }, 400);
      f.text = JSON.stringify(inc, null, 1);
    }
    (groups[target] = groups[target] || []).push(f);
  }
  const msg = String(body.message || '관리자 화면 저장').slice(0, 200) + ` (${u.name})`;
  const out = {};
  /* 사진·비공개 먼저, 홈페이지 데이터는 마지막에 저장 */
  for (const target of ['media', 'private', 'home']) {
    if (groups[target]) out[target] = await commitFiles(env, REPOS[target], groups[target], msg, u);
  }
  return json({ ok: true, commits: out });
}
