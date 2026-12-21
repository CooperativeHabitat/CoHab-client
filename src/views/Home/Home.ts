import {computed, onMounted, onUnmounted, type Ref, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {apiService} from '@/services/api'
import Header from "@/views/header/Header.vue"
import type {Family, FamilyMember} from "@/types/family.ts"
import useFamilyStore from "@/stores/familyStore.ts"
import type {Task} from "@/types/task.ts";
import TaskComponent from "@/views/Home/templates/task/TaskComponent.vue";
import EditTaskComponent from "@/views/Home/templates/task/EditTaskComponent.vue";
import type {CreateInvitation} from "@/types/family.ts";
import CreateInvitationComponent from "@/views/Home/templates/CreateInvitationComponent.vue";
import FamilyMemberCard from './templates/member/FamilyMemberCard.vue'
import DesktopWindow from './templates/DesktopWindow.vue'
import MobileWorkspaceTabs from './templates/MobileWorkspaceTabs.vue'
import ChatComponent from './templates/ChatComponent.vue'
import TaskManager from './templates/task/TaskManager.vue'
import MembersPanel from './templates/member/MembersPanel.vue'
import { ValidationError } from '@/error/types/serverErrorResponses.ts'
import { ProblemDetail } from '@/error/types/serverErrorResponses.ts'

const mobileSections = [
  { id: 'chat', label: 'Чат', permission: 'SHOW_CHAT' },
  { id: 'members', label: 'Участники', permission: 'SHOW_MEMBERS' },
  { id: 'tasks', label: 'Задачи', permission: 'SHOW_TASKS' },
] as const

export type MobileTab = (typeof mobileSections)[number]['id']

export default {
  name: 'HomeView',
  components: {CreateInvitationComponent, EditTaskComponent, Header, TaskComponent, FamilyMemberCard, DesktopWindow, ChatComponent, MembersPanel, TaskManager, MobileWorkspaceTabs},
  setup() {
    const router = useRouter()
    const familyStore = useFamilyStore()
    
    const homeLoading = ref(false)
    const familyMembersLoading = ref(false)
    const tasksLoading = ref(false)
    const showChecked = ref(false)
    const pageError = ref('')
    let taskRequest = 0
    const showEditTaskComponent = ref(false)
    const showCreateInvitationComponent = ref(false)
    const showCreateFamilyForm = ref(false)
    const showJoinFamilyForm = ref(false)
    const newFamilyName = ref('')
    const joinFamilyCode = ref('')
    const creatingFamily = ref(false)
    const joiningFamily = ref(false)
    const preferredMobileTab = ref<MobileTab>('tasks')
    const sideTab = ref<'chat' | 'members'>('chat')
    const isMobileView = ref(window.innerWidth < 768)
    const activeWindow = ref<'communication' | 'tasks'>('tasks')

    const activeFamilyTab = computed(() => familyStore.activeFamilyTab)

    const familyMembers = computed(() => {
      const tab = activeFamilyTab.value
      return tab ? familyStore.members[tab] || [] : []
    })

    const taskView = computed(() => showChecked.value ? 'checked' as const : 'active' as const)
    const currentMembershipId = computed(() => {
      const id = activeFamilyTab.value
      return id ? familyStore.profiles[id]?.id : undefined
    })
    const assigneeFilter = ref('')
    const filterKey = computed(() => currentMembershipId.value
      ? 'cohab-task-assignee:' + currentMembershipId.value
      : undefined)

    watch(filterKey, (key) => {
      assigneeFilter.value = key ? localStorage.getItem(key) ?? '' : ''
    }, { immediate: true })

    const changeAssigneeFilter = (assignee: string) => {
      assigneeFilter.value = assignee
      if (filterKey.value) localStorage.setItem(filterKey.value, assignee)
    }

    watch([familyMembers, assigneeFilter], ([members, selected]) => {
      const id = activeFamilyTab.value
      if (id && familyStore.members[id] && selected && selected !== 'me'
        && !members.some(entry => entry.value.id === selected)) changeAssigneeFilter('')
    })

    const currentTasks = computed(() => {
      const familyId = activeFamilyTab.value
      const tasks = familyId ? familyStore.tasks[familyId]?.[taskView.value] ?? [] : []
      const assignee = assigneeFilter.value === 'me' ? currentMembershipId.value : assigneeFilter.value
      return assignee ? tasks.filter(task => task.issuedTo.id === assignee) : tasks
    })

    const families = computed(() => familyStore.families)

    const formatDate = (dateString: string): string => {
      if (!dateString) return 'Не указана'
      const date = new Date(dateString)
      return date.toLocaleDateString('ru-RU')
    }

    const showError = (message: string) => {
      pageError.value = message
    }

    const checkMobileView = () => {
      isMobileView.value = window.innerWidth < 768
    }

    const loadFamilies = async (): Promise<void> => {
      if (homeLoading.value || familyStore.familiesLoaded) return
      homeLoading.value = true
      pageError.value = ''
      try {
        const { body } = await apiService.get<FamilyMember[]>('member/families')
        familyStore.loadFamilies(body)
        familyStore.activeFamilyTab ??= Object.keys(families.value)[0]
      } catch (error) {
        console.error(error)
        showError('Ошибка загрузки семей')
      } finally {
        homeLoading.value = false
      }
    }

    const allows = (permission: string) =>
      !!activeFamilyTab.value && familyStore.can(activeFamilyTab.value, permission)

    const visibleMobileSections = computed(() => mobileSections.filter(({ permission }) => allows(permission)))
    const mobileTab = computed({
      get() {
        const preferred = preferredMobileTab.value
        return visibleMobileSections.value.some(({ id }) => id === preferred)
          ? preferred
          : visibleMobileSections.value[0]?.id ?? preferred
      },
      set(tab: MobileTab) {
        preferredMobileTab.value = tab
      },
    })
    const communicationTab = computed(() => isMobileView.value ? mobileTab.value : sideTab.value)

    const loadTasks = async (familyId: string, force = false): Promise<void> => {
      if (!familyId || familyId !== activeFamilyTab.value || !allows('SHOW_TASKS')) return
      const view = taskView.value
      const request = ++taskRequest
      tasksLoading.value = force || familyStore.tasks[familyId]?.[view] === undefined
      try {
        await familyStore.fetchTasks(familyId, view, force)
      } catch (error) {
        if (request === taskRequest) showError(error instanceof Error ? error.message : 'Ошибка загрузки задач')
      } finally {
        if (request === taskRequest) tasksLoading.value = false
      }
    }

    const changeTaskView = (checked: boolean) => {
      if (showChecked.value === checked || !activeFamilyTab.value) return
      showChecked.value = checked
      void loadTasks(activeFamilyTab.value)
    }

    const reloadActiveTasks = () => {
      if (activeFamilyTab.value) return loadTasks(activeFamilyTab.value, true)
    }

    const tasksChanged = async (familyId: string) => {
      familyStore.invalidateTasks(familyId)
      await loadTasks(familyId)
    }

    const loadMembers = async (familyId: string, force = false) => {
      if (!familyStore.can(familyId, 'SHOW_MEMBERS')) return
      if (!force && familyStore.members[familyId] !== undefined) return
      familyMembersLoading.value = true
      try {
        await familyStore.fetchMembers(familyId, force)
      } catch (error) {
        showError(error instanceof Error ? error.message : 'Ошибка загрузки участников')
      } finally {
        familyMembersLoading.value = false
      }
    }

    const handleCreateFamily = async (): Promise<void> => {
      if (!newFamilyName.value.trim()) return
      
      pageError.value = ''
      creatingFamily.value = true
      try {
        const familyMember: FamilyMember = (await apiService.post('family/create', {familyName: newFamilyName.value})).body
        familyStore.addFamily(familyMember)
        familyStore.activeFamilyTab = familyMember.family.id
        showCreateFamilyForm.value = false
        newFamilyName.value = ''
      } catch (error) {
        console.error(error)
        showError(error instanceof Error ? error.message : 'Ошибка создания семьи')
      } finally {
        creatingFamily.value = false
      }
    }

    const handleMarkTask = async (task: Ref<Task>, newMarked: boolean): Promise<void> => {
      const familyId = activeFamilyTab.value
      if (!familyId) return
      try {
        await apiService.post(`task/mark-check`, {taskId: task.value.id, taskMarked: newMarked})
        await tasksChanged(familyId)
      } catch (error: any) {
        console.error(error)
        showError(error.message || 'Ошибка отметки задачи')
      }
    }

    const handleCheckTask = async (task: Ref<Task>, newChecked: boolean): Promise<void> => {
      const familyId = activeFamilyTab.value
      if (!familyId) return
      try {
        await apiService.post(`task/mark-check`, {taskId: task.value.id, taskChecked: newChecked})
        await tasksChanged(familyId)
      } catch (error: any) {
        console.error(error)
        showError(error.message || 'Ошибка проверки задачи')
      }
    }

    const handleCloseTaskForm = () => {
      showEditTaskComponent.value = false
      familyStore.editTask = null
    }

    const handleDeleteTask = async (task: Ref<Task>): Promise<void> => {
      const familyId = activeFamilyTab.value
      if (!familyId || !window.confirm(`Удалить задачу «${task.value.taskName}»?`)) return
      try {
        await apiService.delete(`task`, {taskId: task.value.id, familyId})
        await tasksChanged(familyId)
      } catch (error: any) {
        console.error(error)
        showError(error.message || 'Ошибка удаления задачи')
      }
    }

    const handleEditTaskPress = (task: Ref<Task>): void => {
      showEditTaskComponent.value = true
      familyStore.editTask = task.value
    }

    const handleJoinFamily = async (): Promise<void> => {
      if (!joinFamilyCode.value.trim()) return
      
      pageError.value = ''
      joiningFamily.value = true
      try {
        const familyMember: FamilyMember = (await apiService.post(`family/use-invitation`, {code: joinFamilyCode.value.trim()})).body
        familyStore.addFamily(familyMember)
        familyStore.activeFamilyTab = familyMember.family.id
        showJoinFamilyForm.value = false
        joinFamilyCode.value = ''
      } catch (error: any) {
        console.error(error)
        showError(error.message || 'Ошибка вступления в семью')
      } finally {
        joiningFamily.value = false
      }
    }

    const handleOpenInvitationForm = (): void => {
      showCreateInvitationComponent.value = true
    }

    const handleCloseInvitationForm = (): void => {
      showCreateInvitationComponent.value = false
    }

    const showAddTaskForm = (): void => {
      showEditTaskComponent.value = true
    }
    
    const handleAssignRole = async (data: { familyId: string; familyMemberId: string; roleName: string }): Promise<void> => {
      try {
        const updatedMember: FamilyMember = (await apiService.post('role/attach', {
          familyId: data.familyId,
          familyMemberId: data.familyMemberId,
          roleName: data.roleName
        })).body
        
        // Обновляем члена семьи в store
        const members = familyStore.members[data.familyId]
        if (members) {
          const memberRef = members.find(m => m.value.id === data.familyMemberId)
          if (memberRef) {
            memberRef.value = updatedMember
          }
        }
        await Promise.all([familyStore.fetchRoles(data.familyId, true), familyStore.fetchFamilyAccesses(data.familyId, true)])
      } catch (error) {
        console.error(error)
        showError(error instanceof Error ? error.message : 'Ошибка назначения роли')
      }
    }

    const removingMembership = ref(false)

    const canRemoveMembers = computed(() => {
      const familyId = activeFamilyTab.value
      const profile = familyId ? familyStore.profiles[familyId] : undefined
      return !!profile && profile.member.id === profile.family.createdBy
    })

    const handleRemoveMember = async (membership: FamilyMember) => {
      const { family, member, id } = membership
      if (removingMembership.value || !canRemoveMembers.value || family.id !== activeFamilyTab.value
        || member.id === family.createdBy) return
      if (!window.confirm(`Исключить «${member.username}» из семьи «${family.familyName}»? Связанные с участником задачи будут удалены.`)) return

      removingMembership.value = true
      pageError.value = ''
      try {
        await apiService.delete(`family/${family.id}/members/${id}`)
        const remainingMembers = (familyStore.members[family.id] ?? [])
          .filter(entry => entry.value.id !== id).map(entry => entry.value)
        familyStore.loadMembers(remainingMembers)
        const currentFamily = familyStore.families[family.id]
        if (currentFamily) currentFamily.memberCount = remainingMembers.length
        await Promise.all([loadMembers(family.id, true), familyStore.fetchRoles(family.id, true), tasksChanged(family.id)])
      } catch (error) {
        showError(error instanceof Error ? error.message : 'Не удалось исключить участника')
      } finally {
        removingMembership.value = false
      }
    }

    const handleDetachRole = async (data: { familyId: string; familyMemberId: string; roleName: string }): Promise<void> => {
      try {
        const updatedMember: FamilyMember = (await apiService.post('role/detach', {
          familyId: data.familyId,
          familyMemberId: data.familyMemberId,
          roleName: data.roleName
        })).body
        
        // Обновляем члена семьи в store
        const members = familyStore.members[data.familyId]
        if (members) {
          const memberRef = members.find(m => m.value.id === data.familyMemberId)
          if (memberRef) {
            memberRef.value = updatedMember
          }
        }
        await Promise.all([familyStore.fetchRoles(data.familyId, true), familyStore.fetchFamilyAccesses(data.familyId, true)])
      } catch (error) {
        console.error(error)
        showError(error instanceof Error ? error.message : 'Ошибка снятия роли')
      }
    }


    const loadFamily = async (familyId: string) => {
      try {
        await familyStore.fetchFamilyAccesses(familyId)
        if (familyId !== activeFamilyTab.value) return
        await Promise.all([loadMembers(familyId), loadTasks(familyId), familyStore.fetchRoles(familyId)])
      } catch (error) {
        if (familyId === activeFamilyTab.value) showError(error instanceof Error ? error.message : 'Ошибка загрузки семьи')
      }
    }

    watch(activeFamilyTab, (newTab) => {
      taskRequest++
      tasksLoading.value = false
      showChecked.value = false
      handleCloseTaskForm()
      preferredMobileTab.value = 'tasks'
      if (newTab) void loadFamily(newTab)
    })

    onMounted(async () => {
      checkMobileView()
      window.addEventListener('resize', checkMobileView)

      if (activeFamilyTab.value) await loadFamily(activeFamilyTab.value)
      else await loadFamilies()
    })

    onUnmounted(() => {
      window.removeEventListener('resize', checkMobileView)
    })

    return {
      homeLoading,
      familyMembersLoading,
      tasksLoading,
      showChecked,
      pageError,
      allows,
      changeTaskView,
      reloadActiveTasks,
      showEditTaskComponent,
      showCreateInvitationComponent,
      showCreateFamilyForm,
      showJoinFamilyForm,
      newFamilyName,
      joinFamilyCode,
      creatingFamily,
      joiningFamily,
      activeFamilyTab,
      familyMembers,
      currentTasks,
      assigneeFilter,
      changeAssigneeFilter,
      tasksChanged,
      families,
      familyStore,
      mobileTab,
      visibleMobileSections,
      sideTab,
      activeWindow,
      communicationTab,
      formatDate,
      showError,
      loadTasks,
      loadMembers,
      loadFamilies,
      handleCreateFamily,
      showAddTaskForm,
      handleMarkTask,
      handleCheckTask,
      handleDeleteTask,
      handleEditTaskPress,
      handleCloseTaskForm,
      handleJoinFamily,
      handleCloseInvitationForm,
      handleOpenInvitationForm,
      handleAssignRole,
      handleDetachRole,
      canRemoveMembers,
      removingMembership,
      handleRemoveMember,
      checkMobileView
    }
  }
}