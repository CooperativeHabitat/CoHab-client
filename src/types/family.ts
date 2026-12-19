export interface Family{
    id: string,
    familyName: string,
    createdBy: string,
    memberCount: number
}

export interface Role{
    id: string,
    name: string,
    value: number,
    accessList: Access[],
    memberCount: number
}

export interface Access{
    accessName: string,
    description: string
}

export interface PersonalInfo{
    firstname: string | null,
    lastname: string | null,
    birthDate: string | null,
    email: string | null,
}

export interface Member{
    id: string,
    username: string,
    personalInfo: PersonalInfo | null
}

export interface FamilyMember{
    id: string,
    member: Member,
    family: Family,
    roles: Role[],
    addedAt: string
}

export interface CreateInvitation{
    familyId: string,
    numMembers: number,
    expiresAt: Date,
}

export interface Invitation{
    familyId: string,
    invitationCode: string,
    numMembers: number,
    expiresAt: Date,
}