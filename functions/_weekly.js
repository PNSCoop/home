/* 주간 운영 리포트: 지난주(월~일) 방문·신청 접수·고칠 것·이번 주 마감 모집 글을 한 통의 메일로.
   받는 사람: 비공개 저장소 home-archive/report.json {"weekly": {"to": ["…@pns.or.kr"]}}
   보내기: 매주 월요일 아침 GitHub Actions(weekly-report.yml)가 /cron/weekly 를 부름(월요일에만, 주마다 한 번만 보냄).
   미리보기·지금 보내기: 관리자 > 기본 정보 > 주간 운영 리포트 (/api/weekly) */
import { readFile, REPOS } from './_lib.js';
import { sendMail } from './form/_store.js';

const SRC = { direct: '직접 방문·즐겨찾기', 'naver-search': '네이버 검색', naver: '네이버(블로그·카페 등)', google: '구글', daum: '다음', kakao: '카카오톡·카카오', bing: '빙', facebook: '페이스북', instagram: '인스타그램', youtube: '유튜브', newsletter: '뉴스레터', blog: '블로그', other: '그 밖의 사이트' };
const KIND = [['partner', '사업제휴(협업 제안)'], ['apply', '입사 지원'], ['pool', '전문가 풀 등록'], ['donate', '후원 신청'], ['check', '자가진단 결과'], ['subscribe', '모집 알림 신청']];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = x => Number(x || 0).toLocaleString('ko-KR');
function shift(day, k) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }

/* 지난주 월요일~일요일 (한국 시간) */
export function lastWeek(now = Date.now()) {
  const today = new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
  const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7; // 월=0
  const mon = shift(today, -dow);
  return { from: shift(mon, -7), to: shift(mon, -1), today, thisMon: mon };
}

export async function recipients(env) {
  try { const t = await readFile(env, REPOS.private, 'report.json'); const j = t ? JSON.parse(t) : {}; return ((j.weekly || {}).to || []).filter(x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)); } catch (e) { return []; }
}

