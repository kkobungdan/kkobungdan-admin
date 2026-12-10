import type { RequestTabKey } from '../pages/requests/requestTabs'

export const PATHS = {
  login: '/login',
  dashboard: '/',
  requests: '/requests',
  requestDetail: '/requests/:proposalId',
  offers: '/offers',
  missions: '/missions',
  disputes: '/disputes',
  refunds: '/refunds',
  reports: '/reports',
  chatReports: '/chat-reports',
  users: '/users',
} as const

/** 유저 목록의 검색어(`q`)를 채워 연다. 서버 `keyword`는 사용자 ID 완전 일치도 찾는다. */
export function userListPath(keyword: string): string {
  return `${PATHS.users}?${new URLSearchParams({ q: keyword }).toString()}`
}

export function requestDetailPath(
  proposalId: string,
  tab?: RequestTabKey,
): string {
  const base = `${PATHS.requests}/${proposalId}`
  return tab ? `${base}?tab=${tab}` : base
}
