import { useState } from 'react'
import { isChatReportReviewable } from '../../../domain/status/chatReportStatus'
import type { ChatReportRow } from '../../models/rows'

/**
 * 상세에 그릴 신고. 재조회된 행이 처리 완료 상태면 그것이 최신이다. 재조회가
 * 실패해 캐시에 '대기' 행이 남아 있어도, 이번 세션에 처리한 결과가 있으면
 * 그 결과를 쓴다(처리 버튼이 되살아나지 않게). 목록에서 빠진 신고는 마지막 값을 쓴다.
 */
function resolveDetailRow(
  selected: ChatReportRow,
  rows: readonly ChatReportRow[],
  reviewed: ReadonlyMap<string, ChatReportRow>,
): ChatReportRow {
  const fresh = rows.find((row) => row.reportId === selected.reportId)
  const known = reviewed.get(selected.reportId)
  if (fresh !== undefined && (known === undefined || !isChatReportReviewable(fresh.status))) {
    return fresh
  }
  return known ?? selected
}

export interface ChatReportModalProps {
  report: ChatReportRow
  onClose: () => void
  onReviewed: (report: ChatReportRow) => void
  alreadyReviewed: boolean
  onAlreadyReviewed: () => void
}

export interface ChatReportSelection {
  current: ChatReportRow | null
  select: (row: ChatReportRow) => void
  close: () => void
  /** `current`가 있을 때만 값이 있다. `ChatReportDetailModal`에 그대로 펼친다. */
  modalProps: ChatReportModalProps | null
}

/**
 * 채팅 신고 상세 모달의 선택 상태와 이번 세션의 처리 표시(서버 응답, 409로 확인한
 * 이미 처리된 신고 ID). 채팅 신고 목록과 요청 상세 "신고 정보" 탭이 같이 쓴다.
 */
export function useChatReportSelection(rows: readonly ChatReportRow[]): ChatReportSelection {
  const [selected, setSelected] = useState<ChatReportRow | null>(null)
  const [reviewed, setReviewed] = useState<ReadonlyMap<string, ChatReportRow>>(new Map())
  const [alreadyReviewedIds, setAlreadyReviewedIds] = useState<ReadonlySet<string>>(new Set())

  const current = selected === null ? null : resolveDetailRow(selected, rows, reviewed)
  const close = () => setSelected(null)

  return {
    current,
    select: setSelected,
    close,
    modalProps:
      current === null
        ? null
        : {
            report: current,
            onClose: close,
            onReviewed: (updated) =>
              setReviewed((prev) => new Map(prev).set(updated.reportId, updated)),
            alreadyReviewed: alreadyReviewedIds.has(current.reportId),
            onAlreadyReviewed: () =>
              setAlreadyReviewedIds((prev) => new Set(prev).add(current.reportId)),
          },
  }
}
