<template>
  <div
    class="position-absolute top-0 start-0 w-100 h-100 d-flex overflow-auto p-2 p-md-3"
    style="background: rgba(14, 22, 33, 0.6); backdrop-filter: blur(2px); z-index: 30;"
    @click.self="$emit('close')"
  >
    <div class="modal-content window-panel shadow m-auto" style="width: min(520px, 100%);">
      <div class="modal-header">
        <h5 class="modal-title">{{ familyStore.editTask ? 'Редактирование задачи' : 'Новая задача' }}</h5>
        <button @click="$emit('close')" class="btn-close"></button>
      </div>

      <div class="modal-body">
          <div v-if="hasErrors" class="alert alert-danger">
            <ValidationErrorComponent :error="errorState.validationError" />
          </div>

          <div class="mb-3">
            <label class="form-label">Название задачи</label>
            <input v-model="form.taskName" type="text" class="form-control" placeholder="Введите название задачи" />
          </div>

          <div class="mb-3">
            <label class="form-label">Описание</label>
            <textarea v-model="form.description" rows="3" class="form-control" placeholder="Опишите задачу подробнее" />
          </div>

          <div class="mb-3">
            <label class="form-label">Исполнитель</label>
            <select v-model="form.issuedToId" :disabled="!canAssign" class="form-select">
              <option :value="selfMembershipId || ''">Я</option>
              <option v-if="unlistedAssignee" :value="unlistedAssignee.id">{{ unlistedAssignee.username }}</option>
              <option v-for="member in familyMembers" :key="member.value?.id" :value="member.value?.id">
                {{ formatMemberName(member.value) }}
              </option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label">Срок выполнения</label>
            <p v-if="familyStore.editTask" class="form-text">Текущий срок {{ familyStore.editTask.dueDate }}</p>
            <input v-model="form.dueDate" type="datetime-local" class="form-control" />
          </div>
        </div>

        <div class="modal-footer">
          <button @click="$emit('close')" class="btn btn-secondary">Отмена</button>
          <button @click="saveTask" :disabled="isSaving || !form.taskName.trim() || (!form.taskId && !form.dueDate)" class="btn btn-primary">
            <span v-if="isSaving" class="spinner-border spinner-border-sm me-1"></span>
            {{ isSaving ? 'Сохранение...' : familyStore.editTask ? 'Сохранить' : 'Создать' }}
          </button>
        </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import type { Task } from '@/types/task'
import type { FamilyMember } from "@/types/family.ts"
import { apiService } from '@/services/api'
import useFamilyStore from "@/stores/familyStore.ts"
import { ProblemDetail, ValidationError } from "@/error/types/serverErrorResponses"
import ValidationErrorComponent from "@/error/templates/ValidationErrorComponent.vue"

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', familyId: string): void
}>()

const familyStore = useFamilyStore()
const selfMembershipId = computed(() => {
  const tab = familyStore.activeFamilyTab
  return tab ? familyStore.profiles[tab]?.id : undefined
})
const familyMembers = computed(() => {
  const tab = familyStore.activeFamilyTab
  return tab ? (familyStore.members[tab] ?? []).filter(entry => entry.value.id !== selfMembershipId.value) : []
})

const unlistedAssignee = computed(() => {
  const assignee = familyStore.editTask?.issuedTo
  if (assignee && assignee.id !== selfMembershipId.value
    && !familyMembers.value.some(entry => entry.value.id === assignee.id)) return assignee
})

const canAssign = computed(() => {
  const familyId = familyStore.activeFamilyTab
  return !!familyId && familyStore.can(familyId, 'ASSIGN_TASK')
})

const form = ref({
  taskId: '',
  taskName: '',
  description: '',
  issuedToId: '',
  dueDate: '',
})

const isSaving = ref(false)
const errorState = ref<{ validationError: ValidationError | null }>({ validationError: null })
const hasErrors = computed(() => errorState.value.validationError !== null)

const formatMemberName = (member: FamilyMember | undefined): string => {
  if (!member) return 'Неизвестный'
  const name = `${member.member?.personalInfo?.firstname || ''} ${member.member?.personalInfo?.lastname || ''}`.trim()
  return name || member.member?.username || 'Без имени'
}

const updateForm = () => {
  const task = familyStore.editTask
  form.value = task ? {
    taskId: task.id || '',
    taskName: task.taskName || '',
    description: task.description || '',
    issuedToId: task.issuedTo?.id || '',
    dueDate: '',
  } : {
    taskId: '',
    taskName: '',
    description: '',
    issuedToId: selfMembershipId.value ?? '',
    dueDate: '',
  }
}

const saveTask = async () => {
  const familyId = familyStore.activeFamilyTab
  if (isSaving.value || !familyId || !form.value.taskName.trim() || (!form.value.taskId && !form.value.dueDate)) return
  
  isSaving.value = true
  errorState.value.validationError = null
  try {
    const body = {
      taskId: form.value.taskId || null,
      taskName: form.value.taskName,
      description: form.value.description,
      familyId,
      issuedTo: canAssign.value && form.value.issuedToId !== (familyStore.editTask?.issuedTo.id ?? selfMembershipId.value)
        ? form.value.issuedToId || undefined
        : undefined,
      dueDate: form.value.dueDate || undefined
    }

    if (body.taskId) await apiService.put<Task>('task/update', body)
    else await apiService.post<Task>('task/create', body)

    emit('saved', familyId)
    emit('close')
  } catch(err) {
    if (err instanceof ProblemDetail) {
      errorState.value.validationError = new ValidationError(err)
    }
  } finally {
    isSaving.value = false
  }
}

onMounted(() => updateForm())
watch(() => familyStore.editTask, () => updateForm(), { deep: true })
</script>