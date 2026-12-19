import {computed, onMounted, onUnmounted, type Ref, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {apiService} from '@/services/api'
import Header from "@/views/header/Header.vue"
import type {Family, FamilyMember, Role, Access} from "@/types/family.ts"
import useFamilyStore from "@/stores/familyStore.ts"
import type {Task} from "@/types/task.ts";
import TaskComponent from "@/views/Home/templates/task/TaskComponent.vue";
import EditTaskComponent from "@/views/Home/templates/task/EditTaskComponent.vue";
import type {CreateInvitation} from "@/types/family.ts";
import CreateInvitationComponent from "@/views/Home/templates/CreateInvitationComponent.vue";
import FamilyMemberCard from './templates/member/FamilyMemberCard.vue'
import { Splitpanes, Pane } from 'splitpanes'
import ChatComponent from './templates/ChatComponent.vue'
import 'splitpanes/dist/splitpanes.css'
import TaskManager from './templates/task/TaskManager.vue'
import MembersPanel from './templates/member/MembersPanel.vue'
import { ValidationError } from '@/error/types/serverErrorResponses.ts'
import { ProblemDetail } from '@/error/types/serverErrorResponses.ts'

export default {
  name: 'HomeView',
  components: {CreateInvitationComponent, EditTaskComponent, Header, TaskComponent, FamilyMemberCard, Splitpanes, Pane, ChatComponent, MembersPanel, TaskManager},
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
    const userHasFamily = ref(true)
    const mobileTab = ref<'tasks' | 'members' | 'chat'>('tasks')
    const sideTab = ref<'chat' | 'members'>('chat')
    const isMobileView = ref(false)
    const selectedFamilyId = ref('')

    const activeFamilyTab = computed(() => familyStore.activeFamilyTab)

    const familyMembers = computed(() => {
      const tab = activeFamilyTab.value
      return tab ? familyStore.members[tab] || [] : []
    })

    const currentTasks = computed(() => {
      const tab = activeFamilyTab.value
      return tab ? familyStore.tasks[tab] || [] : []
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

    const checkHasFamily = () => {
      userHasFamily.value = Object.keys(families.value).length > 0
    }

    const checkMobileView = () => {
      isMobileView.value = window.innerWidth < 768
    }

    const onFamilySelect = (event: Event) => {
      const select = event.target as HTMLSelectElement
      familyStore.activeFamilyTab = select.value || undefined
    }

    const loadFamilies = async (): Promise<void> => {
      homeLoading.value = true
      try {
        if (!familyStore.familiesLoaded) {
          const familiesLoad: FamilyMember[] = (await apiService.get('member/families')).body || []
          familyStore.loadFamilies(familiesLoad)
        }
      } catch (error) {
        console.error(error)
        showError('Ошибка загрузки семей')
      } finally {
        homeLoading.value = false
      }
    }

    const allows = (permission: string) =>
      !!activeFamilyTab.value && familyStore.can(activeFamilyTab.value, permission)

    const loadFamilyAccesses = async (familyId: string) => {
      const access = await apiService.get<Access[]>(`family/${familyId}/accesses`)
      if (familyStore.families[familyId]) familyStore.familyAccesses[familyId] = access.body
    }

    const loadTasks = async (familyId: string): Promise<void> => {
      if (!familyId || familyId !== activeFamilyTab.value || !allows('SHOW_TASKS')) return
      const request = ++taskRequest
      tasksLoading.value = true
      try {
        const path = showChecked.value ? `task/${familyId}?checked=true` : `task/${familyId}/active`
        const { body } = await apiService.get<Task[]>(path)
        if (request === taskRequest && familyId === activeFamilyTab.value) familyStore.loadTasks(body, familyId)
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
      if (activeFamilyTab.value) return loadTasks(activeFamilyTab.value)
    }

    const loadMembers = async (familyId: string, force: boolean): Promise<void> => {
      if (!familyId || !familyStore.can(familyId, 'SHOW_MEMBERS')) return
      familyMembersLoading.value = true
      try {
        if (!familyStore.members[familyId] || familyStore.members[familyId].length === 0 || force) {
          const members: FamilyMember[] = (await apiService.get('family/' + familyId + '/members')).body || []
          familyStore.loadMembers(members)
        }
      } catch (error) {
        console.error(error)
        showError('Ошибка загрузки членов семьи')
      } finally {
        familyMembersLoading.value = false
      }
    }

    const loadRoles = async (familyId: string, force: boolean): Promise<void> => {
      if (!familyId || !familyStore.can(familyId, 'SHOW_ROLES')) return
      try {
        if(!familyStore.roles[familyId] || familyStore.roles[familyId].length === 0 || force) {
          const roles: Role[] = (await apiService.get('role/' + familyId)).body || []
          familyStore.loadRoles(familyId, roles)
        } 
      } catch (error) {
        console.error(error)
        showError('Ошибка загрузки ролей')
      }
    }

    const navigateToFamilySettings = () => {
      if (activeFamilyTab.value) {
        router.push(`/home/family/${activeFamilyTab.value}/settings`)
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
      try {
        await apiService.post(`task/mark-check`, {taskId: task.value.id, taskMarked: newMarked})
        await reloadActiveTasks()
      } catch (error: any) {
        console.error(error)
        showError(error.message || 'Ошибка отметки задачи')
      }
    }

    const handleCheckTask = async (task: Ref<Task>, newChecked: boolean): Promise<void> => {
      try {
        await apiService.post(`task/mark-check`, {taskId: task.value.id, taskChecked: newChecked})
        await reloadActiveTasks()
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
      try {
        await apiService.delete(`task`, {taskId: task.value.id, familyId: activeFamilyTab.value})
        await reloadActiveTasks()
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
        await Promise.all([loadRoles(data.familyId, true), loadFamilyAccesses(data.familyId)])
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
        await Promise.all([loadMembers(family.id, true), loadRoles(family.id, true), loadTasks(family.id)])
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
        await Promise.all([loadRoles(data.familyId, true), loadFamilyAccesses(data.familyId)])
      } catch (error) {
        console.error(error)
        showError(error instanceof Error ? error.message : 'Ошибка снятия роли')
      }
    }


    watch(selectedFamilyId, (newValue) => {
      familyStore.activeFamilyTab = newValue || undefined
    })


    watch(() => familyStore.activeFamilyTab, (newValue) => {
      if (selectedFamilyId.value !== (newValue || '')) {
        selectedFamilyId.value = newValue || ''
      }
    })


    const loadFamily = async (familyId: string) => {
      try {
        await loadFamilyAccesses(familyId)
        if (familyId !== activeFamilyTab.value) return
        await Promise.all([loadMembers(familyId, true), loadTasks(familyId), loadRoles(familyId, true)])
      } catch (error) {
        if (familyId === activeFamilyTab.value) showError(error instanceof Error ? error.message : 'Ошибка загрузки семьи')
      }
    }

    watch(activeFamilyTab, (newTab) => {
      taskRequest++
      tasksLoading.value = false
      showChecked.value = false
      mobileTab.value = 'tasks'
      if (newTab) void loadFamily(newTab)
    })

    onMounted(async () => {
      checkMobileView()
      window.addEventListener('resize', checkMobileView)

      await loadFamilies()
      checkHasFamily()

      if (activeFamilyTab.value) await loadFamily(activeFamilyTab.value)
      else if (userHasFamily.value) familyStore.activeFamilyTab = Object.keys(families.value)[0]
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
      userHasFamily,
      activeFamilyTab,
      familyMembers,
      currentTasks,
      families,
      familyStore,
      mobileTab,
      sideTab,
      isMobileView,
      selectedFamilyId,
      formatDate,
      showError,
      loadTasks,
      loadMembers,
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
      navigateToFamilySettings,
      onFamilySelect,
      checkMobileView
    }
  }
}