import type { RouteLocationRaw } from 'vue-router'
import type { Role } from '@/api/types'

export interface NavItem {
  label: string
  to: RouteLocationRaw
  roles?: Role[]
  public?: boolean
}

export const roleDisplayLabel: Record<Role, string> = {
  CANDIDATE: 'Кандидат',
  HR: 'HR',
  TEAM_LEAD: 'Тимлид',
  DEVELOPER: 'Разработчик',
  MANAGER: 'Менеджер',
  ADMIN: 'Админ',
}

export const navItems: NavItem[] = [
  {
    label: 'Интервью',
    to: { name: 'interviews' },
    roles: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'DEVELOPER', 'MANAGER', 'ADMIN'],
  },
]

export function visibleNavItems(role: Role | null | undefined): NavItem[] {
  return navItems.filter((item) => {
    if (item.public) return true
    if (!role) return false
    return !item.roles || item.roles.includes(role)
  })
}

export function homeRoute(role: Role | null | undefined): RouteLocationRaw {
  if (!role) return { name: 'login' }
  return { name: 'interviews' }
}
