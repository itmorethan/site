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
    roles: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Контесты',
    to: { name: 'contests' },
    roles: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Задачи',
    to: { name: 'tasks' },
    roles: ['TEAM_LEAD', 'ADMIN'],
  },
  {
    label: 'Интервью',
    to: { name: 'interviews' },
    roles: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'DEVELOPER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Команды',
    to: { name: 'teams' },
    roles: ['HR', 'TEAM_LEAD', 'DEVELOPER', 'MANAGER', 'ADMIN'],
  },
  {
    label: 'Сотрудники',
    to: { name: 'persons' },
    roles: ['HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'],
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
