# 나스 중계 프로그램 (Cloudflare 대신 쓸 준비)

Cloudflare 무료 한도(하루 10만 번)가 다시 막히면, 로그인·관리자 저장·신청서·방문 통계를
사무실 나스가 맡도록 바꾸기 위한 프로그램입니다. **넣어 두기만 해서는 홈페이지가 바뀌지 않습니다.**
홈페이지 화면(정적 페이지)은 그대로 Cloudflare Pages가 무료·무제한으로 보여 줍니다.

## 1. 나스에 넣기 (한 번만)
1. 이 `api` 폴더를 통째로 나스의 `neo1/pns/` 안에 복사 → `neo1/pns/api/`
   (pns-upload.php·pns-jandi.php가 있는 곳 옆)
2. **사무실 컴퓨터**에서 `https://lgnas-ksr.duckdns.org/neo1/pns/api/` 열기 → 설치 화면
   - GitHub 토큰만 꼭 넣으면 되고, 나스 비밀값·주소는 자동으로 채워집니다.
   - 메일 키(MAIL_HOOK, MAIL_HOOK_KEY)·후원 암호화 키(DONATE_KEY)는 Cloudflare에 넣었던 값과 같게.
3. `…/api/?r=/health&net=1` 을 열어 `"ok":true` 확인
4. (선택) 접속 지역 통계: 관리자 화면이 나스 모드가 된 뒤 슈퍼관리자가 '지역 자료 받기'(nas-update, what=geo)

설정 파일 `config.php`와 자료 폴더 `_data_…`는 나스에만 있습니다. 저장소·메일·대화창에 올리지 마세요.

## 2. 바꾸기 (필요할 때)
```
python3 tools/nas/switch.py --check          # 바꿀 자리 확인만
python3 tools/nas/switch.py https://lgnas-ksr.duckdns.org/neo1/pns/api/
git add -A && git commit -m "나스 중계 모드로 전환" && git push
```
바뀌는 것: 방문 기록(stats.js)·신청서(forms.js) 보내는 곳, 관리자 화면(nas-mode.js 추가), 월요일 리포트 호출 주소.
주소·DNS는 그대로입니다.

Microsoft 로그인을 계속 쓰려면 Entra 앱(28205618-…)의 리디렉션 URI에
`https://lgnas-ksr.duckdns.org/neo1/pns/api/?r=/auth/microsoft/callback` 을 하나 더 넣고, 설치 화면에 클라이언트 암호를 넣습니다.

마인드맵: 나스 모드에서는 관리자 화면이 나스에서 입장권을 받아 엽니다. 마인드맵 프로그램(mind2)의
'홈페이지 확인 주소'를 `…/api/?r=/auth/mindmap` 으로 바꾸면 나스 안에서 확인이 끝나
'홈페이지에 연결하지 못했습니다' 문제도 사라집니다.

## 3. 되돌리기
전환 커밋을 `git revert` 하면 Cloudflare 모드로 돌아갑니다.
(나스 모드 동안의 방문 통계는 나스 `_data_…/stats.sqlite`에 남고, 그 전 통계는 Cloudflare D1에 남습니다.)

## 고칠 때
저장소의 `tools/nas/api/`를 고쳐 main에 올린 뒤, 슈퍼관리자가 관리자 화면에서 '나스 프로그램 업데이트'
(POST `/api/nas-update` {what:'code'})를 누르면 나스가 스스로 새 파일을 받습니다(이전 파일은 자료 폴더에 보관).

## 같은 문제를 막는 장치
- 봇·검색 수집기는 기록하지 않고 조용히 넘김, 주소별 횟수 제한(`_data_…/rate`)
- 공개 자료(data/*.json)는 홈페이지 주소가 아니라 GitHub에서 읽음(나스가 홈페이지에 못 닿아도 동작)
- 임시 계정: 직원 명단에 `role: "guest"`, `exp: "YYYY-MM-DD"` → 기한 지나면 자동으로 로그인 막힘

성과관리(KPI) 로그인 연동: 나스 모드로 전환하면 성과관리 docker-compose.yml의 environment에 `HOME_SSO=…/api/?r=/auth/kpi` 를 넣어야 나스 안에서 확인이 끝남.
