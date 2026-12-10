import { DataTable } from '../../components/DataTable'
import { StatusBadge } from '../../components/StatusBadge'
import type { ChatReportRow } from '../../models/rows'

interface ChatReportTableProps {
  rows: ChatReportRow[]
  emptyMessage: string
  emptyHint?: string
  onRowClick: (row: ChatReportRow) => void
}

export function ChatReportTable({
  rows,
  emptyMessage,
  emptyHint,
  onRowClick,
}: ChatReportTableProps) {
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.reportId}
      emptyMessage={emptyMessage}
      emptyHint={emptyHint}
      onRowClick={onRowClick}
      columns={[
        {
          key: 'reportedAt',
          header: '신고 시각',
          width: '140px',
          render: (row) => <span className="or-cell-muted">{row.reportedAt}</span>,
        },
        {
          key: 'reporter',
          header: '신고한 사람',
          width: '120px',
          render: (row) => row.reporterName,
        },
        {
          key: 'reported',
          header: '신고당한 사람',
          width: '120px',
          render: (row) => row.reportedUserName,
        },
        {
          key: 'reason',
          header: '신고 사유',
          render: (row) => row.reasonQuestionText,
        },
        {
          key: 'status',
          header: '상태',
          width: '90px',
          render: (row) => <StatusBadge label={row.statusLabel} shape="pill" />,
        },
      ]}
    />
  )
}
