#!/usr/bin/env python3
"""홈페이지를 '나스 중계 모드'로 바꾸기 (Cloudflare 프로그램 대신 나스 tools/nas/api 사용)

  python3 tools/nas/switch.py --check                         바꿀 자리가 모두 있는지만 확인(아무것도 안 바꿈)
  python3 tools/nas/switch.py https://lgnas-ksr.duckdns.org/neo1/pns/api/   실제로 바꿈 → git commit·push

되돌리기: 바꾼 커밋을 git revert 하면 그대로 Cloudflare 모드로 돌아감(주소·DNS 변경 없음).

바꾸는 것
  assets/stats.js      방문 기록 주소 → 나스 ?r=/t
  assets/forms.js      신청서 보낼 주소 → 나스 ?r=/form/…, 항목 이름을 f[이름][] 꼴로(PHP가 같은 이름 여러 개를 받도록)
  assets/nas-mode.js   새 파일. 관리자 화면 /api·/auth 요청을 나스로 돌리고 입장권(토큰) 로그인
  admin/index.html     admin.js 앞에 nas-mode.js 넣기
  .github/workflows/weekly-report.yml   월요일 리포트 호출 주소 → 나스
"""
import re, sys, os, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent

FD = ("function pnsFD(f){var a=new FormData(f),b=new FormData();a.forEach(function(v,k){b.append('f['+k+'][]',v)});return b}")

def edits(nas):
    q = nas.rstrip('/') + '/'
    return [
        ('assets/stats.js',
         re.compile(r"var END = [^\n]*?\? '/t' : 'https://www\.pns\.or\.kr/t';"),
         "var END = '%s?r=/t';" % q),
        ('assets/forms.js',
         re.compile(r"var BASE = [^\n]*?'/form/' : 'https://pns-home\.pages\.dev/form/';"),
         "var BASE = '%s?r=/form/';\n  %s" % (q, FD)),
        ('assets/forms.js',
         re.compile(r"\{ method: 'POST', body: new FormData\(f\) \}"),
         "{ method: 'POST', body: pnsFD(f) }"),
        ('admin/index.html',
         re.compile(r'(<script src="admin\.js\?v=\d+"></script>)'),
         r'<script src="../assets/nas-mode.js?v=1"></script>\n\1'),
        ('.github/workflows/weekly-report.yml',
         re.compile(r"https://www\.pns\.or\.kr/cron/weekly"),
         "'%s?r=/cron/weekly'" % q),
    ]

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    nas = args[0] if args else 'https://example.invalid/api/'
    if not check and not re.match(r'^https://[^\s\'"]+/$', nas):
        sys.exit('나스 프로그램 주소를 https://…/ 꼴로(끝에 / 포함) 적어 주세요.')
    if not check and 'nas-mode.js' in (ROOT / 'admin/index.html').read_text(encoding='utf-8'):
        sys.exit('이미 나스 모드입니다.')
    texts, bad = {}, []
    for path, rx, rep in edits(nas):
        t = texts.get(path) or (ROOT / path).read_text(encoding='utf-8')
        n = len(rx.findall(t))
        if n != 1: bad.append('%s: 바꿀 자리 %d곳 (1곳이어야 함) — %s' % (path, n, rx.pattern[:60])); continue
        texts[path] = rx.sub(lambda m: m.expand(rep) if '\\1' in rep else rep, t)
    for need in ["'../api/' + path", "fetch('/auth/' + path", "fetch('/auth/microsoft/start'", "fetch('/auth/microsoft/link'", "fetch('/auth/logout'", "authPost('microsoft/start'", "#ms=([a-z]+)"]:
        if need not in (ROOT / 'admin/admin.js').read_text(encoding='utf-8'): bad.append('admin/admin.js: nas-mode.js가 기대하는 부분이 바뀜 — ' + need)
    if bad:
        print('확인 실패:'); [print(' -', b) for b in bad]; sys.exit(1)
    if check:
        print('확인 완료: 바꿀 자리 %d곳이 모두 그대로 있습니다.' % len(edits(nas))); return
    for path, t in texts.items(): (ROOT / path).write_text(t, encoding='utf-8')
    js = (HERE / 'nas-mode.js').read_text(encoding='utf-8').replace('__NAS__', nas.rstrip('/') + '/')
    (ROOT / 'assets/nas-mode.js').write_text(js, encoding='utf-8')
    print('나스 모드로 바꿨습니다. 이제 git add -A && git commit -m "나스 중계 모드로 전환" && git push')
    print('되돌릴 때: git revert <그 커밋>')

if __name__ == '__main__':
    main()
