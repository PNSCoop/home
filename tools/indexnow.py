"""IndexNow: 바뀐 글·페이지 주소를 검색엔진(빙·네이버·얀덱스 등 IndexNow 참여 엔진)에 바로 알림.
   GitHub Actions(.github/workflows/indexnow.yml)가 main에 올라올 때마다 배포를 기다린 뒤 실행.
   키는 공개해도 되는 값(사이트 소유 확인용)이며 저장소 맨 위 <키>.txt 파일과 같아야 함.
   쓰는 법: python3 tools/indexnow.py <이전 커밋> <새 커밋>"""
import json, os, re, subprocess, sys, urllib.request
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = 'https://www.pns.or.kr'
KEY = next(f[:-4] for f in os.listdir(R) if re.fullmatch(r'[0-9a-f]{32}\.txt', f))
a, b = sys.argv[1], sys.argv[2]
if not a or set(a) == {'0'}: a = b + '~1'
names = subprocess.check_output(['git', '-C', R, 'diff', '--name-only', '--diff-filter=AM', a, b]).decode().split('\n')
urls = []
for n in names:
    m = re.fullmatch(r'data/posts/(\w+)/([\w.-]+)\.json', n)
    if m: urls.append(f'{SITE}/board/view?b={m[1]}&id={m[2]}'); continue
    m = re.fullmatch(r'data/en/posts/(\w+)/([\w.-]+)\.json', n)
    if m: urls.append(f'{SITE}/en/board/view?b={m[1]}&id={m[2]}'); continue
    m = re.fullmatch(r'((?:en/)?(?:[\w-]+/)*)index\.html', n)
    if m and not m[1].startswith(('admin/', 'tools/', 's/')): urls.append(f'{SITE}/{m[1]}')
urls = list(dict.fromkeys(urls))[:1000]
if not urls: print('알릴 주소 없음'); sys.exit(0)
body = json.dumps({'host': 'www.pns.or.kr', 'key': KEY, 'keyLocation': f'{SITE}/{KEY}.txt', 'urlList': urls}).encode()
req = urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'})
print('\n'.join(urls[:20]))
try:
    with urllib.request.urlopen(req, timeout=30) as r: print('IndexNow', r.status, len(urls), '건')
except urllib.error.HTTPError as e: print('IndexNow 오류', e.code, e.read()[:300])
except Exception as e: print('IndexNow 보내지 못함', e)
