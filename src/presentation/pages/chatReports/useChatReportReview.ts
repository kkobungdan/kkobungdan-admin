import { useState } from 'react'
import { isChatReportReviewable } from '../../../domain/status/chatReportStatus'
import { toQueryErrorMessage } from '../../components/queryFeedback'
import type { ChatReportRow } from '../../models/rows'
import { isMockDetailMode } from '../../queries/detailQueries'
import type { ReportDecision } from '../../queries/detailMutations'
import { useReviewChatReport } from '../../queries/detailMutations'
import { ALREADY_REVIEWED_MESSAGE, isChatReportAlreadyReviewed } from './chatReportFeedback'

/** 409 뒤 새 상태를 아직 받지 못했을 때 낡은 '미처리' 대신 그리는 중립 라벨. */
const STALE_STATUS_LABEL = '처리됨'

/**
 * 화면에 그릴 신고. 재조회된 행이 처리 완료 상태면 그것이 최신이다. 재조회가
 * 실패해 캐시에 '미처리' 행이 남아 있어도, 이번 세션에 처리한 결과가 있으면
 * 그 결과를 쓴다(처리 버튼이 되살아나지 않게). 목록에서 빠진 신고는 마지막 값을 쓴다.
 */
function resolveLatestRow(
  target: ChatReportRow,
  rows: readonly ChatReportRow[],
  reviewed: ReadonlyMap<string, ChatReportRow>,
): ChatReportRow {
  const fresh = rows.find((row) => row.reportId === target.reportId)
  const known = reviewed.get(target.reportId)
  if (fresh !== undefined && (known === undefined || !isChatReportReviewable(fresh.status))) {
    return fresh
  }
  return known ?? target
}

export interface ChatReportReview {
  /** 이번 세션의 처리 결과와 409를 반영한 행. 표·상세·처리 모달이 이 값을 그린다. */
  view: (row: ChatReportRow) => ChatReportRow
  /** 처리 버튼을 보여도 되는지. 이번 세션에 처리했거나 409를 받은 신고는 false다. */
  canProcess: (row: ChatReportRow) => boolean
  detail: ChatReportRow | null
  openDetail: (row: ChatReportRow) => void
  closeDetail: () => void
  processTarget: ChatReportRow | null
  openProcess: (row: ChatReportRow) => void
  closeProcess: () => void
  submit: (decision: ReportDecision) => void
  pending: boolean
  /** 처리 실패 문구. 409 `CHAT_REPORT_NOT_REVIEWABLE`은 이미 처리됐다는 안내로 바꾼다. */
  error: string | null
  /** 목 모드에서는 서버 전이를 흉내 낼 수 없어 처리 자체를 막는다. */
  disabled: boolean
}

/**
 * 요청 상세 "신고 정보" 탭의 채팅 신고 상세·처리 상태와 이번 세션의 처리 표시
 * (서버 응답, 409로 확인한 이미 처리된 신고 ID).
 */
export function useChatReportReview(rows: readonly ChatReportRow[]): ChatReportReview {
  const mockMode = isMockDetailMode()
  const review = useReviewChatReport()
  const [reviewed, setReviewed] = useState<ReadonlyMap<string, ChatReportRow>>(new Map())
  const [alreadyReviewedIds, setAlreadyReviewedIds] = useState<ReadonlySet<string>>(new Set())
  const [detailRow, setDetailRow] = useState<ChatReportRow | null>(null)
  const [processRow, setProcessRow] = useState<ChatReportRow | null>(null)

  const view = (row: ChatReportRow): ChatReportRow => {
    const latest = resolveLatestRow(row, rows, reviewed)
    // 이미 처리됐다는 걸 알지만 화면 데이터가 아직 '미처리'면 낡은 상태를 그리지 않는다.
    return alreadyReviewedIds.has(latest.reportId) && isChatReportReviewable(latest.status)
      ? { ...latest, statusLabel: STALE_STATUS_LABEL }
      : latest
  }

  const canProcess = (row: ChatReportRow): boolean =>
    !alreadyReviewedIds.has(row.reportId) &&
    isChatReportReviewable(resolveLatestRow(row, rows, reviewed).status)

  const submit = (decision: ReportDecision) => {
    if (processRow === null) {
      return
    }
    const reportId = processRow.reportId
    review.mutateAsync({ reportId, decision }).then(
      (updated) => {
        setReviewed((prev) => new Map(prev).set(updated.reportId, updated))
        review.reset()
        setProcessRow(null)
      },
      (error: unknown) => {
        // 409는 목록 무효화로 서버 상태를 다시 받는다. 모달은 열어 두고 처리 버튼을 막는다.
        if (isChatReportAlreadyReviewed(error)) {
          setAlreadyReviewedIds((prev) => new Set(prev).add(reportId))
        }
        // 실패 문구는 `error`로 모달에 그려진다.
      },
    )
  }

  return {
    view,
    canProcess,
    detail: detailRow === null ? null : view(detailRow),
    openDetail: setDetailRow,
    closeDetail: () => setDetailRow(null),
    processTarget: processRow === null ? null : view(processRow),
    openProcess: (row) => {
      review.reset()
      setProcessRow(row)
    },
    closeProcess: () => {
      if (review.isPending) {
        return
      }
      review.reset()
      setProcessRow(null)
    },
    submit,
    pending: review.isPending,
    error:
      review.error === null
        ? null
        : isChatReportAlreadyReviewed(review.error)
          ? ALREADY_REVIEWED_MESSAGE
          : toQueryErrorMessage(review.error),
    disabled: mockMode,
  }
}
