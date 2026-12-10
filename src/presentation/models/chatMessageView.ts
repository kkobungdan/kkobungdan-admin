import type { AdminChatMessageResponse } from '../../data/api/contracts/chatMessage'
import { toActorRoleLabel } from '../../domain/actor/roleLabel'
import { formatDateTime } from '../components/formatters'

/**
 * 관리자 채팅 조회 한 줄의 화면 모델. 목 데이터와 서버 응답이 같은 대화 영역을
 * 채우므로 컴포넌트는 이 모델만 본다. 시스템 채팅 문구는 서버가 보는 사람별로
 * 이미 만들어 보내므로(`content` = 행님, `runnerContent` = 꼬붕) 그대로 싣는다.
 */
export interface ChatMessageView {
  seq: number
  kind: 'user' | 'system'
  senderId: string | null
  /** 일반 채팅을 보낸 사람의 채팅방 역할 라벨(행님/꼬붕). 시스템 채팅이면 null. */
  senderRoleLabel: string | null
  content: string
  /** 시스템 채팅의 꼬붕용 문구. 없으면 null. */
  runnerContent: string | null
  sentAt: string
}

/** 한 번의 조회 결과. `messages`는 seq 오름차순이다. */
export interface ChatMessagePage {
  messages: ChatMessageView[]
  hasPrevious: boolean
}

/** 신고 상세가 대화의 보낸 사람을 신고 당사자와 맞춰 보기 위한 ID 쌍. */
export interface ChatReportParticipants {
  reporterId: string
  reportedUserId: string
}

export function toChatMessageViewFromApi(dto: AdminChatMessageResponse): ChatMessageView {
  return {
    seq: dto.seq,
    kind: dto.type === 'SYSTEM' ? 'system' : 'user',
    senderId: dto.senderId ?? null,
    senderRoleLabel:
      dto.senderRole === undefined || dto.senderRole === null
        ? null
        : toActorRoleLabel(dto.senderRole),
    content: dto.content,
    runnerContent: dto.runnerContent ?? null,
    sentAt: formatDateTime(dto.createdAt),
  }
}

const UNKNOWN_SENDER_LABEL = '보낸 사람 정보 없음'

/** 예: '신고자 · 행님', '신고 대상 · 꼬붕'. 당사자가 아니면 역할만 그린다. */
export function toChatSenderLabel(
  message: ChatMessageView,
  participants: ChatReportParticipants,
): string {
  const party =
    message.senderId === null
      ? null
      : message.senderId === participants.reporterId
        ? '신고자'
        : message.senderId === participants.reportedUserId
          ? '신고 대상'
          : null
  const parts = [party, message.senderRoleLabel].filter(
    (part): part is string => part !== null,
  )
  return parts.length === 0 ? UNKNOWN_SENDER_LABEL : parts.join(' · ')
}
