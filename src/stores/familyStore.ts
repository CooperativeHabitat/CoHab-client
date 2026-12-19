import { defineStore } from 'pinia'
import {type Ref, ref} from 'vue'
import type {CreateInvitation, Family, FamilyMember, Role, Access, Member, PersonalInfo} from "@/types/family.ts"
import type {Task} from "@/types/task.ts"
import type { MessageDto } from '@/types/chat'
import type { ReactiveSocket } from 'rsocket-types'

const useFamilyStore = defineStore('family', () => {
    const families = ref<Record<string, Family>>({})
    const profiles = ref<Record<string, FamilyMember>>({})
    const roles = ref<Record<string, Ref<Role>[]>>({})
    const familiesLoaded = ref<boolean>(false)
    const members = ref<Record<string, Ref<FamilyMember>[]>>({'add':[]})
    const membersInfo = ref<Record<string, PersonalInfo>>({})
    const tasks = ref<Record<string, Ref<Task>[]>>({})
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
        delete tasks.value[familyId]
        delete familyAccesses.value[familyId]
        delete messages.value[familyId]
        if (activeFamilyTab.value === familyId) {
            activeFamilyTab.value = Object.keys(families.value)[0]
            editTask.value = null
            createInvitation.value = undefined
        }
    }

    function reset() {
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

    function loadTasks(loadedTasks: Task[], familyId: string) {
        tasks.value[familyId] = loadedTasks.map(task => ref(task))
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
        loadTasks,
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