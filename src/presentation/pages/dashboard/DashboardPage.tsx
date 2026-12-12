import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { QuerySection } from '../../components/QuerySection'
import type { SummaryCardKey } from '../../models/summaryCards'
import { createSummaryCards, parseSummaryCardKey } from '../../models/summaryCards'
import { useQueryState } from '../../hooks/useQueryState'
import {
  useAdminSummaryQuery,
  usePendingChatReportsQuery,
  usePendingDisputesQuery,
  usePendingRefundsQuery,
  usePendingReportsQuery,
  usePendingSettlementsQuery,
  useRefundReviewQuery,
  useUnpaidRequestsQuery,
} from '../../queries/dashboardQueries'
import { toQueryErrorMessage } from '../../components/queryFeedback'
import { requestDetailPath } from '../../routes/paths'
import { ChatReportTable } from '../chatReports/ChatReportTable'
import { DisputeTable } from '../disputes/DisputeTable'
import { MissionTable } from '../missions/MissionTable'
import { RefundTable } from '../refunds/RefundTable'
import { ReportTable } from '../reports/ReportTable'
import { RequestTable } from '../requests/RequestTable'

const QUERY_DEFAULTS = { card: '' }

/** 아직 수치를 모르는 상태. 0은 "처리할 게 없다"는 다른 뜻이라 쓰지 않는다. */
const UNKNOWN_COUNTS: Record<SummaryCardKey, number | null> = {
  unpaid: null,
  dispute: null,
  refundReview: null,
  refund: null,
  settlement: null,
  report: null,
}

/**
 * 대시보드는 처리가 필요한 항목만 모아 보여준다. 섹션마다 쿼리를 독립적으로
 * 그리므로 한 섹션이 실패해도 나머지는 그대로 보인다. 카드 수치는 summary
 * 응답의 카운트를 쓰되, **환불 카드**는 예외로 `status: ['PENDING']` 목록 질의의
 * `totalElements`를 쓴다. `refundCount`가 `REVIEW`(아직 환불 의무가 아닌 건)를
 * 포함하는지 계약상 확정할 수 없어 과다 계상될 수 있기 때문이다. **신고 처리
 * 카드**도 예외로 Proposal 신고·채팅 신고 `PENDING` 목록 질의의 `totalElements`
 * 합을 쓴다. `reportCount`가 채팅 신고를 포함하는지 계약상 확정할 수 없다.
 */
