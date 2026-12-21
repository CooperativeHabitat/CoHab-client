<template>
  <main class="flex-grow-1 overflow-auto p-3 p-md-4">
    <div class="card window-shell shadow-sm mx-auto" style="max-width: 36rem">
      <div class="card-header d-flex align-items-center gap-3">
        <RouterLink :to="{ name: 'Home' }" class="btn btn-outline-secondary btn-sm">← Назад</RouterLink>
        <h1 class="h5 mb-0">Профиль</h1>
      </div>

      <div class="card-body">
        <p v-if="loading" role="status">Загрузка профиля…</p>
        <div v-if="error" class="alert alert-danger" role="alert">
          <ValidationErrorComponent v-if="error instanceof ValidationError" :error="error" />
          <span v-else>{{ error.message }}</span>
        </div>
        <p v-if="saved" class="alert alert-success" role="status">Данные сохранены</p>
        <button v-if="!profile && !loading" type="button" class="btn btn-outline-secondary" @click="load">
          Повторить загрузку
        </button>

        <template v-if="profile && !loading">
          <dl class="row mb-3">
            <dt class="col-sm-4">Имя пользователя</dt>
            <dd class="col-sm-8">{{ profile.username }}</dd>
            <dt v-if="profile.personalInfo?.email" class="col-sm-4">Электронная почта</dt>
            <dd v-if="profile.personalInfo?.email" class="col-sm-8 text-break">{{ profile.personalInfo.email }}</dd>
          </dl>

          <form v-if="editing" @submit.prevent="save">
            <fieldset :disabled="saving">
              <div class="mb-3">
                <label for="profile-firstname" class="form-label">Имя</label>
                <input id="profile-firstname" v-model.trim="form.firstname" class="form-control" autocomplete="given-name" required>
              </div>
              <div class="mb-3">
                <label for="profile-lastname" class="form-label">Фамилия</label>
                <input id="profile-lastname" v-model.trim="form.lastname" class="form-control" autocomplete="family-name" required>
              </div>
              <div class="mb-3">
                <label for="profile-birthdate" class="form-label">Дата рождения</label>
                <input id="profile-birthdate" v-model="form.birthDate" class="form-control" type="date" autocomplete="bday" required>
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary">{{ saving ? 'Сохранение…' : 'Сохранить' }}</button>
                <button type="button" class="btn btn-outline-secondary" @click="cancel">Отмена</button>
              </div>
            </fieldset>
          </form>

          <template v-else>
            <dl class="row mb-3">
              <dt class="col-sm-4">Имя</dt>
              <dd class="col-sm-8">{{ profile.personalInfo?.firstname || 'Не указано' }}</dd>
              <dt class="col-sm-4">Фамилия</dt>
              <dd class="col-sm-8">{{ profile.personalInfo?.lastname || 'Не указана' }}</dd>
              <dt class="col-sm-4">Дата рождения</dt>
              <dd class="col-sm-8">{{ birthDate }}</dd>
            </dl>
            <button type="button" class="btn btn-primary" @click="edit">Редактировать</button>
          </template>
        </template>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onActivated, reactive, ref } from 'vue'
import { apiRequest, apiService } from '@/services/api'
import { ProblemDetail, ValidationError } from '@/error/types/serverErrorResponses'
import ValidationErrorComponent from '@/error/templates/ValidationErrorComponent.vue'
import useFamilyStore from '@/stores/familyStore'
import type { Member } from '@/types/family'

const familyStore = useFamilyStore()
const profile = ref<Member | null>(null)
const loading = ref(false)
const saving = ref(false)
const editing = ref(false)
const saved = ref(false)
const error = ref<Error | null>(null)
const form = reactive({ firstname: '', lastname: '', birthDate: '' })

const birthDate = computed(() => {
  const value = profile.value?.personalInfo?.birthDate
  return value ? value.split('-').reverse().join('.') : 'Не указана'
})

async function load() {
  if (loading.value || saving.value) return
  profile.value = null
  editing.value = false
  error.value = null
  saved.value = false
  loading.value = true
  try {
    profile.value = (await apiService.get<Member>('member/')).body
  } catch (failure) {
    error.value = failure instanceof Error ? failure : new Error('Не удалось загрузить профиль')
  } finally {
    loading.value = false
  }
}

function edit() {
  form.firstname = profile.value?.personalInfo?.firstname ?? ''
  form.lastname = profile.value?.personalInfo?.lastname ?? ''
  form.birthDate = profile.value?.personalInfo?.birthDate ?? ''
  saved.value = false
  editing.value = true
}

function cancel() {
  editing.value = false
  error.value = null
}

async function save() {
  if (!profile.value || saving.value || !form.firstname || !form.lastname || !form.birthDate) return
  saving.value = true
  error.value = null
  try {
    const { body } = await apiRequest<Member>('member', {
      method: 'PUT',
      body: new URLSearchParams({ username: profile.value.username, ...form }),
    })
    profile.value = body
    familyStore.updateMemberProfile(body)
    editing.value = false
    saved.value = true
  } catch (failure) {
    error.value = failure instanceof ProblemDetail
      ? new ValidationError(failure)
      : failure instanceof Error ? failure : new Error('Не удалось сохранить профиль')
  } finally {
    saving.value = false
  }
}

onActivated(load)
</script>
