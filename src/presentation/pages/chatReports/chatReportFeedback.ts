import { ApiError } from '../../../data/api/apiError'

export const ALREADY_REVIEWED_MESSAGE = '이미 처리된 신고입니다.'

/** 409 `CHAT_REPORT_NOT_REVIEWABLE`. 서버 문구가 아니라 오류 코드로 판단한다. */
export function isChatReportAlreadyReviewed(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'CHAT_REPORT_NOT_REVIEWABLE'
}
