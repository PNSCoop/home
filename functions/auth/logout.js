/* 관리자 로그아웃: POST /auth/logout */
import { sessionCookie, authJson } from '../_lib.js';
export const onRequestPost = () => authJson({ ok: true }, 200, sessionCookie('', 0));
