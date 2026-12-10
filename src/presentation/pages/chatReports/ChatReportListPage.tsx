import { useCallback, useState } from 'react'
import { isChatReportReviewable } from '../../../domain/status/chatReportStatus'
import { FilterSelect } from '../../components/FilterSelect'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { QuerySection } from '../../components/QuerySection'
import { CHAT_REPORT_STATUS_FILTER_OPTIONS } from '../../../domain/status/statusFilter'
import { parseListPage, useResetOutOfRangePage } from '../../hooks/useListPage'
import { useQueryState } from '../../hooks/useQueryState'
import type { ChatReportRow } from '../../models/rows'
import { useChatReportListQuery } from '../../queries/listQueries'
import { ChatReportDetailModal } from './ChatReportDetailModal'
import { ChatReportTable } from './ChatReportTable'

const QUERY_DEFAULTS = { status: '대기', page: '1' }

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

export function ChatReportListPage() {
  const { get, setMany } = useQueryState(QUERY_DEFAULTS)
  const status = get('status', CHAT_REPORT_STATUS_FILTER_OPTIONS)
  const [selected, setSelected] = useState<ChatReportRow | null>(null)
  // 이번 세션에 처리한 신고(서버 응답)와 409로 이미 처리된 것을 확인한 신고 ID.
  const [reviewed, setReviewed] = useState<ReadonlyMap<string, ChatReportRow>>(new Map())
  const [alreadyReviewedIds, setAlreadyReviewedIds] = useState<ReadonlySet<string>>(new Set())

  const resetToFirstPage = useCallback(() => setMany([['page', '1']]), [setMany])

  const page = parseListPage(get('page'))
  const query = useChatReportListQuery({ statusLabel: status, page })
  useResetOutOfRangePage(page, query.data?.totalPages, resetToFirstPage)

  const current =
    selected === null ? null : resolveDetailRow(selected, query.data?.rows ?? [], reviewed)

  return (
    <>
      <PageHeader
        title="채팅 신고"
        description="채팅방에서 접수된 신고와 대화 내역을 확인하고 승인 또는 반려할 수 있습니다."
      />

      <QuerySection
        header={
          <div className="or-toolbar">
            <FilterSelect
              label="처리 상태"
              value={status}
              options={CHAT_REPORT_STATUS_FILTER_OPTIONS}
              onChange={(value) => setMany([['status', value], ['page', '1']])}
            />
          </div>
        }
        footer={
          query.data === undefined ? null : (
            <Pagination
              page={page}
              totalPages={query.data.totalPages}
              totalElements={query.data.totalElements}
              pageSize={query.data.pageSize}
              onChange={(next) => setMany([['page', String(next + 1)]])}
            />
          )
        }
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        <ChatReportTable
          rows={query.data?.rows ?? []}
          emptyMessage="조건에 맞는 채팅 신고가 없습니다."
          emptyHint="처리 상태 필터를 변경해 보세요."
          onRowClick={(row) => setSelected(row)}
        />
      </QuerySection>

      {current === null ? null : (
        <ChatReportDetailModal
          key={current.reportId}
          report={current}
          onClose={() => setSelected(null)}
          onReviewed={(updated) =>
            setReviewed((prev) => new Map(prev).set(updated.reportId, updated))
          }
          alreadyReviewed={alreadyReviewedIds.has(current.reportId)}
          onAlreadyReviewed={() =>
            setAlreadyReviewedIds((prev) => new Set(prev).add(current.reportId))
          }
        />
      )}
    </>
  )
}
