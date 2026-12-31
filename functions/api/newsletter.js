/* 관리자 '뉴스레터 수신자' — 받는 사람 DB(비공개 저장소 inbox/newsletter.json)와 발송
   GET                         → { items }
   POST {op:'save', item}      → 추가·고치기 (id 없으면 새로)
   POST {op:'del', id}         → 지우기
   POST {op:'send', post, test, groups} → test면 나에게 1통. 아니면 고른 말머리(groups, 비우면 전체) 중 아직 이 호수를 안 받은 '받음' 상태 수신자에게 25명씩 보냄
                                  → { sent, fail, left }  (left가 0이 될 때까지 화면이 다시 부름)
   메일 본문: /data/newsletter-mail/<post>.html 이 있으면 그것, 없으면 글의 표지·첫 문단으로 만든 기본 본문
   홈페이지 '소식 받기'에서 '소식지(뉴스레터)'를 고른 분은 form/subscribe.js가 이 DB에 넣음 */
import { json, readFile, CAN, REPOS } from '../_lib.js';
import { updateInbox, sendMail, kstNow, newId, clean } from '../form/_store.js';

const BATCH = 25, SITE = 'https://www.pns.or.kr';
const GROUPS = ['직원', '조합원', '일반']; /* 그 밖은 '기타'로 직접 적은 말머리 */
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

async function load(env) { const t = await readFile(env, REPOS.private, 'inbox/newsletter.json'); return t ? JSON.parse(t) : []; }

export async function onRequestGet({ env, data }) {
  if (!CAN.staff(data.user)) return json({ error: '슈퍼관리자·관리자만 볼 수 있습니다.' }, 403);
  return json({ items: await load(env) });
}

async function mailOf(post) {
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p = await fetch(`${SITE}/data/posts/press/${post}.json`, { cf: { cacheTtl: 0 } }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!p || p.cat !== '뉴스레터') return null;
  const url = `${SITE}/board/p/press/${post}`;
  const plain = (p.body || '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n').replace(/\n\s*\n+/g, '\n').trim();
  const intro = (plain.split('\n').find(l => l.length > 40) || '').slice(0, 400);
  let html = await fetch(`${SITE}/data/newsletter-mail/${post}.html`, { cf: { cacheTtl: 0 } }).then(r => r.ok ? r.text() : '').catch(() => '');
  if (!html) {
    const img = p.thumb ? (/^https?:/.test(p.thumb) ? p.thumb : SITE + p.thumb) : '';
    html = `<div style="background:#eef1f5;padding:20px 0"><table align="center" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#fff;border-radius:10px;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif">` +
      (img ? `<tr><td><a href="${url}"><img src="${img}" width="640" alt="" style="display:block;width:100%;border-radius:10px 10px 0 0"></a></td></tr>` : '') +
      `<tr><td style="padding:24px 28px;color:#1f2427"><h2 style="font-size:20px;margin:0 0 12px">${esc(p.title)}</h2><p style="font-size:15px;line-height:1.7">${esc(intro)}</p>` +
      `<p style="text-align:center;margin:24px 0 8px"><a href="${url}" style="display:inline-block;background:#1f3a5c;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:10px 18px;border-radius:6px">뉴스레터 전체 보기</a></p></td></tr>` +
      `<tr><td style="padding:16px 28px 22px;border-top:1px solid #e5e8ec;font-size:12px;color:#888;text-align:center">사회적협동조합 사람과세상 · 대표전화 031-894-5120 · pns@pns.or.kr</td></tr></table></div>`;
  }
  const foot = `<p style="font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:12px;color:#999;text-align:center;margin:12px 0">이 메일은 사람과세상 소식 받기를 신청하신 분께 보내 드립니다. 더 받지 않으시려면 <a href="${SITE}/notify/#unsub" style="color:#999">수신 거부</a>를 눌러 주세요.</p>`;
  html = html.includes('</body>') ? html.replace('</body>', foot + '</body>') : html + foot;
  const m = /(\d{4})년\s*(\d{1,2})월호/.exec(p.title || '');
  const subject = m ? `뉴스레터 ${m[1]}년 ${m[2]}월호` : (p.title || '뉴스레터');
  const text = `${p.title}\n\n${intro}\n\n뉴스레터 보기: ${url}\n\n수신 거부: ${SITE}/notify/#unsub`;
  return { subject, text, html, title: p.title };
}

