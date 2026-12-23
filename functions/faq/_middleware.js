/* 자주 묻는 질문(/faq/): 자바스크립트를 돌리지 않는 검색로봇(네이버·다음 등)도 질문·답을 읽도록
   챗봇 데이터(assets/chatbot-data.js)로 목록을 미리 넣고, 구조화 데이터(FAQPage)를 붙임.
   관리자 > 챗봇 상담 답변에서 고치면 여기도 바로 바뀜. 화면에서는 faq.js가 다시 그림 */
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let CACHE = null, AT = 0;
async function data(env, origin) {
  if (CACHE && Date.now() - AT < 300e3) return CACHE;
  const r = await env.ASSETS.fetch(new URL('/assets/chatbot-data.js', origin));
  const t = await r.text(), i = t.indexOf('{', t.indexOf('PNS_CHAT_DATA')), j = t.lastIndexOf('}');
  CACHE = JSON.parse(t.slice(i, j + 1).replace(/^\s*(cats|items):/gm, '"$1":')); AT = Date.now();
  return CACHE;
}
export async function onRequest({ request, next, env }) {
  const res = await next();
  const u = new URL(request.url);
  if (!/^\/faq\/(index\.html)?$/.test(u.pathname) || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  let D; try { D = await data(env, u.origin); } catch (e) { return res; }
  const items = (D.items || []).filter(x => x.cat !== 'etc' && x.q && x.a);
  const cats = (D.cats || []).filter(c => c.id !== 'etc');
  const list = cats.map(c => {
    const L = items.filter(x => x.cat === c.id);
    return L.length ? `<h2>${esc(c.label)}</h2>` + L.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a).replace(/\n/g, '<br>')}</p></details>`).join('') : '';
  }).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) };
  return new HTMLRewriter()
    .on('#faq-list', { element(e) { e.setInnerContent(list, { html: true }); } })
    .on('head', { element(e) { e.append('<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>', { html: true }); } })
    .transform(res);
}
