/* 영문 글 보기 공유 미리보기 — 실제 처리는 functions/_og.js */
import { boardOG } from '../../_og.js';
export const onRequest = ctx => boardOG(ctx, true);
