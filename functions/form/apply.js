/* 입사 지원서 받기: POST /form/apply (multipart/form-data) */
import { reply, cors, clean, newId, kstNow, bytesToB64, updateInbox, sendMail } from './_store.js';

const MAX = 10 * 1024 * 1024;
const EXT = /\.(pdf|hwp|hwpx|doc|docx)$/i;

export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

export async function onRequestPost({ request, env }) {
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true }); /* 자동 등록 차단용 빈칸 */
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 4000) return reply(request, { error: '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.' }, 400);
    if (f.get('agree') !== 'y') return reply(request, { error: '개인정보 수집·이용에 동의해 주세요.' }, 400);
    const r = {
      name: clean(f.get('name'), 40), gender: clean(f.get('gender'), 10), birth: clean(f.get('birth'), 4),
      addr: clean(f.get('addr'), 200), email: clean(f.get('email'), 120), phone: clean(f.get('phone'), 30),
      field: clean(f.get('field'), 60), edu: clean(f.get('edu'), 60), major: clean(f.get('major'), 80),
      careers: [1, 2, 3].map(i => ({ org: clean(f.get('c' + i + '_org'), 80), term: clean(f.get('c' + i + '_term'), 40), role: clean(f.get('c' + i + '_role'), 200) })).filter(c => c.org || c.role),
      msg: clean(f.get('msg'), 1000)
    };
    const need = { name: '이름', gender: '성별', birth: '출생연도', addr: '주소', email: '이메일', phone: '전화번호', field: '지원분야', edu: '최종학력' };
    for (const k in need) if (!r[k]) return reply(request, { error: need[k] + '을(를) 적어 주세요.' }, 400);
    if (!/^(19|20)\d\d$/.test(r.birth)) return reply(request, { error: '출생연도는 4자리 숫자로 적어 주세요.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    const file = f.get('resume');
    if (!file || typeof file === 'string' || !file.size) return reply(request, { error: '이력서 파일을 첨부해 주세요.' }, 400);
    if (file.size > MAX) return reply(request, { error: '이력서는 10MB 이하로 올려 주세요.' }, 400);
    if (!EXT.test(file.name)) return reply(request, { error: '이력서는 PDF, 한글(HWP/HWPX), 워드(DOC/DOCX) 파일만 받습니다.' }, 400);
    const id = newId();
    const ext = file.name.match(EXT)[0].toLowerCase();
    const path = `inbox/apply/${id}${ext}`;
    r.id = id; r.at = kstNow(); r.status = 'new'; r.memo = '';
    r.file = { path, name: clean(file.name, 120), size: file.size };
    await updateInbox(env, 'apply', list => ({ list: [r].concat(list), result: id }),
      [{ path, base64: bytesToB64(await file.arrayBuffer()) }], '입사 지원서 접수 ' + id);
    await sendMail(env, r.email, '입사 지원서가 접수되었습니다', r.name + '님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n' +
      '[' + r.field + '] 분야 입사 지원서와 이력서가 정상적으로 접수되었습니다. 관심 가져 주셔서 감사합니다.\n\n' +
      '■ 앞으로의 진행\n- 보내 주신 지원서는 사람과세상 인재풀에 등록해 둡니다.\n' +
      '- 해당 분야에 채용이 필요할 때 적어 주신 연락처로 먼저 연락드려 면접 일정을 잡겠습니다.\n' +
      '- 연락처나 경력이 바뀌면 지원서를 다시 보내 주셔도 됩니다.\n\n' +
      '■ 개인정보 안내\n제출하신 지원서와 이력서는 인재풀 관리와 채용에만 쓰고, 등록일부터 1년 뒤 파기합니다. 그 전에 삭제를 원하시면 언제든 알려 주세요.\n\n문의: 경영지원팀 031-894-5120');
    return reply(request, { ok: true, id });
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 전화(031-894-5120)로 알려 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