export function DashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { get, set } = useQueryState(QUERY_DEFAULTS)
  const selectedCard = parseSummaryCardKey(get('card'))

  const summaryQuery = useAdminSummaryQuery()
  const requestsQuery = useUnpaidRequestsQuery()
  const disputesQuery = usePendingDisputesQuery()
  const refundsQuery = usePendingRefundsQuery()
  const refundReviewQuery = useRefundReviewQuery()
  const settlementsQuery = usePendingSettlementsQuery()
  const reportsQuery = usePendingReportsQuery()
  const chatReportsQuery = usePendingChatReportsQuery()

  const summary = summaryQuery.data
  const pendingRefundCount = refundsQuery.data?.totalElements ?? null
  const refundReviewCount = refundReviewQuery.data?.totalElements ?? null
  const proposalReportTotal = reportsQuery.data?.totalElements
  const chatReportTotal = chatReportsQuery.data?.totalElements
  /** 한쪽이라도 모르면 합계도 모른다. 일부만 더한 값은 과소 계상이 된다. */
  const reportCount =
    proposalReportTotal !== undefined && chatReportTotal !== undefined
      ? proposalReportTotal + chatReportTotal
      : null
  const summaryCards = useMemo(
    () =>
      createSummaryCards(
        summary === undefined
          ? {
              ...UNKNOWN_COUNTS,
              refund: pendingRefundCount,
              refundReview: refundReviewCount,
              report: reportCount,
            }
          : {
              unpaid: summary.unpaidCount,
              dispute: summary.disputeCount,
              refund: pendingRefundCount,
              refundReview: refundReviewCount,
              settlement: summary.settlementCount,
              report: reportCount,
            },
      ),
    [summary, pendingRefundCount, refundReviewCount, reportCount],
  )

  const shows = (card: SummaryCardKey) =>
    selectedCard === null || selectedCard === card

  const originState = { from: location.pathname + location.search }
  const filterHint =
    selectedCard === null ? undefined : '카드를 다시 눌러 전체 목록을 볼 수 있습니다.'

  return (
    <>
      <PageHeader
        title="대시보드"
        description="관리자가 확인하고 처리해야 할 항목을 한눈에 확인할 수 있습니다."
      />

      {summaryQuery.isPending ? (
        <p className="or-section-state-message" role="status">
          요약 정보를 불러오는 중입니다.
        </p>
      ) : summaryQuery.isError ? (
        <p className="or-section-state-message" role="alert">
          {toQueryErrorMessage(summaryQuery.error)}
        </p>
      ) : (
        <div className="or-summary-grid">
          {summaryCards.map((card) => (
            <button
              type="button"
              className="or-card or-summary-card"
              key={card.key}
              aria-pressed={selectedCard === card.key}
              onClick={() => set('card', selectedCard === card.key ? '' : card.key)}
            >
              <span className="or-summary-label">{card.label}</span>
              <span className="or-summary-value">
                {card.value === null ? (
                  '—'
                ) : (
                  <>
                    {card.value}
                    <span className="or-summary-unit">건</span>
                  </>
                )}
              </span>
              <span className="or-summary-hint">{card.hint}</span>
            </button>
          ))}
        </div>
      )}

      {shows('unpaid') ? (
        <QuerySection
          title="미입금 요청"
          count={requestsQuery.data?.length ?? null}
          isPending={requestsQuery.isPending}
          isError={requestsQuery.isError}
          error={requestsQuery.error}
          onRetry={() => void requestsQuery.refetch()}
        >
          <RequestTable
            rows={requestsQuery.data ?? []}
            emptyMessage="입금 확인이 필요한 요청이 없습니다."
            emptyHint={filterHint}
            onRowClick={(row) =>
              navigate(requestDetailPath(row.proposalId), { state: originState })
            }
          />
        </QuerySection>
      ) : null}

      {shows('dispute') ? (
        <QuerySection
          title="분쟁"
          count={disputesQuery.data?.length ?? null}
          isPending={disputesQuery.isPending}
          isError={disputesQuery.isError}
          error={disputesQuery.error}
          onRetry={() => void disputesQuery.refetch()}
        >
          <DisputeTable
            rows={disputesQuery.data ?? []}
            emptyMessage="처리할 분쟁이 없습니다."
            emptyHint={filterHint}
            onRowClick={(row) =>
              navigate(requestDetailPath(row.proposalId, 'dispute'), {
                state: originState,
              })
            }
          />
        </QuerySection>
      ) : null}

      {shows('refundReview') ? (
        <QuerySection
          title="환불 검토"
          count={refundReviewQuery.data?.totalElements ?? null}
          isPending={refundReviewQuery.isPending}
          isError={refundReviewQuery.isError}
          error={refundReviewQuery.error}
          onRetry={() => void refundReviewQuery.refetch()}
        >
          <RefundTable
            rows={refundReviewQuery.data?.rows ?? []}
            emptyMessage="입금 대조가 필요한 환불이 없습니다."
            emptyHint={filterHint}
            onRowClick={(row) =>
              navigate(requestDetailPath(row.proposalId, 'refund'), {
                state: originState,
              })
            }
          />
        </QuerySection>
      ) : null}

      {shows('refund') ? (
        <QuerySection
          title="환불"
          count={refundsQuery.data?.totalElements ?? null}
          isPending={refundsQuery.isPending}
          isError={refundsQuery.isError}
          error={refundsQuery.error}
          onRetry={() => void refundsQuery.refetch()}
        >
          <RefundTable
            rows={refundsQuery.data?.rows ?? []}
            emptyMessage="처리할 환불이 없습니다."
            emptyHint={filterHint}
            onRowClick={(row) =>
              navigate(requestDetailPath(row.proposalId, 'refund'), {
                state: originState,
              })
            }
          />
        </QuerySection>
      ) : null}

      {shows('settlement') ? (
        <QuerySection
          title="미션 완료"
          count={settlementsQuery.data?.length ?? null}
          isPending={settlementsQuery.isPending}
          isError={settlementsQuery.isError}
          error={settlementsQuery.error}
          onRetry={() => void settlementsQuery.refetch()}
        >
          <MissionTable
            rows={settlementsQuery.data ?? []}
            emptyMessage="수행비 입금이 필요한 미션이 없습니다."
            emptyHint={filterHint}
            onRowClick={(row) =>
              navigate(requestDetailPath(row.proposalId, 'mission'), {
                state: originState,
              })
            }
          />
        </QuerySection>
      ) : null}

      {shows('report') ? (
        <>
          <QuerySection
            title="Proposal 신고"
            count={reportsQuery.data?.totalElements ?? null}
            isPending={reportsQuery.isPending}
            isError={reportsQuery.isError}
            error={reportsQuery.error}
            onRetry={() => void reportsQuery.refetch()}
          >
            <ReportTable
              rows={reportsQuery.data?.rows ?? []}
              emptyMessage="처리할 Proposal 신고가 없습니다."
              emptyHint={filterHint}
              onRowClick={(row) =>
                navigate(requestDetailPath(row.proposalId, 'report'), {
                  state: originState,
                })
              }
            />
          </QuerySection>
          <QuerySection
            title="채팅 신고"
            count={chatReportsQuery.data?.totalElements ?? null}
            isPending={chatReportsQuery.isPending}
            isError={chatReportsQuery.isError}
            error={chatReportsQuery.error}
            onRetry={() => void chatReportsQuery.refetch()}
          >
            <ChatReportTable
              rows={chatReportsQuery.data?.rows ?? []}
              emptyMessage="처리할 채팅 신고가 없습니다."
              emptyHint={filterHint}
              onRowClick={(row) =>
                navigate(requestDetailPath(row.proposalId, 'report'), {
                  state: originState,
                })
              }
            />
          </QuerySection>
        </>
      ) : null}
    </>
  )
}
