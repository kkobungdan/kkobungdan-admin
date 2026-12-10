import type { ChatReportRow, ReportRow } from './rows'

/** 요청 상세 "신고 정보" 탭의 한 행. 게시글 신고와 채팅 신고는 서버 API가 다르다. */
export type RequestReportRow =
  | { kind: 'proposal'; row: ReportRow }
  | { kind: 'chat'; row: ChatReportRow }

export type RequestReportKind = RequestReportRow['kind']

export const REQUEST_REPORT_KIND_LABEL: Record<RequestReportKind, string> = {
  proposal: '게시글',
  chat: '채팅',
}

/** 두 출처의 신고 ID는 서로 겹칠 수 있어 종류를 붙인다. */
export function requestReportKey(report: RequestReportRow): string {
  return `${report.kind}:${report.row.reportId}`
}

function compareText(a: string, b: string): number {
  if (a === b) {
    return 0
  }
  return a < b ? -1 : 1
}

const KIND_ORDER: Record<RequestReportKind, number> = { proposal: 0, chat: 1 }

/**
 * 두 출처를 접수 오래된 순으로 합친다. `reportedAt`은 API·목 모두 0으로 채운
 * `YYYY-MM-DD HH:mm`(KST)이라 문자열 비교가 시간 순서다. 분 단위까지만 알 수 있어
 * 같은 분이면 게시글 신고를 먼저, 그 안에서는 서버가 준 순서를 그대로 둔다(안정 정렬).
 */
export function mergeRequestReports(
  proposalRows: readonly ReportRow[],
  chatRows: readonly ChatReportRow[],
): RequestReportRow[] {
  const merged: RequestReportRow[] = [
    ...proposalRows.map((row): RequestReportRow => ({ kind: 'proposal', row })),
    ...chatRows.map((row): RequestReportRow => ({ kind: 'chat', row })),
  ]
  return merged.sort(
    (a, b) =>
      compareText(a.row.reportedAt, b.row.reportedAt) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind],
  )
}
