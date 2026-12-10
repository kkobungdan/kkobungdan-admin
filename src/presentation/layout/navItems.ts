import { PATHS } from '../routes/paths'

export interface NavItem {
  to: string
  label: string
  end: boolean
}

/** 하위 메뉴를 묶는 부모. 자체 경로가 없고, 하위 경로가 활성이면 부모도 활성이다. */
export interface NavGroup {
  label: string
  children: NavItem[]
}

export type NavEntry = NavItem | NavGroup

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return 'children' in entry
}

/** 사이드바가 그리는 메뉴 구조. */
export const NAV_ENTRIES: NavEntry[] = [
  { to: PATHS.dashboard, label: '대시보드', end: true },
  { to: PATHS.requests, label: '요청 관리', end: false },
  { to: PATHS.offers, label: '지원 관리', end: false },
  { to: PATHS.missions, label: '미션 관리', end: false },
  { to: PATHS.disputes, label: '분쟁 관리', end: false },
  { to: PATHS.refunds, label: '환불 관리', end: false },
  {
    label: '신고 관리',
    children: [
      { to: PATHS.reports, label: '게시글 신고', end: false },
      { to: PATHS.chatReports, label: '채팅 신고', end: false },
    ],
  },
  { to: PATHS.users, label: '유저 관리', end: false },
]

/** 경로를 가진 메뉴 항목만 펼친 목록. 출발지 경로 검증(`listOrigin`)의 원본이다. */
export const NAV_ITEMS: NavItem[] = NAV_ENTRIES.flatMap((entry) =>
  isNavGroup(entry) ? entry.children : [entry],
)
