<template>
  <div class="card window-panel h-100 d-flex flex-column overflow-hidden">
    <div v-if="tasksLoading" class="d-flex justify-content-center align-items-center flex-grow-1">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Загрузка задач...</span>
      </div>
    </div>

    <template v-else>
      <div class="card-header task-toolbar bg-body-tertiary border-bottom py-2 flex-shrink-0">
        <div class="task-views window-switcher" role="group" aria-label="Список задач">
          <button type="button" class="btn btn-sm window-tab" :aria-pressed="!showChecked"
                  @click="$emit('change-view', false)">Актуальные</button>
          <button type="button" class="btn btn-sm window-tab" :aria-pressed="showChecked"
                  @click="$emit('change-view', true)">Проверенные</button>
        </div>
        <div class="task-filters d-flex align-items-center gap-2">
          <select class="form-select form-select-sm task-assignee" aria-label="Исполнитель задачи"
                  :value="assigneeFilter" @change="$emit('change-assignee', ($event.target as HTMLSelectElement).value)">
            <option value="">Все</option>
            <option v-if="currentUserId" value="me">Мне</option>
            <option v-for="member in otherAssignees" :key="member.id" :value="member.id">
              {{ fullName(member) }}
            </option>
          </select>
          <span class="badge rounded-pill bg-primary">{{ tasks.length }}</span>
        </div>
        <div class="task-actions d-flex gap-1">
          <button type="button" class="btn btn-sm btn-outline-secondary task-action"
                  aria-label="Обновить задачи" title="Обновить" @click="$emit('refresh')">
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
          </button>
          <button v-if="canCreate && !showChecked" type="button" class="btn btn-sm btn-primary task-action"
                  aria-label="Создать задачу" title="Создать задачу" @click="$emit('add-task')">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div class="card-body flex-grow-1 overflow-auto p-2">
        <div v-if="tasks.length === 0" class="d-flex flex-column align-items-center justify-content-center h-100 text-center">
          <div class="rounded-circle d-flex align-items-center justify-content-center bg-primary bg-opacity-10 mb-3" style="width: 4rem; height: 4rem;">
            <i class="bi bi-clipboard-check fs-3 text-primary"></i>
          </div>
          <p class="mb-3">{{ showChecked ? 'Проверенных задач пока нет' : 'Актуальных задач пока нет' }}</p>
          <button v-if="canCreate && !showChecked" @click="$emit('add-task')" class="btn btn-primary d-flex align-items-center gap-2">
            <i class="bi bi-plus-lg"></i> Создать задачу
          </button>
        </div>
        <div v-else class="d-flex flex-column">
          <TaskComponent
            v-for="task in taskRefs"
            :key="task.value.id"
            :task="task"
            :current-user-id="currentUserId"
            :can-update="canUpdate"
            :can-delete="canDelete"
            @mark-task="(t, v) => $emit('mark-task', t, v)"
            @check-task="(t, v) => $emit('check-task', t, v)"
            @edit-task="(t) => $emit('edit-task', t)"
            @delete-task="(t) => $emit('delete-task', t)"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, type Ref } from 'vue'
import type { FamilyMember } from '@/types/family'
import type { Task } from '@/types/task'
import TaskComponent from './TaskComponent.vue'

const props = defineProps<{
  tasks: Task[]
  members: Ref<FamilyMember>[]
  assigneeFilter: string
  tasksLoading: boolean
  currentUserId?: string
  showChecked: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}>()

defineEmits<{
  'mark-task': [task: Ref<Task>, value: boolean]
  'check-task': [task: Ref<Task>, value: boolean]
  'edit-task': [task: Ref<Task>]
  'delete-task': [task: Ref<Task>]
  'refresh': []
  'change-view': [checked: boolean]
  'change-assignee': [membershipId: string]
  'add-task': []
}>()

const otherAssignees = computed(() => props.members.map(entry => entry.value)
  .filter(member => member.id !== props.currentUserId))

function fullName({ member }: FamilyMember) {
  return [member.personalInfo?.firstname, member.personalInfo?.lastname].filter(Boolean).join(' ') || member.username
}

const taskRefs = computed(() => props.tasks.map(task => ref(task)))
</script>

<style scoped>
.task-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .5rem;
}

.task-filters {
  min-width: 0;
  max-width: 100%;
}

.task-assignee {
  width: auto;
  min-width: 0;
}

.task-actions {
  margin-inline-start: auto;
}

.task-action {
  display: grid;
  place-items: center;
  padding: 0 .5rem;
}

@media (max-width: 767.98px) {
  .task-toolbar {
    display: grid;
    grid-template: "views views" "filters actions" / minmax(0, 1fr) auto;
    gap: .375rem;
    padding-inline: .5rem;
  }

  .task-views {
    grid-area: views;
  }

  .task-views .window-tab {
    flex: 1;
    padding-inline: .4rem;
    font-size: .8125rem;
  }

  .task-filters {
    grid-area: filters;
  }

  .task-assignee {
    flex: 1;
  }

  .task-actions {
    grid-area: actions;
  }

  .task-action {
    min-width: 36px;
    min-height: 36px;
  }
}
</style>
