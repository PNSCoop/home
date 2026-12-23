/* 사업제휴(협업 제안) 신청: POST /form/partner
   업체·기관명, 담당자, 전화, 이메일, 간단한 메모만 받고 비공개 저장소 inbox/partner.json 에 보관.
   신청자에게 접수 확인 메일을 보내고, 담당자가 1주일 안에 전화로 연락합니다. */
import { reply, cors, clean, newId, kstNow, updateInbox, sendMail } from './_store.js';
import { MAILS } from './_mails.js';

export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

export async function onRequestPost({ request, env }) {
  const en = (await request.clone().formData().catch(() => null))?.get('lang') === 'en';
  const E = (ko, eng) => en ? eng : ko;
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true });
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 3000) return reply(request, { error: E('너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.', 'Submitted too quickly. Please try again in a moment.') }, 400);
    if (f.get('agree') !== 'y') return reply(request, { error: E('개인정보 수집·이용에 동의해 주세요.', 'Please agree to the collection and use of personal information.') }, 400);
    const r = { org: clean(f.get('org'), 80), person: clean(f.get('person'), 40), phone: clean(f.get('phone'), 30), email: clean(f.get('email'), 120), msg: clean(f.get('msg'), 1500), topic: clean(f.get('topic'), 20) || '사업제휴', lang: en ? 'en' : 'ko' };
    const need = en ? { org: 'Organization name', person: 'Contact person', phone: 'Phone', email: 'Email' } : { org: '업체·기관명', person: '담당자 이름', phone: '전화번호', email: '이메일' };
    for (const k in need) if (!r[k]) return reply(request, { error: E(need[k] + '을(를) 적어 주세요.', 'Please enter: ' + need[k]) }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: E('이메일 주소를 확인해 주세요.', 'Please check the email address.') }, 400);
    r.interest = f.getAll('interest').map(x => clean(x, 30)).filter(Boolean).slice(0, 8).join(', ');
    r.name = r.org; r.id = newId(); r.at = kstNow(); r.status = 'new'; r.memo = '';
    r.mailed = await sendMail(env, r.email, ...MAILS.partner(r));
    await updateInbox(env, 'partner', list => ({ list: [r].concat(list), result: r.id }), [], '사업제휴 신청 접수 ' + r.id);
    return reply(request, { ok: true, id: r.id });
  } catch (e) {
    return reply(request, { error: E('저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 031-894-5120으로 연락해 주세요.', 'Something went wrong. Please try again later or call +82-31-894-5120.'), detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
