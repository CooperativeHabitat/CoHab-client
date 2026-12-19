import { authService } from '@/services/authService'
import type { RouteLocationNormalized } from 'vue-router'

export const authGuard = async (to: RouteLocationNormalized) => {
  const authPage = to.name === 'Login' || to.name === 'Registration'
  if (to.meta.requiresAuth || authPage) {
    const authenticated = await authService.isAuthenticated()
    if (to.meta.requiresAuth && !authenticated) return { name: 'Login' }
    if (authPage && authenticated) return { name: 'Home' }
  }
}
