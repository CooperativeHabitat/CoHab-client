<template>
  <button type="button" class="btn btn-outline-secondary w-100 mt-3"
          :disabled="disabled || busy || !client" @click="openPopup">
    {{ label }}
  </button>
  <p v-if="!clientId" class="form-text mb-0">Вход через Google пока не настроен.</p>
  <p v-else-if="preparing" class="form-text mb-0" role="status">Подключение к Google…</p>
  <p v-if="error" class="form-text text-danger mb-0" role="alert">{{ error }}</p>
  <button v-if="clientId && error && !client && !preparing" type="button"
          class="btn btn-link px-0" @click="prepareClient">
    Повторить подключение
  </button>
</template>

<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { authService } from '@/services/authService'
import { configuredGoogleClientId, prepareGooglePopup } from '@/services/googlePopup'

defineProps<{ label: string; disabled: boolean }>()
const emit = defineEmits<{ start: [] }>()
const busy = defineModel<boolean>('busy', { required: true })
const router = useRouter()
const clientId = configuredGoogleClientId()
const client = shallowRef<Awaited<ReturnType<typeof prepareGooglePopup>>>()
const preparing = ref(false)
const error = ref('')

async function completeLogin(code: string) {
  try {
    await authService.google(code)
    await router.replace({ name: 'Home' })
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : 'Не удалось войти через Google'
  } finally {
    busy.value = false
  }
}

function handlePopupError(message?: string) {
  error.value = message ?? ''
  busy.value = false
}

async function prepareClient() {
  if (!clientId || preparing.value || client.value) return
  preparing.value = true
  error.value = ''
  try {
    client.value = await prepareGooglePopup(clientId, completeLogin, handlePopupError)
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : 'Вход через Google недоступен'
  } finally {
    preparing.value = false
  }
}

function openPopup() {
  if (!client.value || busy.value) return
  busy.value = true
  error.value = ''
  emit('start')
  try {
    client.value.requestCode()
  } catch {
    handlePopupError('Не удалось открыть окно входа через Google')
  }
}

onMounted(prepareClient)
</script>
