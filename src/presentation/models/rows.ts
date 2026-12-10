import type { ChatReportStatus } from '../../domain/status/chatReportStatus'

/**
 * 목록 표가 그리는 화면 모델(view-model)이다. 목 데이터와 서버 응답 두 원천이
 * 같은 표를 채워야 하므로, 표 컴포넌트는 어느 쪽 원천도 직접 알지 않고 이 모델만 본다.
 * 상태 라벨은 Domain의 `statusLabel.ts`가 이미 결정한 문자열을 담는다.
 */

/**
 * 서버가 잘라 준 한 페이지. 표는 언제나 전체가 아니라 이 한 페이지를 그리므로
 * 전체 건수(`totalElements`)를 함께 들고 다녀 화면이 "이게 전부"라고 오해하게
 * 만들지 않는다.
 */
export interface RowPage<T> {
  rows: T[]
  totalElements: number
  totalPages: number
  /** 0-base. 서버·목 모드가 같은 규약을 쓴다. */
  pageNumber: number
  pageSize: number
}

export interface RequestRow {
  proposalId: string
  hyungnimName: string
  amount: number
  statusLabel: string
  offerCount: number
  createdAt: string
}

export interface DisputeRow {
  disputeId: string
  proposalId: string
  offerId: string
  requesterName: string
  /** 서버 계약상 자유 string이라 union으로 좁히지 않는다. */
  requesterRole: string
  statusLabel: string
  requestedAt: string
}

export interface RefundRow {
  refundId: string
  proposalId: string
  hyungnimName: string
  amount: number
  /** 대상 요청의 상태 라벨. 알 수 없으면 null이며 표는 '해당 없음'을 그린다. */
  requestStatusLabel: string | null
  /** 처리 여부 라벨. `VOIDED`면 null이며 표는 '해당 사항 없음'을 그린다. */
  statusLabel: string | null
  requestedAt: string
  processedAt: string | null
}

export interface OfferRow {
  offerId: string
  proposalId: string
  kkobungName: string
  amount: number
  statusLabel: string
  selected: boolean
  appliedAt: string
}

export interface MissionRow {
  /** 표 행 식별자는 리소스 ID와 분리한다. */
  key: string
  missionId: string | null
  proposalId: string
  offerId: string
  hyungnimName: string
  kkobungName: string
  /** 미션 진행 상태 라벨. 목 원천에서 알 수 없을 때만 null이다. */
  statusLabel: string | null
  /** 수행비 처리 여부 라벨. 처리 대상이 아니면 null이다. */
  payoutStatusLabel: string | null
  openChatUrl: string | null
  createdAt: string | null
}

export interface UserRow {
  id: string
  name: string
  createdAt: string
  missionCount: number
}

export interface ChatReportRow {
  reportId: string
  roomId: string
  proposalId: string
  reporterId: string
  /** 서버 표시값 그대로('탈퇴한 사용자' 포함). */
  reporterName: string
  reportedUserId: string
  reportedUserName: string
  reasonQuestionText: string
  detailReason: string | null
  /** 처리 가능 여부 판단(`isChatReportReviewable`)에 쓰는 서버 상태값. */
  status: ChatReportStatus
  statusLabel: string
  reportedAt: string
  reviewedAt: string | null
}

export interface ReportRow {
  reportId: string
  proposalId: string
  reporterId: string
  /** 서버가 보장하는 관리자 표시용 이름. */
  reporterName: string
  reasonQuestionText: string
  detailReason: string | null
  statusLabel: string
  reportedAt: string
}