export async function build(env, origin) {
  const W = lastWeek(), { from, to } = W, pfrom = shift(from, -7), pto = shift(from, -1);
  const out = { from, to, sections: [] };
  /* 1) 방문 */
  let visits = null, pages = [], srcs = [], miss = [], chatMiss = [], forms = [];
  if (env.STATS) {
    const db = env.STATS, one = (q, ...a) => db.prepare(q).bind(...a).first(), all = (q, ...a) => db.prepare(q).bind(...a).all().then(r => r.results || []);
    const tot = (f, t) => one(`SELECT COUNT(*) pv, COUNT(DISTINCT day||vid) v, SUM(newv) nv FROM hits WHERE kind='pv' AND day BETWEEN ? AND ?`, f, t);
    const [c, p] = await Promise.all([tot(from, to), tot(pfrom, pto)]);
    visits = { pv: c.pv || 0, v: c.v || 0, nv: c.nv || 0, ppv: p.pv || 0, pv0: p.v || 0 };
    [pages, srcs, miss, chatMiss, forms] = await Promise.all([
      all(`SELECT path k, MAX(title) t, COUNT(*) c FROM hits WHERE kind='pv' AND day BETWEEN ? AND ? GROUP BY path ORDER BY c DESC LIMIT 5`, from, to),
      all(`SELECT CASE WHEN src LIKE 'other:%' THEN 'other' ELSE src END k, COUNT(*) c FROM hits WHERE kind='pv' AND src<>'internal' AND day BETWEEN ? AND ? GROUP BY k ORDER BY c DESC LIMIT 5`, from, to),
      all(`SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='404' AND day BETWEEN ? AND ? GROUP BY label ORDER BY c DESC LIMIT 5`, from, to),
      all(`SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='chat-miss' AND day BETWEEN ? AND ? GROUP BY label ORDER BY c DESC LIMIT 5`, from, to),
      all(`SELECT label k, COUNT(*) c FROM hits WHERE kind='ev' AND ev='form-ok' AND day BETWEEN ? AND ? GROUP BY label ORDER BY c DESC`, from, to)
    ]);
  }
  /* 2) 신청·접수 (비공개 저장소) */
  const read = async k => { try { const t = await readFile(env, REPOS.private, `inbox/${k}.json`); return t ? JSON.parse(t) : []; } catch (e) { return []; } };
  const inbox = {}; (await Promise.all(KIND.map(k => read(k[0])))).forEach((L, i) => { inbox[KIND[i][0]] = L; });
  const inW = x => { const d = String(x.at || '').slice(0, 10); return d >= from && d <= to; };
  const rows = KIND.map(([k, name]) => { const L = inbox[k] || []; return { k, name, week: L.filter(inW).length, open: k === 'subscribe' ? null : L.filter(x => x.status === 'new').length }; });
  const partners = (inbox.partner || []).filter(inW).map(x => (x.org || '') + (x.interest ? ' — ' + x.interest : ''));
  /* 3) 게시글: 지난주 올린 글, 이번 주 마감 모집 */
  const thisSun = shift(W.thisMon, 6);
  const posted = [], closing = [];
  const B = { notice: '공지사항', insight: '인사이트 칼럼', news: '사회연대경제 소식', data: '자료실', blog: '블로그', press: '보도자료·뉴스레터' };
  for (const b of Object.keys(B)) {
    try {
      const r = await env.ASSETS.fetch(new URL(`/data/${b}.json`, origin)); if (!r.ok) continue;
      for (const p of (await r.json()).posts || []) {
        if (p.d >= from && p.d <= to) posted.push(B[b]);
        if (p.r && typeof p.r === 'object' && p.r.e && p.r.e >= W.today && p.r.e <= thisSun) closing.push({ t: p.t, e: p.r.e, u: `https://www.pns.or.kr/board/view?b=${b}&id=${encodeURIComponent(p.id)}` });
      }
    } catch (e) {}
  }
  const postedBy = {}; posted.forEach(x => { postedBy[x] = (postedBy[x] || 0) + 1; });
  out.data = { visits, pages, srcs, miss, chatMiss, forms, rows, partners, postedBy, closing };

  /* 메일 본문 */
  const pct = (a, b) => b ? ((a - b) / b * 100 >= 0 ? '+' : '') + Math.round((a - b) / b * 100) + '%' : '';
  const H = [], T = [];
  const h2 = t => { H.push(`<h2 style="font-size:16px;margin:24px 0 8px;color:#1f3a5c">${esc(t)}</h2>`); T.push('\n■ ' + t); };
  const li = (L) => { H.push('<ul style="margin:0;padding-left:18px;line-height:1.7">' + L.map(x => `<li>${x[1] || esc(x[0])}</li>`).join('') + '</ul>'); L.forEach(x => T.push('- ' + x[0])); };
  const fmt = d => d.slice(5).replace('-', '.');
  H.push(`<p style="margin:0 0 4px;color:#5b636b">${fmt(from)}(월) ~ ${fmt(to)}(일)</p>`); T.push(`기간: ${from} ~ ${to}`);
  h2('방문');
  if (visits) li([[`방문 ${n(visits.v)}회 (지난 주 대비 ${pct(visits.v, visits.pv0) || '-'}) · 페이지뷰 ${n(visits.pv)} · 처음 온 방문 ${visits.v ? Math.round(visits.nv / visits.v * 100) : 0}%`]]);
  else li([['방문 통계가 아직 연결되지 않았습니다.']]);
  if (pages.length) { H.push('<p style="margin:10px 0 4px;font-weight:700">많이 본 페이지</p>'); T.push('많이 본 페이지'); li(pages.map(p => [`${(p.t || p.k).replace(/ [|·] .*$/, '')} (${n(p.c)})`, `<a href="https://www.pns.or.kr${esc(p.k)}" style="color:#1a56db">${esc((p.t || p.k).replace(/ [|·] .*$/, ''))}</a> <span style="color:#5b636b">${n(p.c)}</span>`])); }
  if (srcs.length) { H.push('<p style="margin:10px 0 4px;font-weight:700">어디서 들어왔나</p>'); T.push('어디서 들어왔나'); li(srcs.map(s => [`${SRC[s.k] || s.k} ${n(s.c)}`])); }
  h2('신청·접수');
  li(rows.map(r => [`${r.name}: 지난주 ${r.week}건` + (r.open != null ? ` · 아직 처리 안 함 ${r.open}건` : ''), `${esc(r.name)}: 지난주 <b>${r.week}</b>건` + (r.open != null ? ` · 아직 처리 안 함 <b style="color:${r.open ? '#c2410c' : '#1f2427'}">${r.open}</b>건` : '')]));
  if (partners.length) { H.push('<p style="margin:10px 0 4px;font-weight:700">지난주 들어온 협업 제안</p>'); T.push('지난주 들어온 협업 제안'); li(partners.map(x => [x])); }
  h2('게시글');
  const pb = Object.keys(postedBy);
  li([[pb.length ? '지난주 올린 글: ' + pb.map(k => `${k} ${postedBy[k]}`).join(', ') : '지난주 올린 글이 없습니다.']]);
  if (closing.length) { H.push('<p style="margin:10px 0 4px;font-weight:700">이번 주 마감되는 모집</p>'); T.push('이번 주 마감되는 모집'); li(closing.map(c => [`${c.t} (${fmt(c.e)} 마감)`, `<a href="${esc(c.u)}" style="color:#1a56db">${esc(c.t)}</a> <span style="color:#5b636b">${fmt(c.e)} 마감</span>`])); }
  if (miss.length || chatMiss.length) {
    h2('살펴볼 것');
    if (miss.length) { H.push('<p style="margin:0 0 4px;font-weight:700">없는 주소로 들어옴 (링크 확인)</p>'); T.push('없는 주소로 들어옴'); li(miss.map(m => [`${m.k} (${m.c}회)`])); }
    if (chatMiss.length) { H.push('<p style="margin:10px 0 4px;font-weight:700">챗봇이 답하지 못한 질문 (답 추가 후보)</p>'); T.push('챗봇이 답하지 못한 질문'); li(chatMiss.map(m => [`${m.k} (${m.c}회)`])); }
  }
  H.push('<p style="margin:28px 0 0"><a href="https://www.pns.or.kr/admin/" style="display:inline-block;background:#1f3a5c;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">관리자 화면 열기</a></p>');
  T.push('\n관리자 화면: https://www.pns.or.kr/admin/');
  out.subject = `주간 운영 리포트 (${fmt(from)}~${fmt(to)})`;
  out.html = `<div style="font-family:-apple-system,'Malgun Gothic',sans-serif;font-size:14.5px;color:#1f2427;max-width:640px"><h1 style="font-size:20px;margin:0 0 4px">사람과세상 홈페이지 주간 운영 리포트</h1>${H.join('')}<p style="margin:24px 0 0;font-size:12.5px;color:#8a9097">매주 월요일 아침 자동으로 보내는 메일입니다. 받는 사람은 관리자 &gt; 기본 정보에서 확인할 수 있습니다.</p></div>`;
  out.text = '사람과세상 홈페이지 주간 운영 리포트\n' + T.join('\n');
  return out;
}

export async function send(env, origin, to) {
  const r = await build(env, origin);
  let ok = 0; for (const t of to) if (await sendMail(env, t, r.subject, r.text, r.html)) ok++;
  return { ok, total: to.length, from: r.from, to: r.to };
}
