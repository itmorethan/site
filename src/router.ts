import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from '@/composables/useSession'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/interviews' },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { public: true } },
    { path: '/interviews', name: 'interviews', component: () => import('@/views/InterviewsView.vue') },
    {
      path: '/interviews/:interviewId',
      name: 'room',
      component: () => import('@/views/RoomView.vue'),
      props: true,
    },
    {
      path: '/recorder/:interviewId/:recorderToken',
      name: 'recorder',
      component: () => import('@/views/RecorderView.vue'),
      props: true,
      meta: { public: true, bare: true },
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.public) return true
  const { person, load } = useSession()
  await load()
  return person.value ? true : { name: 'login', query: { redirect: to.fullPath } }
})
