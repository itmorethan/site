import { createRouter, createWebHistory } from 'vue-router'
import type { Role } from '@/api/types'
import { useSession } from '@/composables/useSession'
import AppLayout from '@/layouts/AppLayout.vue'
import BareLayout from '@/layouts/BareLayout.vue'
import { homeRoute } from '@/navigation'
import { ROLES } from '@/permissions'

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
          component: () => import('@/views/RecorderView.vue'),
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
          component: () => import('@/views/LoginView.vue'),
          meta: { public: true, guestOnly: true },
        },
        {
          path: 'register',
          name: 'register',
          component: () => import('@/views/RegisterView.vue'),
          meta: { public: true, guestOnly: true },
        },
        {
          path: 'vacancies',
          name: 'vacancies',
          component: () => import('@/views/VacanciesView.vue'),
          meta: { public: true },
        },
        {
          path: 'vacancies/new',
          name: 'vacancy-create',
          component: () => import('@/views/VacancyFormView.vue'),
          meta: { roles: ['TEAM_LEAD'] },
        },
        {
          path: 'vacancies/:vacancyId',
          name: 'vacancy-detail',
          component: () => import('@/views/VacancyDetailView.vue'),
          props: true,
          meta: { public: true },
        },
        {
          path: 'vacancies/:vacancyId/edit',
          name: 'vacancy-edit',
          component: () => import('@/views/VacancyFormView.vue'),
          props: true,
          meta: { roles: ['TEAM_LEAD'] },
        },
        {
          path: 'vacancies/:vacancyId/leaderboard',
          name: 'vacancy-leaderboard',
          component: () => import('@/views/VacancyLeaderboardView.vue'),
          props: true,
          meta: { roles: ROLES.RECRUITERS },
        },
        {
          path: 'vacancies/:vacancyId/apply',
          name: 'vacancy-apply',
          component: () => import('@/views/VacancyApplyView.vue'),
          props: true,
          meta: { roles: ['CANDIDATE'] },
        },
        {
          path: 'screening',
          name: 'screening',
          component: () => import('@/views/ScreeningView.vue'),
          meta: { roles: ['HR'] },
        },
        {
          path: 'applications',
          name: 'applications',
          component: () => import('@/views/ApplicationsView.vue'),
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'applications/:applicationId',
          name: 'application-detail',
          component: () => import('@/views/ApplicationDetailView.vue'),
          props: true,
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests',
          name: 'contests',
          component: () => import('@/views/ContestsView.vue'),
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests/new',
          name: 'contest-create',
          component: () => import('@/views/ContestManageView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'contests/:contestId',
          name: 'contest-solve',
          component: () => import('@/views/ContestSolveView.vue'),
          props: true,
          meta: { roles: ROLES.APPLICATIONS },
        },
        {
          path: 'contests/:contestId/manage',
          name: 'contest-manage',
          component: () => import('@/views/ContestManageView.vue'),
          props: true,
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks',
          name: 'tasks',
          component: () => import('@/views/TasksView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks/new',
          name: 'task-create',
          component: () => import('@/views/TaskEditorView.vue'),
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'tasks/:taskId',
          name: 'task-edit',
          component: () => import('@/views/TaskEditorView.vue'),
          props: true,
          meta: { roles: ROLES.LEAD_OR_ADMIN },
        },
        {
          path: 'teams',
          name: 'teams',
          component: () => import('@/views/TeamsView.vue'),
          meta: { roles: ROLES.TEAMS },
        },
        {
          path: 'teams/:teamId',
          name: 'team-detail',
          component: () => import('@/views/TeamDetailView.vue'),
          props: true,
          meta: { roles: ROLES.TEAMS },
        },
        {
          path: 'persons',
          name: 'persons',
          component: () => import('@/views/PersonsView.vue'),
          meta: { roles: ROLES.STAFF },
        },
        {
          path: 'analytics/hiring',
          name: 'hiring-analytics',
          component: () => import('@/views/HiringAnalyticsView.vue'),
          meta: { roles: ['MANAGER'] },
        },
        {
          path: 'analytics/me',
          name: 'my-analytics',
          component: () => import('@/views/PersonAnalyticsView.vue'),
          meta: { roles: ROLES.ANALYTICS_SELF },
        },
        {
          path: 'analytics/persons/:personId',
          name: 'person-analytics',
          component: () => import('@/views/PersonAnalyticsView.vue'),
          props: true,
          meta: { roles: ROLES.ANALYTICS_SELF },
        },
        {
          path: 'admin/companies',
          name: 'admin-companies',
          component: () => import('@/views/AdminCatalogsView.vue'),
          props: { tab: 'companies' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'admin/skills',
          name: 'admin-skills',
          component: () => import('@/views/AdminCatalogsView.vue'),
          props: { tab: 'skills' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'admin/languages',
          name: 'admin-languages',
          component: () => import('@/views/AdminCatalogsView.vue'),
          props: { tab: 'languages' },
          meta: { roles: ['ADMIN'] },
        },
        {
          path: 'profile',
          name: 'profile',
          component: () => import('@/views/ProfileView.vue'),
        },
        {
          path: 'interviews',
          name: 'interviews',
          component: () => import('@/views/InterviewsView.vue'),
        },
        {
          path: 'interviews/:interviewId',
          name: 'room',
          component: () => import('@/views/RoomView.vue'),
          props: true,
        },
        {
          path: 'forbidden',
          name: 'forbidden',
          component: () => import('@/views/ForbiddenView.vue'),
          meta: { public: true },
        },
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/views/NotFoundView.vue'),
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
