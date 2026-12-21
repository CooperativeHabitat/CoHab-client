<template>
  <div class="d-flex flex-column flex-grow-1 overflow-hidden">
    <CreateInvitationComponent v-if="showCreateInvitationComponent" @close-invitation="handleCloseInvitationForm" />
    
    <main class="flex-grow-1 d-flex flex-column p-2 p-md-4"
          :class="activeFamilyTab ? 'overflow-hidden' : 'overflow-auto'">
      <div v-if="pageError" class="alert alert-danger alert-dismissible py-2" role="alert">
        {{ pageError }}
        <button type="button" class="btn-close" aria-label="Закрыть" @click="pageError = ''"></button>
      </div>
      <div v-if="homeLoading" class="d-flex justify-content-center align-items-center flex-grow-1">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Загрузка...</span>
        </div>
      </div>

      <div v-else-if="!familyStore.familiesLoaded">
        <button type="button" class="btn btn-outline-secondary" @click="loadFamilies">Повторить загрузку семей</button>
      </div>

      <template v-else>
        <!-- Экран без активной семьи -->
        <div v-if="!activeFamilyTab" class="mx-auto my-auto" style="max-width: 48rem;">
          <div v-if="!showCreateFamilyForm && !showJoinFamilyForm" class="row g-4">
            <div class="col-12 col-md-6">
              <div class="card h-100">
                <div class="card-header">
                  <h3 class="h5 h3-md">Создать семью</h3>
                </div>
                <div class="card-body">
                  <p class="small">Создайте новую семью и приглашайте участников</p>
                </div>
                <div class="card-footer">
                  <button @click="showCreateFamilyForm = true" class="btn btn-primary w-100">Создать семью</button>
                </div>
              </div>
            </div>

            <div class="col-12 col-md-6">
              <div class="card h-100">
                <div class="card-header">
                  <h3 class="h5 h3-md">Вступить в семью</h3>
                </div>
                <div class="card-body">
                  <p class="small">Присоединитесь к существующей семье по коду приглашения</p>
                </div>
                <div class="card-footer">
                  <button @click="showJoinFamilyForm = true" class="btn btn-outline-primary w-100">Вступить по коду</button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="showCreateFamilyForm">
            <button @click="showCreateFamilyForm = false" class="btn btn-outline-secondary btn-sm mb-3">← Назад</button>
            <div class="card">
              <div class="card-header"><h3 class="h5">Новая семья</h3></div>
              <div class="card-body">
                <input v-model="newFamilyName" type="text" placeholder="Название семьи" class="form-control" @keyup.enter="handleCreateFamily" />
              </div>
              <div class="card-footer">
                <button @click="handleCreateFamily" :disabled="creatingFamily || !newFamilyName.trim()" class="btn btn-primary w-100">
                  {{ creatingFamily ? 'Создание...' : 'Создать' }}
                </button>
              </div>
            </div>
          </div>

          <div v-if="showJoinFamilyForm">
            <button @click="showJoinFamilyForm = false" class="btn btn-outline-secondary btn-sm mb-3">← Назад</button>
            <div class="card">
              <div class="card-header"><h3 class="h5">Вступить в семью</h3></div>
              <div class="card-body">
                <input v-model="joinFamilyCode" type="text" placeholder="Код приглашения" class="form-control" @keyup.enter="handleJoinFamily" />
              </div>
              <div class="card-footer">
                <button @click="handleJoinFamily" :disabled="joiningFamily || !joinFamilyCode.trim()" class="btn btn-primary w-100">
                  {{ joiningFamily ? 'Вступление...' : 'Вступить' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Активная семья -->
        <div v-if="activeFamilyTab && familyStore.families[activeFamilyTab]" class="flex-grow-1 overflow-hidden d-flex flex-column">
          <div class="workspace-windows position-relative flex-grow-1 overflow-hidden">
            <DesktopWindow
              window-id="communication"
              title="Чат / Участники"
              :initial-bounds="[0.02, 0.04, 0.38, 0.82]"
              :active="activeWindow === 'communication'"
              :class="{ 'd-none d-md-flex': mobileTab === 'tasks' }"
              @activate="activeWindow = 'communication'"
            >
              <template #mobile-navigation>
                <MobileWorkspaceTabs v-model:selected="mobileTab" :sections="visibleMobileSections" />
              </template>
              <div class="h-100 d-flex flex-column overflow-hidden">
                <div class="window-switcher d-none d-md-inline-flex align-self-start mb-2" role="group" aria-label="Общение">
                  <button type="button" class="btn btn-sm window-tab" :aria-pressed="sideTab === 'chat'"
                          @click="sideTab = 'chat'">Чат</button>
                  <button type="button" class="btn btn-sm window-tab" :aria-pressed="sideTab === 'members'"
                          @click="sideTab = 'members'">Участники</button>
                </div>
                <div class="flex-grow-1 overflow-hidden">
                  <div v-show="communicationTab === 'chat'" class="h-100">
                    <ChatComponent v-if="familyStore.familyAccesses[activeFamilyTab] && allows('SHOW_CHAT')" />
                  </div>
                  <div v-show="communicationTab === 'members'" class="h-100">
                    <MembersPanel
                      :members="familyMembers"
                      :members-loading="familyMembersLoading"
                      :available-roles="familyStore.roles[activeFamilyTab] || []"
                      :can-refresh="allows('SHOW_MEMBERS')"
                      :can-invite="allows('GENERATE_INVITE_LINK')"
                      :can-manage-roles="allows('MANAGE_MEMBER_ROLES')"
                      :can-remove-members="canRemoveMembers"
                      :removing-membership="removingMembership"
                      @remove-member="handleRemoveMember"
                      @refresh="loadMembers(activeFamilyTab, true)"
                      @invite="handleOpenInvitationForm"
                      @assign-role="handleAssignRole"
                      @detach-role="handleDetachRole"
                    />
                  </div>
                </div>
              </div>
            </DesktopWindow>

            <DesktopWindow
              v-if="allows('SHOW_TASKS')"
              window-id="tasks"
              title="Задачи"
              :initial-bounds="[0.42, 0.04, 0.56, 0.82]"
              :active="activeWindow === 'tasks'"
              :class="{ 'd-none d-md-flex': mobileTab !== 'tasks' }"
              @activate="activeWindow = 'tasks'"
            >
              <template #mobile-navigation>
                <MobileWorkspaceTabs v-model:selected="mobileTab" :sections="visibleMobileSections" />
              </template>
              <div class="h-100 position-relative">
                <TaskManager
                  :tasks="currentTasks"
                  :tasks-loading="tasksLoading"
                  :current-user-id="familyStore.profiles[activeFamilyTab]?.id"
                  :can-create="allows('CREATE_TASK')"
                  :can-update="allows('UPDATE_TASK')"
                  :can-delete="allows('DELETE_TASK')"
                  :show-checked="showChecked"
                  :members="familyMembers"
                  :assignee-filter="assigneeFilter"
                  @change-assignee="changeAssigneeFilter"
                  @change-view="changeTaskView"
                  @mark-task="handleMarkTask"
                  @check-task="handleCheckTask"
                  @edit-task="handleEditTaskPress"
                  @delete-task="handleDeleteTask"
                  @refresh="reloadActiveTasks"
                  @add-task="showAddTaskForm"
                />
                <EditTaskComponent v-if="showEditTaskComponent" @close="handleCloseTaskForm" @saved="tasksChanged" />
              </div>
            </DesktopWindow>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<script src="./Home.ts" lang="ts"></script>

<style scoped>
@media (max-width: 767.98px) {
  .workspace-windows {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
}
</style>
