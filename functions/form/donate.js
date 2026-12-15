/* 후원(기부) 신청 받기: POST /form/donate
   2026 기부신청서(assets/docs/pns-donation-form-2026.hwp) 항목을 따르되,
   주민등록번호(사업자등록번호)·법인등록번호는 선택 입력이며, 적으면 DONATE_KEY 로 암호화해 저장합니다(키가 없으면 저장하지 않음). */
import { reply, cors, clean, newId, kstNow, updateInbox, sendMail } from './_store.js';
import { MAILS } from './_mails.js';
import { seal } from '../_crypt.js';

export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

export async function onRequestPost({ request, env }) {
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true });
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 4000) return reply(request, { error: '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.' }, 400);
    if (f.get('agree') !== 'y') return reply(request, { error: '개인정보 수집·이용에 동의해 주세요.' }, 400);
    const r = {
      kind: clean(f.get('kind'), 20), who: clean(f.get('who'), 10), plan: clean(f.get('plan'), 30),
      name: clean(f.get('name'), 60), rep: clean(f.get('rep'), 40), email: clean(f.get('email'), 120), phone: clean(f.get('phone'), 30),
      addr: clean(f.get('addr'), 200), amount: clean(f.get('amount'), 20).replace(/[^\d]/g, ''), goods: clean(f.get('goods'), 200),
      cond: clean(f.get('cond'), 500), rest: clean(f.get('rest'), 200), receipt: true, msg: clean(f.get('msg'), 1000)
    };
    if (!['순수기부금', '지정기부금', '실명제기부금'].includes(r.kind)) return reply(request, { error: '기부금 구분을 골라 주세요.' }, 400);
    const need = { name: '성명(법인명)', email: '이메일', phone: '연락처', addr: '주소' };
    for (const k in need) if (!r[k]) return reply(request, { error: need[k] + '을(를) 적어 주세요.' }, 400);
    if (!r.amount && !r.goods) return reply(request, { error: '기부금액이나 기부물품을 적어 주세요.' }, 400);
    if (r.kind === '지정기부금' && (!r.cond || !r.rest)) return reply(request, { error: '지정기부는 지정기부조건과 잔액처리방법을 적어 주세요.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    const idno = clean(f.get('idno'), 20).replace(/[^\d]/g, ''), corpno = clean(f.get('corpno'), 20).replace(/[^\d]/g, '');
    if (idno && idno.length !== 13 && idno.length !== 10) return reply(request, { error: '주민등록번호(13자리) 또는 사업자등록번호(10자리)를 확인해 주세요. 비워 두셔도 신청됩니다.' }, 400);
    if (corpno && corpno.length !== 13) return reply(request, { error: '법인등록번호(13자리)를 확인해 주세요. 비워 두셔도 신청됩니다.' }, 400);
    if (idno || corpno) {
      const m = idno.length === 13 ? idno.slice(0, 6) + '-*******' : idno ? idno.slice(0, 3) + '-' + idno.slice(3, 5) + '-*****' : '';
      if (env.DONATE_KEY) { r.idEnc = await seal(env, JSON.stringify({ idno, corpno })); r.idMask = [m, corpno ? '법인 ' + corpno.slice(0, 6) + '-*******' : ''].filter(Boolean).join(' · '); }
      else r.idNote = '번호를 적었지만 암호화 키가 없어 저장하지 않았습니다. 영수증 발급 때 전화로 확인해 주세요.';
    }
    r.id = newId(); r.at = kstNow(); r.status = 'new'; r.memo = '';
    r.mailed = await sendMail(env, r.email, ...MAILS.donate(r));
    await updateInbox(env, 'donate', list => ({ list: [r].concat(list), result: r.id }), [], '후원 신청 접수 ' + r.id);
    return reply(request, { ok: true, id: r.id });
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 010-8120-5880으로 알려 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
