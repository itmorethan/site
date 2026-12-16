import type { RouteLocationRaw } from 'vue-router'
import type { Role } from '@/shared/api/types'
import type { IconName } from '@/shared/ui'

export interface NavItem {
  label: string
  to: RouteLocationRaw
  icon: IconName
  /** The section exists in the SRS but is not implemented yet: it opens the «в разработке» stub. */
  stub?: boolean
}

export const roleDisplayLabel: Record<Role, string> = {
  CANDIDATE: 'Кандидат',
  HR: 'HR',
  TEAM_LEAD: 'Тимлид',
  DEVELOPER: 'Сотрудник',
  MANAGER: 'Менеджер',
  ADMIN: 'Администратор',
}

/** Sections that are planned in the SRS but have no screen yet. Each one gets a stub page. */
export const stubSections = {
  'candidate-search': {
    title: 'Поиск кандидатов',
    icon: 'userSearch',
    description:
      'Поиск по базе кандидатов со стеком, грейдом и результатами контестов, чтобы пригласить человека на вакансию команды.',
  },
  productivity: {
    title: 'Продуктивность',
    icon: 'chart',
    description: 'Метрики команд и сотрудников за период: активность в репозиториях, задачи, динамика.',
  },
  reports: {
    title: 'Отчёты',
    icon: 'report',
    description: 'Выгрузка отчётов по найму и продуктивности в PDF и XLSX за выбранный период.',
  },
  services: {
    title: 'Состояние сервисов',
    icon: 'server',
    description: 'Доступность сервисов платформы: ядра, раннера контестов, лайв-кодинга и хранилища.',
  },
  'system-log': {
    title: 'Журнал системы',
    icon: 'journal',
    description: 'Журнал действий пользователей и системных событий с фильтрами по дате, роли и типу события.',
  },
  settings: {
    title: 'Настройки',
    icon: 'settings',
    description: 'Общие настройки платформы: шаблоны писем, веса рекомендательной оценки по умолчанию, интеграции.',
  },
  notifications: {
    title: 'Уведомления',
    icon: 'bell',
    description: 'Все уведомления о новых откликах, этапах отбора, интервью и решениях в одном месте.',
  },
} as const satisfies Record<string, { title: string; icon: IconName; description: string }>

export type StubSection = keyof typeof stubSections

function stub(section: StubSection): NavItem {
  const meta = stubSections[section]
  return { label: meta.title, icon: meta.icon, to: { name: 'coming-soon', params: { section } }, stub: true }
}

const guestNav: NavItem[] = [{ label: 'Вакансии', icon: 'briefcase', to: { name: 'vacancies' } }]

/** Sections per role, in the order of SRS table 2. Existing screens first, stubs where the SRS asks for more. */
const roleNav: Record<Role, NavItem[]> = {
  CANDIDATE: [
    { label: 'Вакансии', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Мои отклики', icon: 'send', to: { name: 'applications' } },
    { label: 'Контесты', icon: 'code', to: { name: 'contests' } },
    { label: 'Лайв-кодинг', icon: 'video', to: { name: 'interviews' } },
    { label: 'Анкета и резюме', icon: 'idCard', to: { name: 'profile' } },
  ],
  HR: [
    { label: 'Поток кандидатов', icon: 'flow', to: { name: 'screening' } },
    { label: 'База кандидатов', icon: 'users', to: { name: 'applications' } },
    { label: 'Вакансии', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Интервью', icon: 'video', to: { name: 'interviews' } },
    { label: 'Команды', icon: 'team', to: { name: 'teams' } },
    { label: 'Учётные записи', icon: 'idCard', to: { name: 'persons' } },
  ],
  TEAM_LEAD: [
    stub('candidate-search'),
    { label: 'Вакансии команды', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Отклики', icon: 'send', to: { name: 'applications' } },
    { label: 'Интервью', icon: 'video', to: { name: 'interviews' } },
    { label: 'Контесты', icon: 'code', to: { name: 'contests' } },
    { label: 'Банк задач', icon: 'task', to: { name: 'tasks' } },
    { label: 'Моя команда', icon: 'team', to: { name: 'teams' } },
    { label: 'Аналитика', icon: 'chart', to: { name: 'my-analytics' } },
  ],
  DEVELOPER: [
    { label: 'Мои метрики', icon: 'chart', to: { name: 'my-analytics' } },
    { label: 'Внутренние вакансии', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Интервью', icon: 'video', to: { name: 'interviews' } },
    { label: 'Моя команда', icon: 'team', to: { name: 'teams' } },
    { label: 'Мой профиль', icon: 'user', to: { name: 'profile' } },
  ],
  MANAGER: [
    { label: 'Панель найма', icon: 'grade', to: { name: 'hiring-analytics' } },
    stub('productivity'),
    stub('reports'),
    { label: 'Вакансии', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Отклики', icon: 'send', to: { name: 'applications' } },
    { label: 'Интервью', icon: 'video', to: { name: 'interviews' } },
    { label: 'Команды', icon: 'team', to: { name: 'teams' } },
    { label: 'Сотрудники', icon: 'users', to: { name: 'persons' } },
  ],
  ADMIN: [
    stub('services'),
    stub('system-log'),
    { label: 'Справочники', icon: 'book', to: { name: 'admin-companies' } },
    { label: 'Пользователи', icon: 'users', to: { name: 'persons' } },
    { label: 'Вакансии', icon: 'briefcase', to: { name: 'vacancies' } },
    { label: 'Отклики', icon: 'send', to: { name: 'applications' } },
    { label: 'Контесты', icon: 'code', to: { name: 'contests' } },
    { label: 'Задачи', icon: 'task', to: { name: 'tasks' } },
    { label: 'Интервью', icon: 'video', to: { name: 'interviews' } },
    { label: 'Команды', icon: 'team', to: { name: 'teams' } },
    stub('settings'),
  ],
}

export function visibleNavItems(role: Role | null | undefined): NavItem[] {
  return role ? roleNav[role] : guestNav
}

export function homeRoute(role: Role | null | undefined): RouteLocationRaw {
  if (!role || role === 'CANDIDATE' || role === 'TEAM_LEAD') return { name: 'vacancies' }
  if (role === 'HR') return { name: 'screening' }
  if (role === 'DEVELOPER') return { name: 'my-analytics' }
  if (role === 'MANAGER') return { name: 'hiring-analytics' }
  if (role === 'ADMIN') return { name: 'admin-companies' }
  return { name: 'interviews' }
}
