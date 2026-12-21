import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import type { Role, UserProfile } from '../types/roles'

export type AuthStatus =
  | 'loading'
  | 'signedOut'
  | 'signedIn'
  | 'noProfile'
  | 'inactive'

export interface AuthContextValue {
  firebaseUser: User | null
  profile: UserProfile | null
  role: Role | null
  status: AuthStatus
  previewRole: Role | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  setPreviewRole: (role: Role | null) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function useIsPreview(): boolean {
  const { previewRole, firebaseUser } = useAuth()
  return previewRole !== null && firebaseUser === null
}
