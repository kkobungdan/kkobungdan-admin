import { useId } from 'react'
import { matchPath, NavLink, useLocation } from 'react-router-dom'
import logoUrl from '../assets/kkobungdan-logo.png'
import { isMockEnabled } from '../mock/mockMode'
import type { NavGroup, NavItem } from './navItems'
import { isNavGroup, NAV_ENTRIES } from './navItems'

function SidebarLink({ item, nested = false }: { item: NavItem; nested?: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `or-nav-item${nested ? ' or-nav-subitem' : ''}${isActive ? ' is-active' : ''}`
      }
    >
      {item.label}
    </NavLink>
  )
}

/** 부모 라벨은 링크가 아니다. 하위 경로 중 하나가 활성이면 부모를 활성으로 표시한다. */
function SidebarGroup({ group }: { group: NavGroup }) {
  const labelId = useId()
  const { pathname } = useLocation()
  const active = group.children.some(
    (child) => matchPath({ path: child.to, end: child.end }, pathname) !== null,
  )

  return (
    <div className="or-nav-group" role="group" aria-labelledby={labelId}>
      <span
        id={labelId}
        className={`or-nav-item or-nav-group-label${active ? ' is-group-active' : ''}`}
      >
        {group.label}
      </span>
      {group.children.map((child) => (
        <SidebarLink key={child.to} item={child} nested />
      ))}
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="or-sidebar">
      <div className="or-brand">
        <img
          className="or-brand-logo"
          src={logoUrl}
          alt="꼬붕단"
          width={66}
          height={24}
        />{' '}
        Admin
      </div>
      <nav className="or-nav" aria-label="주요 메뉴">
        <span className="or-nav-label">운영</span>
        {NAV_ENTRIES.map((entry) =>
          isNavGroup(entry) ? (
            <SidebarGroup key={entry.label} group={entry} />
          ) : (
            <SidebarLink key={entry.to} item={entry} />
          ),
        )}
      </nav>
      {/* 목 모드 전용 안내. 프로덕션에서는 `import.meta.env.DEV`가 리터럴
          false로 치환되어 이 블록과 문구가 번들에서 통째로 제거된다. */}
      {import.meta.env.DEV && isMockEnabled() ? (
        <div className="or-sidebar-foot">
          화면 확인용 데모 데이터로 동작합니다.
          <br />
          서버와 연동되어 있지 않습니다.
        </div>
      ) : null}
    </aside>
  )
}
