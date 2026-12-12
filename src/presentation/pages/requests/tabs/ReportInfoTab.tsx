import { useState } from 'react'
import { Button } from '../../../components/Button'
import { ConfirmModal } from '../../../components/ConfirmModal'
import { DataTable } from '../../../components/DataTable'
import { InfoCard } from '../../../components/InfoCard'
import { Modal } from '../../../components/Modal'
import { StatusBadge } from '../../../components/StatusBadge'
import type { ActionState } from '../../../models/detailViews'
import {
  REQUEST_REPORT_KIND_LABEL,
  requestReportKey,
} from '../../../models/requestReportRows'
import type { RequestReportKind, RequestReportRow } from '../../../models/requestReportRows'
import type { ChatReportRow, ReportRow } from '../../../models/rows'
import type { ReportDecision } from '../../../queries/detailMutations'
import { ChatReportDetailModal } from '../../chatReports/ChatReportDetailModal'
import { useChatReportReview } from '../../chatReports/useChatReportReview'

/** 한 출처가 서버 최대 크기보다 많아 일부만 받았을 때의 건수. */
export interface ReportSourceTruncation {
  total: number
  shown: number
}

type PerSource<T> = Record<RequestReportKind, T>

interface ReportInfoTabProps {
  /** 게시글·채팅 신고를 오래된 순으로 합친 현재 페이지의 행. */
  rows: RequestReportRow[]
  /** 받은 채팅 신고 전체. 열린 상세가 페이지를 넘어가도 최신 행을 찾는 데 쓴다. */
  chatReportsAll: ChatReportRow[]
  /** 출처별 조회 실패 문구. 한쪽만 실패하면 다른 쪽 행은 그대로 그린다. */
  sourceErrors: PerSource<string | null>
  onRetrySource: (kind: RequestReportKind) => void
  truncated: PerSource<ReportSourceTruncation | null>
  requestStatusLabel: string
  action: ActionState
  /** 성공했을 때만 resolve된다. 모달은 성공했을 때만 닫는다. */
  onReview: (reportId: string, decision: ReportDecision) => Promise<void>
}

const KINDS: readonly RequestReportKind[] = ['proposal', 'chat']

