# 작업 메모
- 사용자가 "홈페이지 개선 사항"을 이야기하면, 비공개 저장소 PNSCoop/home-archive의 `홈페이지_개선할일.md`를 먼저 읽고 남은 항목을 정리해 제시한다.
- 끝낸 항목은 그 파일에서 지우거나 [완료]로 표시한다.
- 홈페이지(한국어)를 고치면, 따로 말하지 않아도 영문 사이트(/en/)에도 같이 반영한다. 새 한국어 문구는 tools/en/extract.py·extract_js.py로 찾아 ko2en.json·js2en.json에 번역을 넣고 `python3 tools/en/build.py`로 다시 만든다(끝에 tools/seo.py가 돌아 hreflang·sitemap.xml·robots.txt도 갱신됨). 게시글은 한국어 그대로 두되, 인사이트 칼럼은 영문본(data/en/)도 함께 고친다.
