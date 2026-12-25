<?php
/* 신청 확인 메일 문구 — Cloudflare판 functions/form/_mails.js와 같은 내용. [제목, 본문] */
if (!defined('PNS_API')) { http_response_code(404); exit; }

function mail_text($kind, $r) {
  $g = function ($k) use ($r) { return isset($r[$k]) ? $r[$k] : ''; };
  switch ($kind) {
    case 'apply': return ['입사 지원서가 접수되었습니다', $g('name') . "님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n" .
      '[' . $g('field') . "] 분야 입사 지원서와 이력서가 정상적으로 접수되었습니다. 관심 가져 주셔서 감사합니다.\n\n" .
      "■ 앞으로의 진행\n- 보내 주신 지원서는 사람과세상 인재풀에 등록해 둡니다.\n" .
      "- 해당 분야에 채용이 필요할 때 적어 주신 연락처로 먼저 연락드려 면접 일정을 잡겠습니다.\n" .
      "- 연락처나 경력이 바뀌면 지원서를 다시 보내 주셔도 됩니다.\n\n" .
      "■ 개인정보 안내\n제출하신 지원서와 이력서는 인재풀 관리와 채용에만 쓰고, 등록일부터 1년 뒤 파기합니다. 그 전에 삭제를 원하시면 언제든 알려 주세요.\n\n문의: 경영지원팀 031-894-5120"];
    case 'pool': return ['전문가 풀 등록 신청이 접수되었습니다', $g('name') . "님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n" .
      "사람과세상 전문가 풀 등록 신청이 정상적으로 접수되었습니다. 사회연대경제 현장과 함께해 주셔서 감사합니다.\n\n" .
      "■ 신청하신 전문분야\n" . implode("\n", array_map(function ($x) { return '- ' . $x['top'] . ': ' . implode(', ', $x['subs']); }, (array)$g('fields'))) . "\n\n" .
      "■ 앞으로의 진행\n- 담당자가 경력과 전문분야를 확인한 뒤 전문가 풀에 등록합니다.\n" .
      "- 멘토링·컨설팅·강의 등 맞는 사업이 생기면 적어 주신 연락처로 먼저 연락드립니다.\n" .
      "- 등록 정보를 바꾸거나 등록을 그만두고 싶으시면 언제든 알려 주세요.\n\n문의: 대표전화 031-894-5120"];
    case 'donate': return ['후원 신청이 접수되었습니다', $g('name') . "님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n" .
      "사회연대경제가 자라는 길에 함께해 주셔서 진심으로 감사합니다. 후원 신청이 정상적으로 접수되었습니다.\n\n" .
      "■ 접수 내용\n- 기부금 구분: " . $g('kind') . ($g('amount') ? "\n- 기부금액: " . number_format((int)$g('amount')) . '원' : '') . ($g('goods') ? "\n- 기부물품: " . $g('goods') : '') . "\n\n" .
      "■ 앞으로의 진행\n- 신청일부터 2주 안에 기부 목적을 검토해 결과를 알려 드리고, 담당자가 연락드려 납부 방법을 안내합니다.\n" .
      "- 납부가 확인되면 기부금영수증을 이 이메일로 보내 드립니다.\n- 보내 주신 후원금은 지정하신 목적사업에, 조건 없는 기부금은 고유목적사업에 쓰고 모금·사용 내역을 홈페이지에 공개합니다.\n\n후원 문의: 경영지원팀 010-8120-5880"];
    case 'partner':
      if ($g('lang') === 'en') return ['We received your partnership proposal', 'Dear ' . $g('person') . ",\n\nThank you for contacting People & Society Social Cooperative. We have received your partnership proposal.\n\n■ What you sent\n- Organization: " . $g('org') . "\n- Contact: " . $g('person') . ' · ' . $g('phone') . ($g('msg') ? "\n- Message: " . $g('msg') : '') . "\n\n■ Next steps\nOur staff will review your proposal and contact you within one week to hear more about it. If you would like to talk sooner, please call +82-31-894-5120."];
      $edu = $g('topic') === '교육 위탁';
      return [($edu ? '교육 위탁·제휴' : '사업제휴') . ' 신청이 접수되었습니다', $g('person') . "님, 안녕하세요. 사회적협동조합 사람과세상입니다.\n\n" . $g('org') . '의 ' . ($edu ? '교육 위탁·제휴' : '사업제휴(협업 제안)') . " 신청이 정상적으로 접수되었습니다. 관심 가져 주셔서 감사합니다.\n\n■ 접수 내용\n- 업체·기관명: " . $g('org') . "\n- 담당자: " . $g('person') . ' · ' . $g('phone') . ($g('interest') ? "\n- 관심 분야: " . $g('interest') : '') . ($g('msg') ? "\n- 메모: " . $g('msg') : '') . "\n\n■ 앞으로의 진행\n- 담당자가 내용을 확인하고 1주일 안에 전화로 연락드려 자세한 이야기를 듣겠습니다.\n- 더 빨리 이야기하고 싶으시면 대표전화 031-894-5120으로 언제든 연락 주세요."];
    case 'subscribe': return ['모집 알림 신청이 완료되었습니다', ($g('name') ? $g('name') . '님, ' : '') . "안녕하세요. 사회적협동조합 사람과세상입니다.\n\n" .
      "모집 알림 신청이 완료되었습니다. 앞으로 아래 분야의 모집 공고가 올라오면 이 주소로 알려 드리겠습니다.\n\n" .
      implode("\n", array_map(function ($t) { return '- ' . $t; }, (array)$g('topics'))) . "\n\n알림을 그만 받고 싶으시면 홈페이지 [모집 알림 받기] 페이지에서 해지하시거나 알려 주세요.\nhttps://www.pns.or.kr/notify/"];
  }
  return ['', ''];
}
