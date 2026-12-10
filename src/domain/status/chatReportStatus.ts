// Moderation state of a submitted chat report.
// Verbatim from `components.schemas.ChatReportStatus` in docs/api-spec/openapi.json.
export const CHAT_REPORT_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED'] as const

export type ChatReportStatus = (typeof CHAT_REPORT_STATUSES)[number]

/** 서버는 `PENDING`인 신고만 처리 완료·반려를 받는다(그 밖은 409 `CHAT_REPORT_NOT_REVIEWABLE`). */
export function isChatReportReviewable(status: ChatReportStatus): boolean {
  return status === 'PENDING'
}
