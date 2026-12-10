import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { InfoCard } from '../../components/InfoCard'
import { Modal } from '../../components/Modal'
import { StatusBadge } from '../../components/StatusBadge'
import type { ChatReportRow } from '../../models/rows'
import { userListPath } from '../../routes/paths'
import { ChatTranscript } from './ChatTranscript'

interface ChatReportDetailModalProps {
  /** 닫혀 있으면 null. 처리는 이 모달이 아니라 "신고 처리" 확인 창이 맡는다. */
  report: ChatReportRow | null
  onClose: () => void
}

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

/** 채팅 신고 읽기 전용 상세. 게시글 신고 상세와 같은 구성에 신고당한 사람과 대화 내역을 더한다. */
export function ChatReportDetailModal({ report, onClose }: ChatReportDetailModalProps) {
  return (
    <Modal
      open={report !== null}
      title="신고 상세"
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
      }
    >
      {report ? (
        <>
          <InfoCard
            items={[
              { label: '신고 ID', value: report.reportId },
              {
                label: '처리 상태',
                value: <StatusBadge label={report.statusLabel} shape="pill" />,
              },
              {
                label: '신고자',
                value: <UserValue name={report.reporterName} userId={report.reporterId} />,
              },
              { label: '신고자 ID', value: report.reporterId },
              {
                label: '신고당한 사람',
                value: (
                  <UserValue name={report.reportedUserName} userId={report.reportedUserId} />
                ),
              },
              { label: '신고당한 사람 ID', value: report.reportedUserId },
              { label: '신고일', value: report.reportedAt },
              ...(report.reviewedAt === null
                ? []
                : [{ label: '처리일', value: report.reviewedAt }]),
            ]}
          />
          <div className="or-field">
            <span className="or-field-label">신고 사유</span>
            <p className="or-help-text">{report.reasonQuestionText}</p>
          </div>
          <div className="or-field">
            <span className="or-field-label">상세 내용</span>
            <p className="or-help-text">{report.detailReason ?? '추가 상세 내용 없음'}</p>
          </div>
          <div className="or-field">
            <span className="or-field-label">대화 내역</span>
            {/* 신고마다 대화 페이지 상태를 새로 시작한다. */}
            <ChatTranscript
              key={report.reportId}
              roomId={report.roomId}
              participants={{
                reporterId: report.reporterId,
                reportedUserId: report.reportedUserId,
              }}
            />
          </div>
        </>
      ) : null}
    </Modal>
  )
}
