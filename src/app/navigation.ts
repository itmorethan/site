import type { RouteLocationRaw } from 'vue-router'
import type { Role } from '@/shared/api/types'
import { ROLES } from '@/app/permissions'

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
    label: 'Вакансии',
    to: { name: 'vacancies' },
    public: true,
  },
  {
    label: 'Скрининг',
    to: { name: 'screening' },
    roles: ['HR'],
  },
  {
    label: 'Отклики',
    to: { name: 'applications' },
    roles: ROLES.APPLICATIONS,
  },
  {
    label: 'Контесты',
    to: { name: 'contests' },
    roles: ROLES.APPLICATIONS,
  },
  {
    label: 'Задачи',
    to: { name: 'tasks' },
    roles: ROLES.LEAD_OR_ADMIN,
  },
  {
    label: 'Интервью',
    to: { name: 'interviews' },
    roles: ROLES.ALL,
  },
  {
    label: 'Команды',
    to: { name: 'teams' },
    roles: ROLES.TEAMS,
  },
  {
    label: 'Сотрудники',
    to: { name: 'persons' },
    roles: ROLES.STAFF,
  },
  {
    label: 'Аналитика найма',
    to: { name: 'hiring-analytics' },
    roles: ['MANAGER'],
  },
  {
    label: 'Моя аналитика',
    to: { name: 'my-analytics' },
    roles: ['DEVELOPER'],
  },
  {
    label: 'Справочники',
    to: { name: 'admin-companies' },
    roles: ['ADMIN'],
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
  if (!role || role === 'CANDIDATE' || role === 'TEAM_LEAD') return { name: 'vacancies' }
  if (role === 'HR') return { name: 'screening' }
  if (role === 'DEVELOPER') return { name: 'my-analytics' }
  if (role === 'MANAGER') return { name: 'hiring-analytics' }
  if (role === 'ADMIN') return { name: 'admin-companies' }
  return { name: 'interviews' }
}
