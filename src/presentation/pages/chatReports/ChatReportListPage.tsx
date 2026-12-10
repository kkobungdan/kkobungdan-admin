import { useCallback } from 'react'
import { FilterSelect } from '../../components/FilterSelect'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { QuerySection } from '../../components/QuerySection'
import { SearchInput } from '../../components/SearchInput'
import { CHAT_REPORT_STATUS_FILTER_OPTIONS } from '../../../domain/status/statusFilter'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { parseListPage, useResetOutOfRangePage } from '../../hooks/useListPage'
import { useQueryState } from '../../hooks/useQueryState'
import { useChatReportListQuery } from '../../queries/listQueries'
import { ChatReportDetailModal } from './ChatReportDetailModal'
import { ChatReportTable } from './ChatReportTable'
import { useChatReportSelection } from './useChatReportSelection'

const QUERY_DEFAULTS = { q: '', status: '전체', page: '1' }

export function ChatReportListPage() {
  const { get, setMany } = useQueryState(QUERY_DEFAULTS)
  const keyword = get('q')
  const status = get('status', CHAT_REPORT_STATUS_FILTER_OPTIONS)
  const debouncedKeyword = useDebouncedValue(keyword, 300)

  const resetToFirstPage = useCallback(() => setMany([['page', '1']]), [setMany])

  const page = parseListPage(get('page'))
  const query = useChatReportListQuery({
    statusLabel: status,
    keyword: debouncedKeyword,
    page,
  })
  useResetOutOfRangePage(page, query.data?.totalPages, resetToFirstPage)

  const selection = useChatReportSelection(query.data?.rows ?? [])

  return (
    <>
      <PageHeader
        title="채팅 신고"
        description="채팅방에서 접수된 신고와 대화 내역을 확인하고 처리 완료 또는 반려할 수 있습니다."
      />

      <QuerySection
        header={
          <div className="or-toolbar">
            <SearchInput
              label="검색"
              value={keyword}
              placeholder="신고 ID, 요청 ID, 신고자 ID 또는 사유로 검색"
              onChange={(value) => setMany([['q', value], ['page', '1']])}
            />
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
          emptyHint="검색어나 처리 상태 필터를 변경해 보세요."
          onRowClick={selection.select}
        />
      </QuerySection>

      {selection.modalProps === null ? null : (
        <ChatReportDetailModal key={selection.modalProps.report.reportId} {...selection.modalProps} />
      )}
    </>
  )
}
