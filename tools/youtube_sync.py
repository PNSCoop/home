"""사람과세상 유튜브 채널의 새 영상을 data/videos.json에 넣습니다.
- 채널 RSS(최근 15개)를 읽고, 이미 있는 영상은 건너뜁니다.
- 쇼츠는 넣지 않습니다(youtube.com/shorts/ID 주소가 열리면 쇼츠).
- 제목으로 섹션을 정하고, 정하지 못하면 미분류('')로 넣어 사이트에는 보이지 않게 합니다(관리자 화면에서 지정).
"""
import json, re, urllib.request, urllib.error, xml.etree.ElementTree as ET
CHANNEL = 'UCImvs8jMNp8mggX1YIaOlzw'
PATH = 'data/videos.json'
RULES = [  # (섹션, 제목에 들어 있는 말) 위에서부터 먼저 맞는 것
    ('esgc', r'ESG\s*(강좌|아카데미|교육)'),
    ('esg', r'ESG'),
    ('cert', r'인증|예비\s*사회적기업|지정|사업보고서|재정지원|일자리\s*창출'),
    ('teams', r'창업팀\s*소개|대표\s*인터뷰|창업팀'),
    ('startup', r'창업|육성사업|AIM|아이템|사업계획'),
    ('story', r'인터뷰|이야기|사회적기업가'),
    ('biz', r'회계|노무|세무|마케팅|경영|실무|강좌'),
]
UA = {'User-Agent': 'Mozilla/5.0 (PNS youtube sync)'}

def classify(title):
    for cat, pat in RULES:
        if re.search(pat, title, re.I):
            return cat
    return ''

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None

def is_short(vid):
    opener = urllib.request.build_opener(NoRedirect)
    try:
        r = opener.open(urllib.request.Request(f'https://www.youtube.com/shorts/{vid}', headers=UA), timeout=20)
        return r.status == 200
    except urllib.error.HTTPError as e:
        return False  # 303 등 다른 주소로 넘기면 일반 영상
    except Exception:
        return False

def main():
    videos = json.load(open(PATH, encoding='utf-8'))
    have = {v[0] for v in videos}
    feed = urllib.request.urlopen(urllib.request.Request(f'https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}', headers=UA), timeout=30).read()
    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
    new = []
    for e in ET.fromstring(feed).findall('a:entry', ns):
        vid = e.find('yt:videoId', ns).text
        title = e.find('a:title', ns).text or ''
        year = (e.find('a:published', ns).text or '')[:4]
        if vid in have:
            continue
        if is_short(vid):
            print('쇼츠 건너뜀:', title)
            continue
        cat = classify(title)
        print('추가:', cat or '미분류', title)
        new.append([vid, title, cat, int(year) if year.isdigit() else year])
    if new:
        videos = new + videos
        with open(PATH, 'w', encoding='utf-8') as f:
            json.dump(videos, f, ensure_ascii=False, indent=0)
    print(f'새 영상 {len(new)}개')

if __name__ == '__main__':
    main()
