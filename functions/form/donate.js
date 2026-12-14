/* 후원(기부) 신청 받기: POST /form/donate
   운영규정 「기부금 관리 및 운영 규정」 별지 1 기부신청서 항목을 따르되,
   주민등록번호·사업자등록번호는 온라인으로 받지 않고 담당자가 영수증 발급 때 따로 확인합니다. */
import { reply, cors, clean, newId, kstNow, updateInbox, sendMail } from './_store.js';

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
      cond: clean(f.get('cond'), 500), rest: clean(f.get('rest'), 200), receipt: f.get('receipt') === 'y', msg: clean(f.get('msg'), 1000)
    };
    if (!['순수기부금', '지정기부금', '실명제기부금'].includes(r.kind)) return reply(request, { error: '기부금 구분을 골라 주세요.' }, 400);
    const need = { name: '성명(법인명)', email: '이메일', phone: '연락처', addr: '주소' };
    for (const k in need) if (!r[k]) return reply(request, { error: need[k] + '을(를) 적어 주세요.' }, 400);
    if (!r.amount && !r.goods) return reply(request, { error: '기부금액이나 기부물품을 적어 주세요.' }, 400);
    if (r.kind !== '순수기부금' && !r.cond) return reply(request, { error: '지정·실명제 기부는 기부조건(쓰일 곳)을 적어 주세요.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    r.id = newId(); r.at = kstNow(); r.status = 'new'; r.memo = '';
    await updateInbox(env, 'donate', list => ({ list: [r].concat(list), result: r.id }), [], '후원 신청 접수 ' + r.id);
    await sendMail(env, r.email, '후원 신청이 접수되었습니다', r.name + '님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n' +
      '사회연대경제가 자라는 길에 함께해 주셔서 진심으로 감사합니다. 후원 신청이 정상적으로 접수되었습니다.\n\n' +
      '■ 접수 내용\n- 기부금 구분: ' + r.kind + (r.amount ? '\n- 기부금액: ' + Number(r.amount).toLocaleString('ko-KR') + '원' : '') + (r.goods ? '\n- 기부물품: ' + r.goods : '') + '\n\n' +
      '■ 앞으로의 진행\n- 신청일부터 2주 안에 기부 목적을 검토해 결과를 알려 드리고, 담당자가 연락드려 납부 방법을 안내합니다.\n' +
      '- 납부가 확인되면 기부금영수증을 이 이메일로 보내 드립니다.\n- 보내 주신 후원금은 지정하신 목적사업에, 조건 없는 기부금은 고유목적사업에 쓰고 모금·사용 내역을 홈페이지에 공개합니다.\n\n후원 문의: 경영지원팀 010-8120-5880');
    return reply(request, { ok: true, id: r.id });
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도하거나 010-8120-5880으로 알려 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
