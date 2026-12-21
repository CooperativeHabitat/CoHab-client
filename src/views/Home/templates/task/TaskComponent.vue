<template>
  <div :class="['card border-start border-3 mb-2', borderClass]">
    <div class="card-body p-2">
      <div class="d-flex align-items-center gap-2 mb-1">
        <span :class="['badge', badgeClass]">{{ statusText }}</span>
        <h6 class="mb-0 flex-grow-1 text-truncate">{{ task.value.taskName }}</h6>
        <small v-if="timeLeft" class="text-muted text-nowrap flex-shrink-0"
               :class="{ 'text-danger fw-bold': isOverdue }">{{ timeLeft }}</small>
        <div v-if="canUpdate || canDelete || canCheckTask" class="dropdown flex-shrink-0">
          <button type="button" class="btn btn-sm task-menu-toggle"
                  aria-label="Действия задачи" aria-expanded="false" title="Действия задачи"
                  data-bs-toggle="dropdown" data-bs-config='{"popperConfig":{"strategy":"fixed"}}'>
            <EllipsisVerticalIcon :size="16" aria-hidden="true" />
          </button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li v-if="canUpdate || canCheckTask">
              <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="$emit('edit-task', task)">
                <EditIcon :size="16" aria-hidden="true" />
                Редактировать задачу
              </button>
            </li>
            <li v-if="(canUpdate && canDelete) || canCheckTask"><hr class="dropdown-divider"></li>
            <li v-if="canDelete || canCheckTask">
              <button type="button" class="dropdown-item d-flex align-items-center gap-2 text-danger" @click="$emit('delete-task', task)">
                <TrashIcon :size="16" aria-hidden="true" />
                Удалить задачу
              </button>
            </li>
          </ul>
        </div>
      </div>

      <p v-if="task.value.description" class="small text-muted mb-2 mt-1">{{ task.value.description }}</p>

      <div class="progress mb-2" style="height: 3px;">
        <div class="progress-bar" :class="progressBg"
             :style="{ width: deadlineProgress + '%' }"></div>
      </div>

      <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
        <div class="d-flex align-items-center gap-1 small text-muted min-w-0">
          <span class="text-truncate" :title="'Автор: ' + personName(task.value.createdBy)">
            <i class="bi bi-person"></i>
            {{ personName(task.value.createdBy) }}
          </span>
          <i class="bi bi-arrow-right-short flex-shrink-0"></i>
          <span class="text-truncate" :title="'Исполнитель: ' + personName(task.value.issuedTo)">
            <i :class="task.value.isMarked ? 'bi bi-person-fill-check' : 'bi bi-person-check'"></i>
            {{ personName(task.value.issuedTo) }}
          </span>
        </div>

        <div class="d-flex align-items-center justify-content-end gap-1 mw-100 ms-auto">
          <small
            :class="isOverdue ? 'text-danger' : 'text-muted'"
            class="d-flex align-items-center gap-1 text-nowrap flex-shrink-0"
            :title="'Дедлайн: ' + formatDate(task.value.dueDate)"
          >
            <ClockIcon :size="12" />
            {{ formatDate(task.value.dueDate) }}
          </small>
          <div v-if="(canMarkTask && !task.value.isChecked) || canCheckTask"
               class="task-status-buttons d-flex flex-wrap justify-content-end gap-1">
            <button
              v-if="canMarkTask && !task.value.isChecked"
              type="button"
              @click="$emit('mark-task', task, !task.value.isMarked)"
              :class="['btn btn-sm task-status-action', task.value.isMarked ? 'btn-primary' : 'task-status-mark']"
              :title="task.value.isMarked ? 'Снять отметку выполнения' : 'Отметить выполненной'"
            >
              <i class="bi bi-check2-circle me-1" aria-hidden="true"></i>{{ task.value.isMarked ? 'Отменить' : 'Выполнено' }}
            </button>
            <button
              v-if="canCheckTask"
              type="button"
              @click="$emit('check-task', task, !task.value.isChecked)"
              :class="['btn btn-sm task-status-action', task.value.isChecked ? 'btn-success' : 'task-status-review']"
              :title="task.value.isChecked ? 'Снять проверку' : 'Проверить задачу'"
            >
              <i class="bi bi-check2-all me-1" aria-hidden="true"></i>{{ task.value.isChecked ? 'Снять проверку' : 'Проверить' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, type Ref } from 'vue'
import { ClockIcon, EditIcon, EllipsisVerticalIcon, TrashIcon } from 'lucide-vue-next'
import type { Task, } from '@/types/task'
import type { Member } from '@/types/family'

interface Props {
  task: Ref<Task>
  currentUserId?: string
  canUpdate: boolean
  canDelete: boolean
}

const props = defineProps<Props>()
defineEmits<{
  'mark-task': [task: Ref<Task>, isMarked: boolean]
  'check-task': [task: Ref<Task>, isChecked: boolean]
  'edit-task': [task: Ref<Task>]
  'delete-task': [task: Ref<Task>]
}>()

const now = ref(new Date())
let clock: ReturnType<typeof setInterval> | undefined
onMounted(() => { clock = setInterval(() => now.value = new Date(), 60000) })
onUnmounted(() => clearInterval(clock))

const deadline = computed(() => new Date(props.task.value.dueDate + 'T23:59:59'))
const isOverdue = computed(() => !props.task.value.isChecked && deadline.value < now.value)
const deadlineProgress = computed(() => {
  const created = new Date(props.task.value.createdDate).getTime()
  const due = deadline.value.getTime()
  const current = now.value.getTime()
  if (current >= due) return 100
  if (current <= created) return 0
  return ((current - created) / (due - created)) * 100
})

const timeLeft = computed(() => {
  if (props.task.value.isChecked) return ''
  if (isOverdue.value) return 'Просрочено'
  if (deadline.value.toDateString() === now.value.toDateString()) return 'Срок сегодня'
  return ''
})

const canMarkTask = computed(() => props.currentUserId === props.task.value.issuedTo.id)
const canCheckTask = computed(() => props.currentUserId === props.task.value.createdBy.id)

const personName = (person: Member): string => {
  const first = person.personalInfo?.firstname || ''
  const last = person.personalInfo?.lastname || ''
  const name = `${first} ${last}`.trim()
  return name || person.username || '—'
}

const borderClass = computed(() => {
  if (isOverdue.value) return 'border-danger'
  if (props.task.value.isMarked && props.task.value.isChecked) return 'border-success'
  if (props.task.value.isMarked) return 'border-primary'
  return 'border-warning'
})

const badgeClass = computed(() => {
  if (isOverdue.value) return 'text-bg-danger'
  if (props.task.value.isMarked && props.task.value.isChecked) return 'text-bg-success'
  if (props.task.value.isMarked) return 'text-bg-primary'
  return 'text-bg-warning'
})

const progressBg = computed(() => {
  if (deadlineProgress.value <= 20) return 'bg-success'
  if (deadlineProgress.value <= 50) return 'bg-warning'
  return 'bg-danger'
})

const statusText = computed(() => {
  if (isOverdue.value) return 'ПРОСРОЧЕНО'
  if (props.task.value.isMarked && props.task.value.isChecked) return 'ВЫПОЛНЕНО'
  if (props.task.value.isMarked) return 'НА ПРОВЕРКЕ'
  return 'В РАБОТЕ'
})

const formatDate = (date: Date | string) => {
  if (!date) return 'Не указана'
  return new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}
</script>

<style scoped>
.task-menu-toggle,
.task-status-action {
  min-height: 1.75rem;
}

.task-menu-toggle {
  display: grid;
  place-items: center;
  min-width: 1.75rem;
  padding: .2rem;
  border: 0;
  border-radius: .6rem;
  color: var(--bs-secondary-color);
}

.task-menu-toggle:hover,
.task-menu-toggle[aria-expanded="true"] {
  background: var(--bs-secondary-bg);
  color: var(--bs-body-color);
}

.task-menu-toggle:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.task-status-buttons {
  min-width: 0;
}

.task-status-action {
  border: 0;
  padding: .2rem .55rem;
  white-space: nowrap;
}

.task-status-action:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.task-status-mark {
  --bs-btn-color: var(--bs-primary-text-emphasis);
  --bs-btn-bg: var(--bs-primary-bg-subtle);
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--bs-primary-border-subtle);
  --bs-btn-active-color: var(--bs-btn-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
}

.task-status-review {
  --bs-btn-color: var(--bs-success-text-emphasis);
  --bs-btn-bg: var(--bs-success-bg-subtle);
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--bs-success-border-subtle);
  --bs-btn-active-color: var(--bs-btn-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
}

@media (max-width: 767.98px) {
  .task-menu-toggle,
  .task-status-action {
    min-height: 2.25rem;
  }

  .task-menu-toggle {
    min-width: 2.25rem;
  }
}

@media (max-width: 359.98px) {
  .task-status-action {
    padding-inline: .35rem;
    font-size: .8125rem;
  }

  .task-status-action .bi {
    display: none;
  }
}
</style>
