import { createRouter, createWebHistory } from 'vue-router'
import { authGuard } from './guards/authGuard';
import { sessionEnded } from '@/services/session'

const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login/Login.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/registration',
      name: 'Registration',
      component: () => import('@/views/Registration/Registration.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/',
      name: 'Home',
      component: () => import('@/views/Home/Home.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/home/family/:familyId/settings',
      name: 'FamilySettingsPage',
      component: () => import('@/views/FamilySettings/FamilySettings.vue'),
      meta: { requiresAuth: true  }
    },
    {
      path: '/profile',
      name: 'Profile',
      component: () => import('@/views/Profile/Profile.vue'),
      meta: { requiresAuth: true }
    },
    { path: '/verification', redirect: { name: 'Home' } }
  ],
})

router.beforeEach(authGuard);
window.addEventListener(sessionEnded, () => {
  if (router.currentRoute.value.meta.requiresAuth) void router.replace({ name: 'Login' })
})
export default router
