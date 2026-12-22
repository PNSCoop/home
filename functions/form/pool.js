/* 전문가 풀 등록 신청 받기: POST /form/pool (multipart/form-data) → 비공개 저장소 inbox/pool.json + inbox/pool/<id>.<ext> */
import { reply, cors, clean, newId, kstNow, bytesToB64, updateInbox, sendMail } from './_store.js';
import { MAILS } from './_mails.js';

const MAX = 10 * 1024 * 1024;
const EXT = /\.(pdf|hwp|hwpx|doc|docx)$/i;
const PEXT = /\.(pdf|jpe?g|png|hwp|hwpx)$/i;
const PMAX = 15 * 1024 * 1024;

/* 표 칸 여러 줄: 이름별 같은 순서의 값 묶기 (빈 줄 뺌) */
function rows3(f, names, max) {
  const cols = names.map(n => f.getAll(n).map(v => clean(v, 60)));
  const out = [];
  for (let i = 0; i < Math.min(max, cols[0].length); i++) { const r = cols.map(c => c[i] || ''); if (r.some(Boolean)) out.push(r); }
  return out;
}

export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

export async function onRequestPost({ request, env }) {
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true });
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 4000) return reply(request, { error: '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.' }, 400);
    if (f.get('agree') !== 'y') return reply(request, { error: '개인정보 수집·이용(필수)에 동의해 주세요.' }, 400);
    if (f.get('agree3') !== 'y') return reply(request, { error: '개인정보 제3자 제공(필수)에 동의해 주세요.' }, 400);
    const tops = f.getAll('f1').map(v => clean(v, 40)).filter(Boolean).slice(0, 4);
    if (!tops.length) return reply(request, { error: '전문분야를 하나 이상 골라 주세요.' }, 400);
    if (tops.length > 3) return reply(request, { error: '전문분야는 최대 3개까지 고를 수 있습니다.' }, 400);
    /* 세부 분야: f2 = "분야 > 세부", 기타: f2etc|분야 = 직접 적은 말 */
    const fields = tops.map(t => ({ top: t, subs: [] }));
    const put = (top, v) => { const x = fields.find(y => y.top === top); if (x && x.subs.length < 20) x.subs.push(v); };
    f.getAll('f2').forEach(v => { const m = clean(v, 120).split(' > '); if (m.length === 2) put(m[0], m[1]); });
    for (const [k, v] of f.entries()) { if (k.startsWith('f2etc|')) { const val = clean(v, 60); if (val) put(clean(k.slice(6), 40), '기타: ' + val); } }
    const empty = fields.find(x => !x.subs.length);
    if (empty) return reply(request, { error: '"' + empty.top + '"의 세부 분야를 하나 이상 골라 주세요.' }, 400);
    const r = {
      name: clean(f.get('name'), 40), org: clean(f.get('org'), 80), email: clean(f.get('email'), 120), phone: clean(f.get('phone'), 30),
      area: f.getAll('area').map(v => clean(v, 20)).filter(Boolean).slice(0, 8),
      years: clean(f.get('years'), 20), cert: clean(f.get('cert'), 200),
      exp: f.getAll('exp').map(v => clean(v, 40)).filter(Boolean).slice(0, 8),
      career: clean(f.get('career'), 3000, true), msg: clean(f.get('msg'), 1000),
      fields,
      title: clean(f.get('title'), 40), birth: clean(f.get('birth'), 10), addr: clean(f.get('addr'), 120),
      edu: rows3(f, ['edu_p', 'edu_s', 'edu_m'], 3), certs: rows3(f, ['cert_d', 'cert_n', 'cert_o'], 4),
      agreeOpt: f.get('agree_opt') === 'y', kosea: true
    };
    const need = { name: '이름', email: '이메일', phone: '전화번호', birth: '생년월일', addr: '주소', org: '소속', title: '직책', years: '해당 분야 경력', career: '경력사항' };
    for (const k in need) if (!r[k]) return reply(request, { error: need[k] + '을(를) 적어 주세요.' }, 400);
    if (!r.area.length) return reply(request, { error: '활동 가능 지역을 하나 이상 골라 주세요.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    const file = f.get('resume');
    if (!file || typeof file === 'string' || !file.size) return reply(request, { error: '이력서 파일을 첨부해 주세요.' }, 400);
    if (file.size > MAX) return reply(request, { error: '이력서는 10MB 이하로 올려 주세요.' }, 400);
    if (!EXT.test(file.name)) return reply(request, { error: '이력서는 PDF, 한글(HWP/HWPX), 워드(DOC/DOCX) 파일만 받습니다.' }, 400);
    if (r.birth && !/^\d{4}-\d\d-\d\d$/.test(r.birth)) return reply(request, { error: '생년월일을 확인해 주세요.' }, 400);
    /* 서명 (PNG data URL) */
    const sm = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(f.get('sign') || ''));
    if (!sm || sm[1].length < 200) return reply(request, { error: '서명 칸에 서명해 주세요.' }, 400);
    if (sm[1].length > 400000) return reply(request, { error: '서명 이미지가 너무 큽니다. 다시 써 주세요.' }, 400);
    /* 진흥원 외부 전문가: 유의사항 확인 + 증빙서류 1종 이상 */
    const proofs = f.getAll('proof').filter(x => x && typeof x !== 'string' && x.size);
    if (f.get('kosea_ok') !== 'y') return reply(request, { error: '한국사회적기업진흥원 외부 전문가 참여 유의사항을 확인하고 동의해 주세요.' }, 400);
    if (!proofs.length) return reply(request, { error: '증빙서류(자격증 사본·법인등기부등본·경력증명서 중 1종 이상)를 올려 주세요.' }, 400);
    if (proofs.length > 5 || proofs.reduce((a, x) => a + x.size, 0) > PMAX) return reply(request, { error: '증빙서류는 5개, 합쳐서 15MB 이하로 올려 주세요.' }, 400);
    const badP = proofs.find(x => !PEXT.test(x.name)); if (badP) return reply(request, { error: '증빙서류는 PDF·사진(JPG·PNG)·한글 파일만 받습니다: ' + clean(badP.name, 60) }, 400);
    const id = newId(), ext = file.name.match(EXT)[0].toLowerCase(), path = `inbox/pool/${id}${ext}`;
    r.id = id; r.at = kstNow(); r.status = 'new'; r.memo = '';
    r.file = { path, name: clean(file.name, 120), size: file.size };
    const extra = [{ path: `inbox/pool/${id}-sign.png`, base64: sm[1] }];
    r.sign = { path: `inbox/pool/${id}-sign.png` };
    r.proofs = [];
    for (let i = 0; i < proofs.length; i++) { const x = proofs[i], pe = x.name.match(PEXT)[0].toLowerCase(), pp = `inbox/pool/${id}-proof${i + 1}${pe}`; r.proofs.push({ path: pp, name: clean(x.name, 120), size: x.size }); extra.push({ path: pp, base64: bytesToB64(await x.arrayBuffer()) }); }
    r.mailed = await sendMail(env, r.email, ...MAILS.pool(r));
    await updateInbox(env, 'pool', list => ({ list: [r].concat(list), result: id }),
      [{ path, base64: bytesToB64(await file.arrayBuffer()) }].concat(extra), '전문가 풀 등록 접수 ' + id);
    return reply(request, { ok: true, id });
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 전화(031-894-5120)로 알려 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
