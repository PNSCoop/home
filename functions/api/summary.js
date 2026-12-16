/* 관리자 대시보드·월간 보고서용 접수 요약  GET /api/summary?month=YYYY-MM (month 없으면 전체 현황만) */
import { json, readFile, CAN, REPOS } from '../_lib.js';

export async function onRequestGet({ request, env, data }) {
  const month = (new URL(request.url).searchParams.get('month') || '').match(/^\d{4}-\d\d$/);
  const can = CAN.approve(data.user);
  const out = { can };
  if (!can) return json(out);
  const read = async k => { try { const t = await readFile(env, REPOS.private, `inbox/${k}.json`); return t ? JSON.parse(t) : []; } catch (e) { return []; } };
  const [apply, donate, sub, pool, check, partner] = await Promise.all([read('apply'), read('donate'), read('subscribe'), read('pool'), read('check'), read('partner')]);
  const inM = x => month && String(x.at || '').startsWith(month[0]);
  out.apply = { total: apply.length, new: apply.filter(x => x.status === 'new').length, month: apply.filter(inM).length, recent: apply.slice(0, 3).map(x => ({ at: x.at, name: x.name, field: x.field, status: x.status })) };
  out.donate = { total: donate.length, new: donate.filter(x => x.status === 'new').length, month: donate.filter(inM).length, amount: donate.filter(inM).reduce((a, x) => a + (+x.amount || 0), 0), recent: donate.slice(0, 3).map(x => ({ at: x.at, name: x.name, kind: x.kind, status: x.status })) };
  out.subscribe = { on: sub.filter(x => x.status !== 'off').length, month: sub.filter(inM).length, off: sub.filter(x => x.status === 'off').length };
  out.pool = { total: pool.length, new: pool.filter(x => x.status === 'new').length, month: pool.filter(inM).length, recent: pool.slice(0, 3).map(x => ({ at: x.at, name: x.name, top: (x.fields || []).map(f => f.top).join(', '), status: x.status })) };
  out.check = { total: check.length, new: check.filter(x => x.status === 'new').length, month: check.filter(inM).length, recent: check.slice(0, 3).map(x => ({ at: x.at, name: x.org, top: (x.result || {}).title, status: x.status })) };
  out.partner = { total: partner.length, new: partner.filter(x => x.status === 'new').length, month: partner.filter(inM).length, recent: partner.slice(0, 3).map(x => ({ at: x.at, name: x.org, top: x.person, status: x.status })) };
  const last = L => L.reduce((m, x) => String(x.at || '') > m ? String(x.at || '') : m, '');
  out.last = { apply: last(apply), donate: last(donate), subscribe: last(sub), pool: last(pool), check: last(check), partner: last(partner) };
  return json(out);
}
