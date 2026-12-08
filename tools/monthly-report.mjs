#!/usr/bin/env node
/* 매달 1일 자동 작업: 지난달 월간 리포트 초안(한글)을 만들어 비공개 저장소 reports/YYYY-MM.json 에 둡니다.
   사용: node tools/monthly-report.mjs <home 폴더> <home-archive 폴더> [YYYY-MM]
   - 이미 사람이 고친 초안(by 있음)이나 공개된 리포트는 건드리지 않습니다.
   - 영문(en)은 비워 두며, 자동 작업이 이어서 번역해 채웁니다. */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const [home, arc, mArg] = process.argv.slice(2);
if (!home || !arc) { console.error('usage: monthly-report.mjs <home> <home-archive> [YYYY-MM]'); process.exit(1); }
const require = createRequire(import.meta.url);
const R = require(path.resolve(home, 'assets/report-build.js'));
const now = new Date(Date.now() + 9 * 3600e3);
const m = mArg || new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
const B = {}; for (const k of ['notice', 'blog', 'press']) B[k] = JSON.parse(fs.readFileSync(path.join(home, 'data', k + '.json'), 'utf8')).posts;
const out = path.join(arc, 'reports', m + '.json');
if (fs.existsSync(out)) { const old = JSON.parse(fs.readFileSync(out, 'utf8')); if (old.status === 'published' || old.by) { console.log('SKIP ' + out + ' (' + (old.status === 'published' ? '공개됨' : '사람이 고친 초안') + ')'); process.exit(0); } }
const d = R.build(B, m); d.auto = true;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(d, null, 1));
console.log('WROTE ' + out + ' done=' + d.ko.done.length + ' next=' + d.ko.next.length);
