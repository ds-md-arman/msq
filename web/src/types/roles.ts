export type Role = 'admin' | 'collector'

export interface UserProfile {
  uid: string
  displayName: string
  email: string
  role: Role
  assignedAreaIds: string[]
  active: boolean
  createdAt?: unknown
}