export function ReportInfoTab({
  rows,
  chatReportsAll,
  sourceErrors,
  onRetrySource,
  truncated,
  requestStatusLabel,
  action,
  onReview,
}: ReportInfoTabProps) {
  const [detailReport, setDetailReport] = useState<ReportRow | null>(null)
  const [processTarget, setProcessTarget] = useState<ReportRow | null>(null)
  const chat = useChatReportReview(chatReportsAll)
  // 채팅 행은 이번 세션의 처리 결과와 409를 반영해 그린다(낡은 '미처리'와 처리 버튼이 남지 않게).
  const tableRows = rows.map(
    (report): RequestReportRow =>
      report.kind === 'chat' ? { kind: 'chat', row: chat.view(report.row) } : report,
  )

  const alreadyCancelled = requestStatusLabel === '취소'

  const review = (decision: ReportDecision) => {
    if (processTarget === null) {
      return
    }
    onReview(processTarget.reportId, decision).then(
      () => setProcessTarget(null),
      // 실패는 `action.error`로 이미 모달에 그려진다. 모달은 열린 채로 둔다.
      () => {},
    )
  }

  return (
    <>
      {KINDS.map((kind) => {
        const message = sourceErrors[kind]
        return message === null ? null : (
          <div key={`error-${kind}`} className="or-toolbar">
            <p className="or-error-text" role="alert">
              {REQUEST_REPORT_KIND_LABEL[kind]} 신고를 불러오지 못했습니다: {message}
            </p>
            <Button size="sm" variant="secondary" onClick={() => onRetrySource(kind)}>
              다시 시도
            </Button>
          </div>
        )
      })}

      {KINDS.map((kind) => {
        const info = truncated[kind]
        return info === null ? null : (
          <p key={`truncated-${kind}`} className="or-help-text">
            {REQUEST_REPORT_KIND_LABEL[kind]} 신고 전체 {info.total.toLocaleString('ko-KR')}건 중
            오래된 순 {info.shown.toLocaleString('ko-KR')}건만 표시합니다.
          </p>
        )
      })}

      <DataTable
        rows={tableRows}
        rowKey={requestReportKey}
        emptyMessage="접수된 신고가 없습니다."
        emptyHint="이 요청에 게시글·채팅 신고가 접수되면 이곳에 표시됩니다."
        onRowClick={(report) =>
          report.kind === 'proposal'
            ? setDetailReport(report.row)
            : chat.openDetail(report.row)
        }
        columns={[
          {
            key: 'kind',
            header: '종류',
            width: '80px',
            render: (report) => (
              <StatusBadge label={REQUEST_REPORT_KIND_LABEL[report.kind]} shape="pill" />
            ),
          },
          {
            key: 'reportId',
            header: '신고 ID',
            width: '100px',
            render: (report) => (
              <span className="or-cell-id">{report.row.reportId}</span>
            ),
          },
          {
            key: 'reporter',
            header: '신고자',
            width: '100px',
            render: (report) => report.row.reporterName,
          },
          {
            key: 'reason',
            header: '신고 사유',
            render: (report) => report.row.reasonQuestionText,
          },
          {
            key: 'status',
            header: '처리 상태',
            width: '100px',
            render: (report) => (
              <StatusBadge label={report.row.statusLabel} shape="pill" />
            ),
          },
          {
            key: 'action',
            header: '처리',
            width: '110px',
            render: (report) => {
              if (report.kind === 'chat') {
                const chatReport = report.row
                return chat.canProcess(chatReport) ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={chat.disabled || chat.pending}
                    onClick={(event) => {
                      event.stopPropagation()
                      chat.openProcess(chatReport)
                    }}
                  >
                    신고 처리
                  </Button>
                ) : null
              }
              const proposalReport = report.row
              return proposalReport.statusLabel === '미처리' ? (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={action.disabled || action.pending}
                  onClick={(event) => {
                    event.stopPropagation()
                    action.reset()
                    setProcessTarget(proposalReport)
                  }}
                >
                  신고 처리
                </Button>
              ) : null
            },
          },
          {
            key: 'reportedAt',
            header: '신고일',
            width: '140px',
            render: (report) => (
              <span className="or-cell-muted">{report.row.reportedAt}</span>
            ),
          },
        ]}
      />

      {action.disabledReason === null ? null : (
        <p className="or-help-text">{action.disabledReason}</p>
      )}

      <Modal
        open={detailReport !== null}
        title="신고 상세"
        onClose={() => setDetailReport(null)}
        footer={
          <Button variant="secondary" onClick={() => setDetailReport(null)}>
            닫기
          </Button>
        }
      >
        {detailReport ? (
          <>
            <InfoCard
              items={[
                { label: '신고 ID', value: detailReport.reportId },
                {
                  label: '처리 상태',
                  value: (
                    <StatusBadge label={detailReport.statusLabel} shape="pill" />
                  ),
                },
                { label: '신고자', value: detailReport.reporterName },
                { label: '신고자 ID', value: detailReport.reporterId },
                { label: '신고일', value: detailReport.reportedAt },
              ]}
            />
            <div className="or-field">
              <span className="or-field-label">신고 사유</span>
              <p className="or-help-text">{detailReport.reasonQuestionText}</p>
            </div>
            <div className="or-field">
              <span className="or-field-label">상세 내용</span>
              <p className="or-help-text">
                {detailReport.detailReason ?? '추가 상세 내용 없음'}
              </p>
            </div>
          </>
        ) : null}
      </Modal>

      <ConfirmModal
        open={processTarget !== null}
        title="신고 처리"
        description={
          alreadyCancelled
            ? `신고 #${processTarget?.reportId ?? ''}을 승인해도 신고 기록만 바뀌고 요청·환불은 그대로입니다. 반려하면 요청 상태는 그대로입니다.`
            : `신고 #${processTarget?.reportId ?? ''}을 승인하면 요청이 취소(환불 대기)로 바뀌고 행님 환불이 생성됩니다. 반려하면 요청 상태는 그대로입니다.`
        }
        confirmLabel="처리 완료"
        closeLabel="닫기"
        rejectLabel="반려"
        disabled={action.pending}
        error={action.error}
        onReject={() => review('reject')}
        onClose={
          action.pending
            ? () => {}
            : () => {
                action.reset()
                setProcessTarget(null)
              }
        }
        onConfirm={() => review('accept')}
      >
        <div className="or-panel">
          <div className="or-kv-row">
            <span className="or-kv-label">요청 상태</span>
            {alreadyCancelled ? (
              <StatusBadge label={requestStatusLabel} />
            ) : (
              <span className="or-transition">
                <StatusBadge label={requestStatusLabel} />
                <span className="or-transition-arrow">→</span>
                <StatusBadge label="취소" />
              </span>
            )}
          </div>
        </div>
        <ul className="or-notice-list">
          {/* 승인으로 요청이 내려갈 때만 환불 생성·지원 거절·안내가 따른다. 이미 내려간 요청이면 신고 기록만 바뀐다. */}
          {alreadyCancelled ? (
            <li>이미 내려간 요청이라 지원·환불은 바뀌지 않습니다.</li>
          ) : (
            <>
              <li>대기 중인 지원은 거절되고 채팅방이 닫힙니다.</li>
              <li>행님 환불이 생성되어 환불 목록에서 처리합니다.</li>
              <li>
                처리 완료(승인) 시 대기 중인 지원자와 행님에게 요청이 내려갔다는 안내가 갑니다.
              </li>
            </>
          )}
        </ul>
      </ConfirmModal>

      <ChatReportDetailModal report={chat.detail} onClose={chat.closeDetail} />

      <ConfirmModal
        open={chat.processTarget !== null}
        title="신고 처리"
        description={`신고 #${chat.processTarget?.reportId ?? ''}을 처리 완료하면 신고당한 사람에게 경고가 갑니다. 반려하면 신고한 사람에게 검토 완료 알림만 갑니다.`}
        confirmLabel="처리 완료"
        closeLabel="닫기"
        rejectLabel="반려"
        // 409로 이미 처리된 걸 알게 된 뒤에는 다시 누를 수 없게 막는다.
        disabled={
          chat.pending ||
          chat.disabled ||
          chat.processTarget === null ||
          !chat.canProcess(chat.processTarget)
        }
        error={chat.error}
        onReject={() => chat.submit('reject')}
        onClose={chat.closeProcess}
        onConfirm={() => chat.submit('accept')}
      >
        {chat.processTarget ? (
          <div className="or-panel">
            <div className="or-kv-row">
              <span className="or-kv-label">신고자</span>
              <span>{chat.processTarget.reporterName}</span>
            </div>
            <div className="or-kv-row">
              <span className="or-kv-label">신고당한 사람</span>
              <span>{chat.processTarget.reportedUserName}</span>
            </div>
          </div>
        ) : null}
        <ul className="or-notice-list">
          <li>처리 완료 시 신고한 사람에게 처리 완료, 신고당한 사람에게 경고 알림이 갑니다.</li>
          <li>반려 시 신고한 사람에게 검토 완료 알림이 갑니다.</li>
        </ul>
      </ConfirmModal>
    </>
  )
}
