import type { ApiResponse } from '../apiEnvelope'

// Verbatim from `components.schemas.ChatMessageType`.
export type ChatMessageType = 'USER' | 'SYSTEM'

// Verbatim from `components.schemas.ChatRole`. 같은 사용자도 채팅방마다 역할이 다를 수 있다.
export type ChatRole = 'ORDERER' | 'RUNNER'

// Verbatim from `components.schemas.SystemChatEvent`. 문구는 서버가 `content`/
// `runnerContent`로 이미 만들어 보내므로 화면은 이 값으로 문구를 짓지 않는다.
export type SystemChatEvent =
  | 'OFFER_CREATED'
  | 'MATCHED'
  | 'NOT_SELECTED'
  | 'OFFER_CANCELLED'
  | 'RUNNER_COMPLETED'
  | 'ORDERER_CONFIRMED'
  | 'ALL_CONFIRMED'
  | 'DISPUTE_RAISED'
  | 'DISPUTE_COMPLETED'
  | 'DISPUTE_FAILED'
  | 'PROPOSAL_CANCELLED'
  | 'ADMIN_CANCELLED_AFTER_MATCH'
  | 'PAYOUT_COMPLETED'
  | 'REFUND_COMPLETED'
  | 'PROPOSAL_REPORTED'

// Verbatim field list from `components.schemas.AdminChatMessageResponse`.
// `senderId`/`senderRole`/`runnerContent`/`systemEvent` are absent from `required`.
export interface AdminChatMessageResponse {
  id: number
  roomId: number
  seq: number
  type: ChatMessageType
  senderId?: string | null
  /** 일반 채팅을 보낸 사람의 역할. */
  senderRole?: ChatRole | null
  /** 일반 채팅 내용. 시스템 채팅이면 행님에게 보이는 문구. */
  content: string
  /** 시스템 채팅의 꼬붕에게 보이는 문구. */
  runnerContent?: string | null
  systemEvent?: SystemChatEvent | null
  createdAt: string
}

// Verbatim field list from `components.schemas.AdminChatMessageListResponse`.
// `content`는 seq 오름차순이다.
export interface AdminChatMessageListResponse {
  content: AdminChatMessageResponse[]
  hasPrevious: boolean
}

export type ApiResponse_AdminChatMessageListResponse_ = ApiResponse<AdminChatMessageListResponse>
