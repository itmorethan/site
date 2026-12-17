import { createRouter, createWebHistory } from 'vue-router'
import type { Role } from '@/shared/api/types'
import { useSession } from '@/features/auth/useSession'
import AppLayout from '@/app/layouts/AppLayout.vue'
import BareLayout from '@/app/layouts/BareLayout.vue'
import { homeRoute } from '@/app/navigation'
import { ROLES } from '@/app/permissions'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    guestOnly?: boolean
    skipAuthCheck?: boolean
    roles?: readonly Role[]
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/recorder',
      component: BareLayout,
      meta: { public: true, skipAuthCheck: true },
      children: [
        {
          path: ':interviewId/:recorderToken',
          name: 'recorder',
          component: () => import('@/features/interviews/views/RecorderView.vue'),
          props: true,
        },
      ],
    },
    {
      path: '/',
      component: AppLayout,
      children: [
        {
          path: '',
          name: 'home',
          redirect: () => homeRoute(useSession().person.value?.role),
        },
        {
          path: 'login',
          name: 'login',
          component: () => import('@/features/auth/views/LoginView.vue'),
          meta: { public: true, guestOnly: true },
        },
        {
          path: 'register',
          name: 'register',
          component: () => import('@/features/auth/views/RegisterView.vue'),
          meta: { public: true, guestOnly: true },
        },
        {
          path: 'vacancies',
          name: 'vacancies',
          component: () => import('@/features/vacancies/views/VacanciesView.vue'),
          meta: { public: true, roles: ROLES.VACANCIES },
        },
        {
          path: 'vacancies/new',
          name: 'vacancy-create',
          component: () => import('@/features/vacancies/views/VacancyFormView.vue'),
          meta: { roles: ['TEAM_LEAD'] },
        },
        {
          path: 'vacancies/:vacancyId',
          name: 'vacancy-detail',
          component: () => import('@/features/vacancies/views/VacancyDetailView.vue'),
          props: true,
          meta: { public: true, roles: ROLES.VACANCIES },
        },
        {
          path: 'vacancies/:vacancyId/edit',
          name: 'vacancy-edit',
          component: () => import('@/features/vacancies/views/VacancyFormView.vue'),
          props: true,
          meta: { roles: ['TEAM_LEAD'] },
        },
        {
          path: 'vacancies/:vacancyId/leaderboard',
          name: 'vacancy-leaderboard',
          component: () => import('@/features/vacancies/views/VacancyLeaderboardView.vue'),
          props: true,
          meta: { roles: ROLES.RECRUITERS },
        },
        {
          path: 'vacancies/:vacancyId/apply',
          name: 'vacancy-apply',
          component: () => import('@/features/vacancies/views/VacancyApplyView.vue'),
          props: true,
          meta: { roles: ['CANDIDATE'] },
        },
        {
          path: 'screening',
          name: 'screening',
          component: () => import('@/features/applications/views/ScreeningView.vue'),
          meta: { roles: ['HR'] },
        },
        {
          path: 'applications',
          name: 'applications',
          component: () => import('@/features/applications/views/ApplicationsView.vue'),
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'applications/:applicationId',
          name: 'application-detail',
          component: () => import('@/features/applications/views/ApplicationDetailView.vue'),
          props: true,
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests',
          name: 'contests',
          component: () => import('@/features/contests/views/ContestsView.vue'),
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests/new',
          name: 'contest-create',
          component: () => import('@/features/contests/views/ContestManageView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'contests/:contestId',
          name: 'contest-solve',
          component: () => import('@/features/contests/views/ContestSolveView.vue'),
          props: true,
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests/:contestId/manage',
          name: 'contest-manage',
          component: () => import('@/features/contests/views/ContestManageView.vue'),
          props: true,
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks',
          name: 'tasks',
          component: () => import('@/features/tasks/views/TasksView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks/new',
          name: 'task-create',
          component: () => import('@/features/tasks/views/TaskEditorView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks/:taskId',
          name: 'task-edit',
          component: () => import('@/features/tasks/views/TaskEditorView.vue'),
          props: true,
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'teams',
          name: 'teams',
          component: () => import('@/features/teams/views/TeamsView.vue'),
          meta: { roles: ROLES.TEAMS },
        },
        {
          path: 'teams/:teamId',
          name: 'team-detail',
          component: () => import('@/features/teams/views/TeamDetailView.vue'),
          props: true,
          meta: { roles: ROLES.TEAMS },
        },
        {
          path: 'persons',
          name: 'persons',
          component: () => import('@/features/persons/views/PersonsView.vue'),
          meta: { roles: ROLES.STAFF },
        },
        {
          path: 'analytics/hiring',
          name: 'hiring-analytics',
          component: () => import('@/features/analytics/views/HiringAnalyticsView.vue'),
          meta: { roles: ['MANAGER'] },
        },
        {
          path: 'analytics/productivity',
          name: 'productivity-analytics',
          component: () => import('@/features/analytics/views/ProductivityAnalyticsView.vue'),
          meta: { roles: ['MANAGER'] },
        },
        {
          path: 'analytics/me',
          name: 'my-analytics',
          component: () => import('@/features/analytics/views/PersonAnalyticsView.vue'),
          meta: { roles: ROLES.ANALYTICS_SELF },
        },
        {
          path: 'analytics/persons/:personId',
          name: 'person-analytics',
          component: () => import('@/features/analytics/views/PersonAnalyticsView.vue'),
          props: true,
          meta: { roles: ROLES.ANALYTICS_SELF },
        },
        {
          path: 'admin/cluster',
          name: 'admin-cluster',
          component: () => import('@/features/cluster/views/ClusterStateView.vue'),
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'admin/companies',
          name: 'admin-companies',
          component: () => import('@/features/catalogs/views/AdminCatalogsView.vue'),
          props: { tab: 'companies' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'admin/skills',
          name: 'admin-skills',
          component: () => import('@/features/catalogs/views/AdminCatalogsView.vue'),
          props: { tab: 'skills' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'admin/languages',
          name: 'admin-languages',
          component: () => import('@/features/catalogs/views/AdminCatalogsView.vue'),
          props: { tab: 'languages' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'profile',
          name: 'profile',
          component: () => import('@/features/profile/views/ProfileView.vue'),
        },
        {
          path: 'notifications',
          name: 'notifications',
          component: () => import('@/features/notifications/views/NotificationsView.vue'),
        },
        {
          path: 'interviews',
          name: 'interviews',
          component: () => import('@/features/interviews/views/InterviewsView.vue'),
        },
        {
          path: 'interviews/:interviewId',
          name: 'room',
          component: () => import('@/features/interviews/views/RoomView.vue'),
          props: true,
        },
        {
          path: 'soon/:section',
          name: 'coming-soon',
          component: () => import('@/features/coming-soon/views/ComingSoonView.vue'),
          props: true,
        },
        {
          path: 'forbidden',
          name: 'forbidden',
          component: () => import('@/features/auth/views/ForbiddenView.vue'),
          meta: { public: true },
        },
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/features/auth/views/NotFoundView.vue'),
          meta: { public: true },
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.skipAuthCheck) return true

  const { person, load } = useSession()
  await load()

  if (to.meta.guestOnly && person.value) {
    return homeRoute(person.value.role)
  }

  if (!to.meta.public && !person.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.roles && person.value && !to.meta.roles.includes(person.value.role)) {
    return { name: 'forbidden' }
  }

  return true
})
