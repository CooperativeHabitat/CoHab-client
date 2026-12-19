import { computed } from 'vue'
import { useRoute } from 'vue-router'

export function getLoginState() {
  const route = useRoute()
  return { loginState: computed(() => ({ path: route.path, requiresAuth: Boolean(route.meta.requiresAuth) })) }
}
