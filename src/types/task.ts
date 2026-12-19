import type { Member } from './family'

export interface TaskParticipant extends Member {
  addedAt: string
}

export interface Task {
  id: string
  taskName: string
  description: string | null
  createdBy: TaskParticipant
  issuedTo: TaskParticipant
  createdDate: string
  dueDate: string
  isMarked: boolean | null
  isChecked: boolean | null
}
