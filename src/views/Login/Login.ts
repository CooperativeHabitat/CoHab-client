import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ProblemDetail, ValidationError } from '@/error/types/serverErrorResponses'
import ValidationErrorComponent from '@/error/templates/ValidationErrorComponent.vue'
import { authService } from '@/services/authService'
import GoogleSignIn from '@/views/auth/GoogleSignIn.vue'

export default {
  name: 'LoginView',
  components: { GoogleSignIn, ValidationErrorComponent },
  setup() {
    const router = useRouter()
    const username = ref('')
    const password = ref('')
    const loading = ref(false)
    const error = ref('')
    const validationError = ref<ValidationError | null>(null)
    const googleBusy = ref(false)

    function clearErrors() {
      error.value = ''
      validationError.value = null
    }

    const completeLogin = async (signIn: () => Promise<void>) => {
      loading.value = true
      clearErrors()
      try {
        await signIn()
        await router.replace({ name: 'Home' })
      } catch (failure) {
        if (failure instanceof ProblemDetail && failure.fieldErrors.length) {
          validationError.value = new ValidationError(failure)
        } else {
          error.value = failure instanceof Error ? failure.message : 'Не удалось войти'
        }
      } finally {
        loading.value = false
      }
    }

    const handleLogin = () => {
      if (!loading.value && !googleBusy.value) return completeLogin(() => authService.login({
        username: username.value,
        password: password.value,
      }))
    }

    return {
      username, password, loading, error, validationError,
      googleBusy, handleLogin, clearErrors,
    }
  },
}
