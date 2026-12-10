import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { isChatReportReviewable } from '../../../domain/status/chatReportStatus'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { InfoCard } from '../../components/InfoCard'
import { Modal } from '../../components/Modal'
import { StatusBadge } from '../../components/StatusBadge'
import { toQueryErrorMessage } from '../../components/queryFeedback'
import type { ChatReportRow } from '../../models/rows'
import { isMockDetailMode } from '../../queries/detailQueries'
import type { ReportDecision } from '../../queries/detailMutations'
import { useReviewChatReport } from '../../queries/detailMutations'
import { requestDetailPath, userListPath } from '../../routes/paths'
import { ChatTranscript } from './ChatTranscript'
import { ALREADY_REVIEWED_MESSAGE, isChatReportAlreadyReviewed } from './chatReportFeedback'

const MOCK_ACTION_NOTICE = '목 모드에서는 처리할 수 없습니다.'

const CONFIRM_COPY: Record<ReportDecision, { title: string; label: string; notice: string }> = {
  accept: {
    title: '채팅 신고 승인',
    label: '승인',
    notice: '신고한 사람에게 처리 완료, 신고당한 사람에게 경고 알림이 갑니다.',
  },
  reject: {
    title: '채팅 신고 반려',
    label: '반려',
    notice: '신고한 사람에게 검토 완료 알림이 갑니다.',
  },
}

interface ChatReportDetailModalProps {
  report: ChatReportRow
  onClose: () => void
  /** 서버가 돌려준 처리 결과로 상세를 갱신한다. */
  onReviewed: (report: ChatReportRow) => void
  /** 409로 이미 처리된 것을 알게 된 신고. 새 데이터가 와도 다시 처리할 수 없게 둔다. */
  alreadyReviewed: boolean
  onAlreadyReviewed: () => void
  /** 이미 그 요청 상세 안에서 열었으면 끈다(같은 화면으로 이동하는 기록이 쌓이지 않게). */
  showRequestShortcut?: boolean
}

/** 409 뒤 새 상태를 아직 받지 못했을 때 낡은 '대기' 대신 그리는 중립 라벨. */
const STALE_STATUS_LABEL = '처리됨'

function UserValue({ name, userId }: { name: string; userId: string }) {
  const navigate = useNavigate()
  return (
    <span className="or-transition">
      <span>{name}</span>
      <Button size="sm" variant="ghost" onClick={() => navigate(userListPath(userId))}>
        유저 보기
      </Button>
    </span>
  )
}

export function ChatReportDetailModal({
  report,
  onClose,
  onReviewed,
  alreadyReviewed,
  onAlreadyReviewed,
  showRequestShortcut = true,
}: ChatReportDetailModalProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const mockMode = isMockDetailMode()
  const review = useReviewChatReport()
  const [decision, setDecision] = useState<ReportDecision | null>(null)

  const pendingOnScreen = isChatReportReviewable(report.status)
  const reviewable = pendingOnScreen && !alreadyReviewed
  // 이미 처리됐다는 걸 알지만 화면 데이터가 아직 '대기'면 낡은 상태를 그리지 않는다.
  const statusLabel = alreadyReviewed && pendingOnScreen ? STALE_STATUS_LABEL : report.statusLabel
  const confirmOpen = decision !== null

  const closeConfirm = () => {
    if (review.isPending) {
      return
    }
    review.reset()
    setDecision(null)
  }

  const submit = () => {
    if (decision === null) {
      return
    }
    review.mutateAsync({ reportId: report.reportId, decision }).then(
      (updated) => {
        setDecision(null)
        onReviewed(updated)
      },
      (error: unknown) => {
        // 이미 처리된 건은 목록이 무효화되어 서버 상태로 돌아간다. 확인 창을 닫고 처리 버튼을 숨긴다.
        if (isChatReportAlreadyReviewed(error)) {
          review.reset()
          setDecision(null)
          onAlreadyReviewed()
        }
        // 그 밖의 실패는 `review.error`로 확인 창에 그려지고 창은 열린 채로 둔다.
      },
    )
  }

  return (
    <>
      <Modal
        open
        title="채팅 신고 상세"
        // 확인 창이 떠 있으면 Escape가 두 창을 함께 닫지 않도록 상세 닫기를 막는다.
        onClose={confirmOpen ? () => {} : onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              닫기
            </Button>
            {reviewable && !mockMode ? (
              <>
                <Button variant="destructive" onClick={() => setDecision('reject')}>
                  반려
                </Button>
                <Button variant="primary" onClick={() => setDecision('accept')}>
                  승인
                </Button>
              </>
            ) : null}
          </>
        }
      >
        <InfoCard
          items={[
            { label: '신고 ID', value: report.reportId },
            {
              label: '상태',
              value: <StatusBadge label={statusLabel} shape="pill" />,
            },
            { label: '신고 시각', value: report.reportedAt, newRow: true },
            ...(report.reviewedAt === null
              ? []
              : [{ label: '처리 시각', value: report.reviewedAt }]),
            {
              label: '신고한 사람',
              value: <UserValue name={report.reporterName} userId={report.reporterId} />,
              newRow: true,
            },
            {
              label: '신고당한 사람',
              value: (
                <UserValue name={report.reportedUserName} userId={report.reportedUserId} />
              ),
            },
          ]}
        />
        <div className="or-field">
          <span className="or-field-label">신고 사유</span>
          <p className="or-help-text">{report.reasonQuestionText}</p>
        </div>
        <div className="or-field">
          <span className="or-field-label">상세 사유</span>
          <p className="or-help-text">{report.detailReason ?? '추가 상세 내용 없음'}</p>
        </div>
        {showRequestShortcut ? (
          <div>
            <Button
              size="sm"
              onClick={() =>
                navigate(requestDetailPath(report.proposalId), {
                  state: { from: location.pathname + location.search },
                })
              }
            >
              요청 상세
            </Button>
          </div>
        ) : null}
        <div className="or-field">
          <span className="or-field-label">대화 내역</span>
          <ChatTranscript
            roomId={report.roomId}
            participants={{
              reporterId: report.reporterId,
              reportedUserId: report.reportedUserId,
            }}
          />
        </div>
        {alreadyReviewed ? (
          <p className="or-error-text" role="alert">
            {ALREADY_REVIEWED_MESSAGE}
          </p>
        ) : null}
        {reviewable && mockMode ? <p className="or-help-text">{MOCK_ACTION_NOTICE}</p> : null}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        title={decision === null ? '' : CONFIRM_COPY[decision].title}
        confirmLabel={decision === null ? '' : CONFIRM_COPY[decision].label}
        confirmVariant={decision === 'reject' ? 'destructive' : 'primary'}
        disabled={review.isPending}
        error={review.error === null ? null : toQueryErrorMessage(review.error)}
        onClose={closeConfirm}
        onConfirm={submit}
      >
        <ul className="or-notice-list">
          <li>{decision === null ? '' : CONFIRM_COPY[decision].notice}</li>
        </ul>
      </ConfirmModal>
    </>
  )
}