export async function onRequestPost({ request, env, data }) {
  if (!CAN.staff(data.user)) return json({ error: '슈퍼관리자·관리자만 할 수 있습니다.' }, 403);
  const b = await request.json().catch(() => ({}));
  const who = data.user.name || data.user.email;

  if (b.op === 'save') {
    const it = b.item || {}, email = clean(it.email, 120).toLowerCase();
    if (!isEmail(email)) return json({ error: '이메일 주소를 확인해 주세요.' }, 400);
    const v = { email, name: clean(it.name, 60), org: clean(it.org, 80), group: clean(it.group, 20) || '일반', status: it.status === 'off' ? 'off' : 'on', memo: clean(it.memo, 200) };
    const r = await updateInbox(env, 'newsletter', list => {
      const dup = list.find(x => x.email === email && x.id !== it.id);
      if (dup) return { list, result: { error: '이미 있는 이메일입니다: ' + (dup.name || email) } };
      const x = it.id && list.find(y => y.id === it.id);
      if (x) { Object.assign(x, v, { at2: kstNow(), by: who }); if (v.status === 'off' && !x.offAt) x.offAt = kstNow(); return { list, result: { ok: true } }; }
      return { list: [Object.assign({ id: newId(), at: kstNow(), src: 'admin', by: who }, v)].concat(list), result: { ok: true } };
    }, [], '뉴스레터 수신자 저장');
    return json(r, r.error ? 400 : 200);
  }

  if (b.op === 'del') {
    const r = await updateInbox(env, 'newsletter', list => ({ list: list.filter(x => x.id !== b.id), result: { ok: true } }), [], '뉴스레터 수신자 삭제');
    return json(r);
  }

  if (b.op === 'send') {
    if (!/^[\w-]{3,40}$/.test(b.post || '')) return json({ error: '보낼 뉴스레터를 골라 주세요.' }, 400);
    const m = await mailOf(b.post);
    if (!m) return json({ error: '뉴스레터 글을 찾지 못했습니다.' }, 404);
    if (b.test) {
      const ok = await sendMail(env, data.user.email, '[테스트] ' + m.subject, m.text, m.html);
      return json(ok ? { sent: 1, fail: 0, left: 0, to: data.user.email } : { error: '메일을 보내지 못했습니다. 메일 설정을 확인해 주세요.' }, ok ? 200 : 500);
    }
    const all = await load(env);
    const gs = Array.isArray(b.groups) ? b.groups : [];
    const todo = all.filter(x => x.status !== 'off' && isEmail(x.email || '') && !(x.sent && x.sent[b.post]) && (!gs.length || gs.includes(x.group || '일반')));
    const now = todo.slice(0, BATCH), ok = [], bad = [];
    for (const x of now) (await sendMail(env, x.email, m.subject, m.text, m.html) ? ok : bad).push(x.id);
    if (ok.length || bad.length) await updateInbox(env, 'newsletter', list => {
      list.forEach(x => { if (ok.includes(x.id)) { x.sent = Object.assign({}, x.sent, { [b.post]: kstNow() }); delete x.fail; } else if (bad.includes(x.id)) x.fail = kstNow(); });
      return { list, result: null };
    }, [], `뉴스레터 발송 ${b.post} ${ok.length}명`);
    return json({ sent: ok.length, fail: bad.length, left: Math.max(0, todo.length - now.length), stop: !ok.length });
  }
  return json({ error: 'op 값이 필요합니다.' }, 400);
}
