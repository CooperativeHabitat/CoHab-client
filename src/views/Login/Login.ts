import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ProblemDetail, ValidationError } from '@/error/types/serverErrorResponses'
import ValidationErrorComponent from '@/error/templates/ValidationErrorComponent.vue'
import { authService } from '@/services/authService'
import { configuredGoogleClientId, prepareGooglePopup } from '@/services/googlePopup'

export default {
  name: 'LoginView',
  components: { ValidationErrorComponent },
  setup() {
    const router = useRouter()
    const username = ref('')
    const password = ref('')
    const loading = ref(false)
    const error = ref('')
    const validationError = ref<ValidationError | null>(null)
    const googleClientId = configuredGoogleClientId()
    const googlePreparing = ref(false)
    const googleReady = ref(false)
    const googleError = ref('')
    let googlePopup: Awaited<ReturnType<typeof prepareGooglePopup>> | undefined

    const completeLogin = async (signIn: () => Promise<void>) => {
      loading.value = true
      error.value = ''
      validationError.value = null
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

    const prepareGoogleLogin = async () => {
      if (!googleClientId || googlePreparing.value || googleReady.value) return
      googlePreparing.value = true
      googleError.value = ''
      try {
        googlePopup = await prepareGooglePopup(
          googleClientId,
          (code) => void completeLogin(() => authService.google(code)),
          (message) => {
            googleError.value = message ?? ''
            loading.value = false
          },
        )
        googleReady.value = true
      } catch (failure) {
        googleError.value = failure instanceof Error ? failure.message : 'Вход через Google недоступен'
      } finally {
        googlePreparing.value = false
      }
    }

    onMounted(prepareGoogleLogin)

    const handleGoogleLogin = () => {
      if (!googlePopup || loading.value) return
      loading.value = true
      error.value = ''
      googleError.value = ''
      validationError.value = null
      try {
        googlePopup.requestCode()
      } catch {
        googleError.value = 'Не удалось открыть окно входа через Google'
        loading.value = false
      }
    }

    const handleLogin = () => {
      if (!loading.value) return completeLogin(() => authService.login({
        username: username.value,
        password: password.value,
      }))
    }

    return {
      username, password, loading, error, validationError,
      googleClientId, googlePreparing, googleReady, googleError,
      handleLogin, handleGoogleLogin, prepareGoogleLogin,
    }
  },
}
