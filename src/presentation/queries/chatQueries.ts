import { useInfiniteQuery } from '@tanstack/react-query'
import type { InfiniteData } from '@tanstack/react-query'
import { listAdminChatMessages } from '../../data/api/adminApi'
import type { ChatMessagePage } from '../models/chatMessageView'
import { toChatMessageViewFromApi } from '../models/chatMessageView'
import { isMockEnabled } from '../mock/mockMode'
import { adminListKey } from './adminQueryKeys'
import { isMockDetailMode, toNumericId } from './detailQueries'

async function loadMock() {
  return (await import('../mock/mockAdminLists')).mockLists
}

/**
 * `GET /v1/admin/chat-room/{room_id}/messages`. 첫 페이지는 최신 30건이고,
 * 다음 페이지는 지금까지 받은 가장 오래된 seq를 `beforeSeq`로 넘겨 그보다 앞선
 * 30건을 받는다. `pages[0]`이 가장 최근 구간이므로 화면은 뒤집어 이어 붙인다.
 * 관리자는 읽기만 하므로 `afterSeq` 폴링은 하지 않는다.
 */
export function useAdminChatMessagesQuery(roomId: string) {
  const numericRoomId = toNumericId(roomId)
  return useInfiniteQuery<
    ChatMessagePage,
    Error,
    InfiniteData<ChatMessagePage, number | undefined>,
    ReturnType<typeof adminListKey>,
    number | undefined
  >({
    queryKey: adminListKey('chatMessage', { roomId }),
    enabled: isMockDetailMode() || numericRoomId !== null,
    initialPageParam: undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasPrevious ? lastPage.messages[0]?.seq : undefined,
    queryFn: async ({ pageParam }): Promise<ChatMessagePage> => {
      if (import.meta.env.DEV && isMockEnabled()) {
        return (await loadMock()).chatMessages(roomId, pageParam)
      }
      if (numericRoomId === null) {
        return { messages: [], hasPrevious: false }
      }
      const result = await listAdminChatMessages(numericRoomId, { beforeSeq: pageParam })
      return {
        messages: result.content.map(toChatMessageViewFromApi),
        hasPrevious: result.hasPrevious,
      }
    },
  })
}
