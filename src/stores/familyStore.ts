import { defineStore } from 'pinia'
import {type Ref, ref} from 'vue'
import type {CreateInvitation, Family, FamilyMember, Role, Access, Member, PersonalInfo} from "@/types/family.ts"
import type {Task} from "@/types/task.ts"
import type { MessageDto } from '@/types/chat'
import { apiService } from '@/services/api'

export type TaskView = 'active' | 'checked'

const useFamilyStore = defineStore('family', () => {
    const families = ref<Record<string, Family>>({})
    const profiles = ref<Record<string, FamilyMember>>({})
    const roles = ref<Record<string, Ref<Role>[]>>({})
    const familiesLoaded = ref<boolean>(false)
    const members = ref<Record<string, Ref<FamilyMember>[]>>({'add':[]})
    const membersInfo = ref<Record<string, PersonalInfo>>({})
    const tasks = ref<Record<string, Partial<Record<TaskView, Task[]>>>>({})
    const pending = new Map<string, Promise<void>>()
    const taskRequests = new Map<string, symbol>()
    const editTask = ref<Task|null>()
    const activeFamilyTab = ref<string>()
    const createInvitation = ref<CreateInvitation>()
    const accesses = ref<Access[]>()
    const messages = ref<Record<string, MessageDto[]>>({})

    const familyAccesses = ref<Record<string, Access[]>>({})

    function loadAccesses(newAccesses: Access[]) {
        accesses.value = newAccesses
    }

    function loadRoles(familyId: string, newRoles: Role[]) {
        roles.value[familyId] = newRoles.map(role => ref(role))
    }

    function can(familyId: string, permission: string) {
        const profile = profiles.value[familyId]
        if (profile?.member.id && profile.member.id === profile.family.createdBy) return true
        return familyAccesses.value[familyId]?.some(access => access.accessName === permission)
            || false
    }

    function removeFamily(familyId: string) {
        delete families.value[familyId]
        delete profiles.value[familyId]
        delete roles.value[familyId]
        delete members.value[familyId]
        invalidateTasks(familyId)
        delete familyAccesses.value[familyId]
        delete messages.value[familyId]
        if (activeFamilyTab.value === familyId) {
            activeFamilyTab.value = Object.keys(families.value)[0]
            editTask.value = null
            createInvitation.value = undefined
        }
    }

    function reset() {
        pending.clear()
        for (const id of Object.keys(families.value)) removeFamily(id)
        activeFamilyTab.value = undefined
        familiesLoaded.value = false
        membersInfo.value = {}
    }

    function loadMembers(familyMembers: FamilyMember[]) {
        if (familyMembers.length > 0) {
            const firstMember = familyMembers[0]
            if (firstMember?.family?.id) {
                members.value[firstMember.family.id] = familyMembers.map(member => ref(member))
                familyMembers.forEach(familyMember => {
                    if (familyMember?.member?.id && familyMember?.member?.personalInfo) {
                        membersInfo.value[familyMember.member.id] = familyMember.member.personalInfo
                    }
                })
            }
        }
    }

    function addFamily(familyMember: FamilyMember) {
        if(familyMember && familyMember.family && familyMember.family.id) {
            families.value[familyMember.family.id] = familyMember.family
            profiles.value[familyMember.family.id] = familyMember
        }
    }

    function updateMemberProfile(member: Member) {
        if (member.personalInfo) membersInfo.value[member.id] = member.personalInfo
        for (const membership of Object.values(profiles.value)) {
            if (membership.member.id === member.id) membership.member = member
        }
        for (const familyMembers of Object.values(members.value)) {
            const membership = familyMembers.find(entry => entry.value.member.id === member.id)
            if (membership) membership.value.member = member
        }
    }

    function invalidateTasks(familyId: string) {
        delete tasks.value[familyId]
        taskRequests.delete(familyId + ':active')
        taskRequests.delete(familyId + ':checked')
        pending.delete('tasks:' + familyId + ':active')
        pending.delete('tasks:' + familyId + ':checked')
    }

    function fetchOnce(key: string, fetch: () => Promise<void>): Promise<void> {
        const existing = pending.get(key)
        if (existing) return existing
        const request = fetch().finally(() => {
            if (pending.get(key) === request) pending.delete(key)
        })
        pending.set(key, request)
        return request
    }

    async function fetchFamilyAccesses(familyId: string, force = false) {
        if (!force && familyAccesses.value[familyId] !== undefined) return
        await fetchOnce('accesses:' + familyId, async () => {
            const { body } = await apiService.get<Access[]>(`family/${familyId}/accesses`)
            if (families.value[familyId]) familyAccesses.value[familyId] = body
        })
    }

    async function fetchMembers(familyId: string, force = false) {
        if (!can(familyId, 'SHOW_MEMBERS') || (!force && members.value[familyId] !== undefined)) return
        await fetchOnce('members:' + familyId, async () => {
            const { body } = await apiService.get<FamilyMember[]>(`family/${familyId}/members`)
            if (!families.value[familyId]) return
            loadMembers(body)
            if (!body.length) members.value[familyId] = []
            const membership = profiles.value[familyId]
            if (membership && body[0]) {
                families.value[familyId] = body[0].family
                membership.family = body[0].family
            }
        })
    }

    async function fetchRoles(familyId: string, force = false) {
        if (!can(familyId, 'SHOW_ROLES') || (!force && roles.value[familyId] !== undefined)) return
        await fetchOnce('roles:' + familyId, async () => {
            const { body } = await apiService.get<Role[]>(`role/${familyId}`)
            if (families.value[familyId]) loadRoles(familyId, body)
        })
    }

    async function fetchTasks(familyId: string, view: TaskView, force = false) {
        if (!can(familyId, 'SHOW_TASKS') || (!force && tasks.value[familyId]?.[view] !== undefined)) return
        const key = familyId + ':' + view
        await fetchOnce('tasks:' + key, async () => {
            const request = Symbol()
            taskRequests.set(key, request)
            const endpoint = view === 'checked' ? `task/${familyId}?checked=true` : `task/${familyId}/active`
            try {
                const { body } = await apiService.get<Task[]>(endpoint)
                if (taskRequests.get(key) === request && families.value[familyId]) {
                    (tasks.value[familyId] ??= {})[view] = body
                }
            } finally {
                if (taskRequests.get(key) === request) taskRequests.delete(key)
            }
        })
    }

    function loadFamilies(familyMembers: FamilyMember[]) {
        familyMembers.forEach(profile => {
            profiles.value[profile.family.id] = profile
            families.value[profile.family.id] = profile.family
        })
        familiesLoaded.value = true
    }

    function addMessage(familyId: string, message: MessageDto) {
        if (!messages.value[familyId]) {
            messages.value[familyId] = []
        }
        if (messages.value[familyId].some(m => m.messageId === message.messageId)) {
            return
        }
        messages.value[familyId].push(message)
    }

    function updateMessage(familyId: string, messageId: string, content: string) {
        const familyMessages = messages.value[familyId]
        if (familyMessages) {
            const msg = familyMessages.find(m => m.messageId === messageId)
            if (msg) {
                msg.content = content
                msg.updatedAt = new Date().toISOString()
            }
        }
    }

    function removeMessage(familyId: string, messageId: string) {
        const familyMessages = messages.value[familyId]
        if (familyMessages) {
            const index = familyMessages.findIndex(m => m.messageId === messageId)
            if (index !== -1) familyMessages.splice(index, 1)
        }
    }

    function setReactions(familyId: string, messageId: string, reactions: MessageDto['reactions']) {
        const familyMessages = messages.value[familyId]
        if (familyMessages) {
            const msg = familyMessages.find(m => m.messageId === messageId)
            if (msg) {
                msg.reactions = reactions
            }
        }
    }

    function loadMessages(familyId: string, newMessages: MessageDto[]) {
        messages.value[familyId] = newMessages
    }

    function prependMessages(familyId: string, newMessages: MessageDto[]) {
        const existing = new Set((messages.value[familyId] || []).map(m => m.messageId))
        const fresh = newMessages.filter(m => !existing.has(m.messageId))
        if (fresh.length) {
            messages.value[familyId] = [...fresh, ...(messages.value[familyId] || [])]
        }
    }

    function setReads(familyId: string, messageId: string, reads: MessageDto['reads']) {
        const familyMessages = messages.value[familyId]
        if (familyMessages) {
            const msg = familyMessages.find(m => m.messageId === messageId)
            if (msg) {
                msg.reads = reads
            }
        }
    }

    return {
        families,
        profiles,
        familiesLoaded,
        members,
        roles,
        tasks,
        editTask,
        activeFamilyTab,
        messages,
        loadMembers,
        accesses,
        loadFamilies,
        addFamily,
        fetchFamilyAccesses,
        fetchMembers,
        fetchRoles,
        fetchTasks,
        invalidateTasks,
        updateMemberProfile,
        familyAccesses,
        can,
        removeFamily,
        reset,
        loadAccesses,
        createInvitation,
        loadRoles,
        loadMessages,
        addMessage,
        prependMessages,
        updateMessage,
        setReactions,
        setReads,
        removeMessage,
        membersInfo
    }
})

export default useFamilyStore