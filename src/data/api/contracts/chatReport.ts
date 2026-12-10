import type { ApiResponse, PageResponse } from '../apiEnvelope'
import type { ChatReportStatus } from '../../../domain/status/chatReportStatus'

// Verbatim field list from `components.schemas.AdminChatReportResponse`.
// `detailReason`/`reviewedAt` are absent from the schema's `required` list.
// 이름 필드는 탈퇴한 사용자면 서버가 '탈퇴한 사용자'로 채워 보낸다.
export interface AdminChatReportResponse {
  id: number
  roomId: number
  proposalId: number
  reporterId: string
  reporterName: string
  /** 신고당한 사용자(채팅방 상대). */
  reportedUserId: string
  reportedUserName: string
  reasonQuestionId: number
  reasonQuestionText: string
  detailReason?: string | null
  status: ChatReportStatus
  createdAt: string
  reviewedAt?: string | null
}

export type ApiResponse_AdminChatReportResponse_ = ApiResponse<AdminChatReportResponse>

export type ApiResponse_PageResponse_AdminChatReportResponse__ = ApiResponse<PageResponse<AdminChatReportResponse>>
