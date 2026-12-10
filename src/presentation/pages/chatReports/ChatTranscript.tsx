import { Button } from '../../components/Button'
import { toQueryErrorMessage } from '../../components/queryFeedback'
import type { ChatReportParticipants } from '../../models/chatMessageView'
import { toChatSenderLabel } from '../../models/chatMessageView'
import { useAdminChatMessagesQuery } from '../../queries/chatQueries'

interface ChatTranscriptProps {
  roomId: string
  participants: ChatReportParticipants
}

/** 신고된 채팅방의 대화 내역. 관리자는 읽기만 한다. */
export function ChatTranscript({ roomId, participants }: ChatTranscriptProps) {
  const query = useAdminChatMessagesQuery(roomId)

  if (query.isPending) {
    return (
      <div className="or-section-state" role="status">
        <p className="or-section-state-message">대화 내역을 불러오는 중입니다.</p>
      </div>
    )
  }

  if (query.isError && query.data === undefined) {
    return (
      <div className="or-section-state" role="alert">
        <p className="or-section-state-message">{toQueryErrorMessage(query.error)}</p>
        <Button size="sm" onClick={() => void query.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  // `pages[0]`이 가장 최근 구간이다. 오래된 구간부터 이어 붙인다.
  const messages = [...(query.data?.pages ?? [])]
    .reverse()
    .flatMap((page) => page.messages)

  return (
    <div className="or-chat-transcript">
      {query.hasNextPage ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? '불러오는 중…' : '이전 대화 더 보기'}
        </Button>
      ) : null}
      {query.isFetchNextPageError ? (
        <p className="or-error-text" role="alert">
          {toQueryErrorMessage(query.error)}
        </p>
      ) : null}
      {messages.length === 0 ? (
        <p className="or-help-text">대화 내역이 없습니다.</p>
      ) : (
        <ol className="or-chat-list">
          {messages.map((message) =>
            message.kind === 'system' ? (
              <li key={message.seq} className="or-chat-message or-chat-system">
                <span className="or-chat-meta">시스템 · {message.sentAt}</span>
                <span>행님: {message.content}</span>
                {message.runnerContent === null ? null : (
                  <span>꼬붕: {message.runnerContent}</span>
                )}
              </li>
            ) : (
              <li key={message.seq} className="or-chat-message">
                <span className="or-chat-meta">
                  {toChatSenderLabel(message, participants)} · {message.sentAt}
                </span>
                <span>{message.content}</span>
              </li>
            ),
          )}
        </ol>
      )}
    </div>
  )
}
