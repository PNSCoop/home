/* 모집·소식 알림 신청: POST /form/subscribe  (이메일만 받고 비공개 저장소 inbox/subscribe.json 에 보관)
   같은 이메일이 다시 신청하면 관심 분야만 바꿉니다. */
import { reply, cors, clean, newId, kstNow, updateInbox, sendMail } from './_store.js';

export const TOPICS = ['창업지원 모집', '성장지원 모집', '교육·행사', '채용', '소식지(뉴스레터)'];
export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

export async function onRequestPost({ request, env }) {
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true });
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 3000) return reply(request, { error: '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.' }, 400);
    const email = clean(f.get('email'), 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    if (f.get('unsub') === 'y') {
      const r = await updateInbox(env, 'subscribe', list => {
        const x = list.find(v => v.email === email);
        if (x) { x.status = 'off'; x.offAt = kstNow(); }
        return { list, result: { ok: true } };
      }, [], '알림 수신 거부');
      return reply(request, r);
    }
    if (f.get('agree') !== 'y') return reply(request, { error: '개인정보 수집·이용에 동의해 주세요.' }, 400);
    const topics = f.getAll('topic').map(t => clean(t, 30)).filter(t => TOPICS.includes(t));
    if (!topics.length) return reply(request, { error: '받고 싶은 알림을 하나 이상 골라 주세요.' }, 400);
    const name = clean(f.get('name'), 60), org = clean(f.get('org'), 80);
    const res = await updateInbox(env, 'subscribe', list => {
      const x = list.find(v => v.email === email);
      if (x) { Object.assign(x, { topics, name: name || x.name, org: org || x.org, status: 'on', at2: kstNow() }); return { list, result: { ok: true, again: true } }; }
      return { list: [{ id: newId(), at: kstNow(), email, name, org, topics, status: 'on', memo: '' }].concat(list), result: { ok: true } };
    }, [], '알림 신청 접수');
    if (res && res.ok && !res.again) await sendMail(env, email, '모집 알림 신청이 완료되었습니다', (name ? name + '님, ' : '') + '안녕하세요. 사회적협동조합 사람과세상입니다.\n\n' +
      '모집 알림 신청이 완료되었습니다. 앞으로 아래 분야의 모집 공고가 올라오면 이 주소로 알려 드리겠습니다.\n\n' +
      topics.map(t => '- ' + t).join('\n') + '\n\n알림을 그만 받고 싶으시면 홈페이지 [모집 알림 받기] 페이지에서 해지하시거나 알려 주세요.\nhttps://www.pns.or.kr/notify/');
    return reply(request, res);
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도해 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
