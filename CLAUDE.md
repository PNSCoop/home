# 작업 메모
- 사용자가 "홈페이지 개선 사항"을 이야기하면, 비공개 저장소 PNSCoop/home-archive의 `홈페이지_개선할일.md`를 먼저 읽고 남은 항목을 정리해 제시한다.
- 끝낸 항목은 그 파일에서 지우거나 [완료]로 표시한다.
- 홈페이지(한국어)를 고치면, 따로 말하지 않아도 영문 사이트(/en/)에도 같이 반영한다. 새 한국어 문구는 tools/en/extract.py·extract_js.py로 찾아 ko2en.json·js2en.json에 번역을 넣고 `python3 tools/en/build.py`로 다시 만든다(끝에 tools/seo.py가 돌아 hreflang·sitemap.xml·robots.txt도 갱신됨). 게시글은 한국어 그대로 두되, 인사이트 칼럼은 영문본(data/en/)도 함께 고친다.
- 영문 로고(2026-12-16 사용자 확정): 한국어 로고의 '사람과세상' 자리만 바꾼 두 안을 쓴다. 지금 영문 사이트·영문 PDF에는 A안 PNSC(세리프 Times 계열 = Liberation Serif Regular, 장평·자간 기본) 아래에 'PEOPLE & SOCIETY' / 'SOCIAL COOPERATIVE' 두 줄(같은 크기·같은 색·Medium·왼쪽 정렬) = assets/ci/pns-pnsc*.png (스크립트 tools/en/docs/logo_pnsc_2line.py). 다른 후보 2안 PNSCoop(PNS 굵게 + Coop 가늘게) = assets/ci/pns-pnscoop*.png. 만드는 스크립트: tools/en/docs/logo_pnsc.py. 필기체·'People & Society' 글자 로고는 사용자가 원하지 않음.
