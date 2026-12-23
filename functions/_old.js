/* 옛 홈페이지 주소(…/mp3_sub4.php?com_board_id=2&com_board_idx=139 같은 것)를 새 글 주소로 301 이동.
   검색엔진·즐겨찾기·옛 링크로 들어온 사람이 메인이 아니라 바로 그 글을 보게 하고, 검색 순위도 새 주소로 넘김.
   대응표: data/old-map.json ("게시판번호-글번호": [새 게시판, 새 글 id]) */
const BOARD = { 1: 'notice', 2: 'data', 8: 'press', 9: 'press', 21: 'news', 23: 'news', 24: 'news', 28: 'blog' };
let MAP = null;
export async function oldRedirect({ request, env }) {
  const u = new URL(request.url), q = u.searchParams;
  const bid = (q.get('com_board_id') || '').replace(/\D/g, ''), idx = (q.get('com_board_idx') || '').replace(/\D/g, '');
  let to = '/';
  if (bid && idx) {
    if (!MAP) { try { const r = await env.ASSETS.fetch(new URL('/data/old-map.json', u.origin)); MAP = r.ok ? await r.json() : {}; } catch (e) { MAP = {}; } }
    const hit = MAP[bid + '-' + idx];
    if (hit) to = '/board/view?b=' + hit[0] + '&id=' + encodeURIComponent(hit[1]);
    else if (BOARD[bid]) to = '/board/?b=' + BOARD[bid];
  } else if (bid && BOARD[bid]) to = '/board/?b=' + BOARD[bid];
  return new Response(null, { status: 301, headers: { Location: to, 'Cache-Control': 'public, max-age=86400' } });
}
