/* 사회적기업 자가진단 결과 받기: POST /form/check → 비공개 저장소 inbox/check.json
   결과지 메일: Cloudflare 설정에 RESEND_API_KEY(비밀)와 MAIL_FROM(예: 사람과세상 <보내는 주소>)이 있으면 바로 보냅니다.
   없으면 저장만 하고, 관리자 화면에서 [결과 메일 쓰기]로 보냅니다. */
import { reply, cors, clean, newId, kstNow, updateInbox } from './_store.js';

export async function onRequestOptions({ request }) { return new Response(null, { status: 204, headers: cors(request) }); }

const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mailHTML(r) {
  const R = r.result, st = R.mode === 'start', mk = st ? { ok: ['✓', '잘 준비됨', '#15803d'], no: ['✕', '더 준비', '#b91c1c'], chk: ['!', '보완', '#b45309'] } : { ok: ['✓', '충족', '#15803d'], no: ['✕', '부족', '#b91c1c'], chk: ['?', '확인 필요', '#b45309'] };
  return `<div style="font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:620px;margin:0 auto;color:#111;line-height:1.6">
<p style="color:#1f3b5c;font-weight:700;margin:0">사회적협동조합 사람과세상</p>
<h2 style="margin:4px 0 16px">${E(R.title)} 자가진단 결과</h2>
<p>${E(r.org)} ${E(r.name || '')}님, 자가진단을 해 주셔서 고맙습니다.</p>
<div style="background:#f3f6fb;border-radius:10px;padding:14px 16px;margin:12px 0"><b>${E(R.verdict)}</b><br>${st ? '' : `<span style="font-size:13px;color:#555">충족 ${R.c.ok} · 부족 ${R.c.no} · 확인 필요 ${R.c.chk}</span>`}</div>
<table style="width:100%;border-collapse:collapse;font-size:14px">${R.items.map(x => `<tr><td style="padding:10px 8px;border-bottom:1px solid #eee;vertical-align:top;width:90px;color:${mk[x.s][2]};font-weight:700">${mk[x.s][0]} ${mk[x.s][1]}</td><td style="padding:10px 8px;border-bottom:1px solid #eee"><b>${E(x.n)}</b><br>${E(x.m)}</td></tr>`).join('')}</table>
<p style="font-size:12px;color:#777;margin-top:16px">입력하신 답으로 만든 참고용 진단입니다. 실제 지정·인증은 공고와 서류 검토·현장실사·심사로 정해지며, 공고마다 세부 조건이 다를 수 있습니다.</p>
<p>부족한 요건을 어떻게 채울지 궁금하시면 편하게 연락 주세요.<br>사람과세상 031-894-5120 · <a href="https://www.pns.or.kr/">www.pns.or.kr</a></p></div>`;
}

export async function onRequestPost({ request, env }) {
  try {
    const f = await request.formData();
    if (clean(f.get('website'))) return reply(request, { ok: true });
    const t0 = +f.get('t0') || 0;
    if (t0 && Date.now() - t0 < 3000) return reply(request, { error: '너무 빨리 제출되었습니다. 잠시 후 다시 눌러 주세요.' }, 400);
    if (f.get('agree') !== 'y') return reply(request, { error: '개인정보 수집·이용에 동의해 주세요.' }, 400);
    const r = { org: clean(f.get('org'), 80), name: clean(f.get('name'), 40), email: clean(f.get('email'), 120), phone: clean(f.get('phone'), 30), consult: f.get('consult') === 'y' };
    if (!r.org) return reply(request, { error: '기업·팀 이름을 적어 주세요.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return reply(request, { error: '이메일 주소를 확인해 주세요.' }, 400);
    if (!r.phone) return reply(request, { error: '연락처를 적어 주세요.' }, 400);
    let res; try { res = JSON.parse(String(f.get('result') || '')); } catch (e) { res = null; }
    if (!res || !Array.isArray(res.items) || !res.c) return reply(request, { error: '진단 결과가 없습니다. 결과 보기를 다시 눌러 주세요.' }, 400);
    r.result = {
      mode: ['start', 'pre', 'cert'].includes(res.mode) ? res.mode : 'pre', title: clean(res.title, 40), verdict: clean(res.verdict, 300),
      c: { ok: +res.c.ok || 0, no: +res.c.no || 0, chk: +res.c.chk || 0 },
      items: res.items.slice(0, 40).map(x => ({ n: clean(x.n, 80), s: ['ok', 'no', 'chk'].includes(x.s) ? x.s : 'chk', m: clean(x.m, 800) })),
      answers: Object.fromEntries(Object.entries(res.answers || {}).slice(0, 30).map(([k, v]) => [clean(k, 10), clean(v, 20)]))
    };
    r.id = newId(); r.at = kstNow(); r.status = 'new'; r.memo = ''; r.mailed = false;
    if (env.RESEND_API_KEY && env.MAIL_FROM) {
      try {
        const m = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
          body: JSON.stringify({ from: env.MAIL_FROM, to: [r.email], subject: `[사람과세상] ${r.result.title} 자가진단 결과`, html: mailHTML(r) }) });
        r.mailed = m.ok;
      } catch (e) { r.mailed = false; }
    }
    await updateInbox(env, 'check', list => ({ list: [r].concat(list), result: r.id }), [], '자가진단 결과 접수 ' + r.id);
    return reply(request, { ok: true, mailed: r.mailed });
  } catch (e) {
    return reply(request, { error: '저장 중 오류가 났습니다. 잠시 뒤 다시 시도해 주세요.', detail: String(e.message || e).slice(0, 120) }, 500);
  }
}
