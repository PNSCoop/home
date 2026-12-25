<?php
/* 사람과세상 중계 프로그램 설정 견본.
   보통은 이 파일을 만질 필요가 없습니다: 사무실 컴퓨터에서 이 폴더 주소를 열면 나오는 설치 화면이 config.php를 만들어 줍니다.
   설치 화면을 쓸 수 없을 때만 이 파일을 config.php로 복사해 값을 채우세요. config.php는 저장소·메일·대화창에 올리지 마세요. */
if (!defined('PNS_API')) { http_response_code(404); exit; }
return [
  'GH_TOKEN' => '',              // 필수. GitHub 토큰(home·home-media·home-archive 쓰기 + Actions 쓰기)
  'GH_OWNER' => 'PNSCoop',
  'SUPER_ADMINS' => '',          // 예비 슈퍼관리자 이메일(쉼표로 여러 명)
  'SESSION_SECRET' => '',        // 필수. 아무 긴 무작위 글자(64자 이상)
  'DATA_DIR' => '',              // 필수. 통계·임시 파일 폴더(나스 안의 절대 경로). 이름을 짐작하기 어렵게
  'PUBLIC_URL' => '',            // 이 프로그램 주소, 예: https://lgnas-ksr.duckdns.org/neo1/pns/api/
  'ADMIN_URL' => 'https://www.pns.or.kr/admin/',
  'MAIL_HOOK' => '', 'MAIL_HOOK_KEY' => '',          // 신청 확인 메일(Apps Script)
  'RESEND_API_KEY' => '', 'MAIL_FROM' => '',          // (예비) Resend
  'DONATE_KEY' => '',            // 후원 신청 번호 암호화. Cloudflare 값과 같아야 기존 번호를 풂
  'NAS_SECRET' => '', 'NAS_ENDPOINT' => '', 'FILES_PUBLIC_BASE' => '', 'PUBLIC_SITE' => 'https://pnscoop.github.io/home/',
  'MS_LOGIN_SECRET' => '',       // Microsoft 로그인(선택)
  'MS_ALLOW_GUESTS' => '0',      // 1이면 직원 명단에 role=guest와 ms 계정이 적힌 팀즈 게스트도 MS 로그인 허용
  'FB_PAGE_ID' => '', 'FB_PAGE_TOKEN' => '', 'GSC_KEY' => '', 'BING_KEY' => '',
  'EXTRA_ORIGINS' => '',         // 홈페이지 주소가 더 생기면 쉼표로
  'TRUST_PROXY' => '0',          // 나스 앞에 역방향 프록시가 있어 접속 주소가 모두 같게 보이면 1
  'CA_BUNDLE' => '',             // 'system'이면 나스 기본 인증서 목록을 씀(보통 비워 둠: 함께 든 cacert.pem 사용)
];
