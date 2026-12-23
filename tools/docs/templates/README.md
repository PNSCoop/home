# 사람과세상 문서 템플릿 세트 만드는 스크립트

- `build_hwpx.py` (+ `hwpxkit.py`): 한글(HWPX) 템플릿 13종. python-hwpx 7.x 필요.
- `render_hwpx.py`: HWPX 근사 미리보기(HTML) — 지침서 썸네일용. 실제 모양은 한글에서 확인.
- `ppt/deck_wide.js`, `ppt/deck_print.js`: 발표(16:9)·문서형(A4)·교육 인쇄물 PPTX (pptxgenjs + pptx 스킬의 apply_theme.js).
- `guide.py`: 지침서 PDF (tools/docs/profile/build.py의 CSS·렌더러 재사용).
- 기관 소개서·브로슈어·리플릿 PDF는 `tools/docs/profile/build.py` → assets/docs/pns-{profile,brochure,leaflet}-2026*.pdf (홈페이지 기관소개 › 소개 자료).
- 결과물 배포 위치: 나스 공용폴더 `4. 공용폴더/07. 사람과세상 문서 템플릿(2027)`.
