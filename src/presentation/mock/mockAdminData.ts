import type { AdminSummaryResponse } from '../../data/api/contracts/summary'
import { DEMO_CHAT_REPORTS } from '../demo/demoChatReports'
import { DEMO_DISPUTES } from '../demo/demoDisputes'
import { DEMO_MISSIONS } from '../demo/demoMissions'
import { DEMO_PROPOSAL_REPORTS } from '../demo/demoProposalReports'
import { DEMO_REFUNDS } from '../demo/demoRefunds'
import { DEMO_REQUEST_SUMMARIES } from '../demo/demoSelectors'
import type {
  ChatReportRow,
  DisputeRow,
  MissionRow,
  RefundRow,
  ReportRow,
  RequestRow,
  RowPage,
} from '../models/rows'
import {
  toChatReportRow,
  toDisputeRow,
  toMissionRow,
  toRefundRow,
  toReportRow,
  toRequestRow,
} from './demoAdapters'

/** 대시보드 목록 크기. `dashboardQueries`의 `PAGE_SIZE`와 같은 값이다. */
const PAGE_SIZE = 20

/**
 * 대시보드 목 모드의 데이터 원천. **동적 import로만** 접근한다. 정적 import를
 * 쓰면 프로덕션 번들에서 tree-shaking되지 않는다.
 */

function unpaidRequestRows(): RequestRow[] {
  return DEMO_REQUEST_SUMMARIES.filter(
    (summary) => summary.request.status === '미입금',
  ).map(toRequestRow)
}

function pendingDisputeRows(): DisputeRow[] {
  return DEMO_DISPUTES.filter((dispute) => dispute.status === '미처리').map(toDisputeRow)
}

/** 대시보드는 서버와 같은 `status: ['PENDING']` 범위를 본다('확인 필요'는 제외). */
function pendingRefundPage(): RowPage<RefundRow> {
  const rows = DEMO_REFUNDS.filter((refund) => refund.status === '미처리').map(
    toRefundRow,
  )
  return {
    rows,
    totalElements: rows.length,
    totalPages: rows.length === 0 ? 0 : 1,
    pageNumber: 0,
    pageSize: PAGE_SIZE,
  }
}

/** 대시보드 환불 검토 카드·표. 입금 대조가 필요한 `확인 필요` 건만 본다. */
function reviewRefundPage(): RowPage<RefundRow> {
  const rows = DEMO_REFUNDS.filter((refund) => refund.status === '확인 필요').map(
    toRefundRow,
  )
  return {
    rows,
    totalElements: rows.length,
    totalPages: rows.length === 0 ? 0 : 1,
    pageNumber: 0,
    pageSize: PAGE_SIZE,
  }
}

function pendingSettlementRows(): MissionRow[] {
  return DEMO_MISSIONS.filter(
    (mission) => mission.status === '완료' && mission.settlementStatus === '미처리',
  ).map(toMissionRow)
}

function firstPage<T>(rows: T[]): RowPage<T> {
  return {
    rows,
    totalElements: rows.length,
    totalPages: rows.length === 0 ? 0 : 1,
    pageNumber: 0,
    pageSize: PAGE_SIZE,
  }
}

function pendingReportPage(): RowPage<ReportRow> {
  return firstPage(
    DEMO_PROPOSAL_REPORTS.filter((report) => report.reportStatus === '미처리').map(
      toReportRow,
    ),
  )
}

/** 서버처럼 오래된 순으로 `PENDING`(미처리) 채팅 신고만 본다. */
function pendingChatReportPage(): RowPage<ChatReportRow> {
  return firstPage(
    DEMO_CHAT_REPORTS.filter((report) => report.reportStatus === '미처리')
      .sort((a, b) => a.reportedAt.localeCompare(b.reportedAt))
      .map(toChatReportRow),
  )
}

export const mockDashboard = {
  summary(): AdminSummaryResponse {
    return {
      unpaidCount: unpaidRequestRows().length,
      disputeCount: pendingDisputeRows().length,
      refundCount: pendingRefundPage().totalElements,
      depositReviewCount: reviewRefundPage().totalElements,
      settlementCount: pendingSettlementRows().length,
      reportCount: pendingReportPage().totalElements,
    }
  },
  unpaidRequests: unpaidRequestRows,
  pendingDisputes: pendingDisputeRows,
  pendingRefunds: pendingRefundPage,
  reviewRefunds: reviewRefundPage,
  pendingSettlements: pendingSettlementRows,
  pendingReports: pendingReportPage,
  pendingChatReports: pendingChatReportPage,
}
