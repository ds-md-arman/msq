import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import type { Role, UserProfile } from '../types/roles'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from './auth-context'

const isDev = import.meta.env.DEV

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading')
  const [previewRole, setPreviewRole] = useState<Role | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user)
      if (!user) {
        setProfile(null)
        setAuthStatus('signedOut')
        return
      }

      try {
        const snapshot = await getDoc(doc(db, 'users', user.uid))
        if (!snapshot.exists()) {
          setProfile(null)
          setAuthStatus('noProfile')
          return
        }

        const data = snapshot.data() as Omit<UserProfile, 'uid'>
        if (data.active === false) {
          setProfile(null)
          setAuthStatus('inactive')
          return
        }

        setProfile({ uid: user.uid, ...data })
        setAuthStatus('signedIn')
      } catch {
        setProfile(null)
        setAuthStatus('noProfile')
      }
    })

    return unsubscribe
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signOut = useCallback(async () => {
    setPreviewRole(null)
    await firebaseSignOut(auth)
  }, [])

  const updatePreviewRole = useCallback((role: Role | null) => {
    if (isDev) {
      setPreviewRole(role)
    }
  }, [])

  const role = profile?.role ?? (isDev ? previewRole : null)
  const isPreview = isDev && firebaseUser === null && previewRole !== null
  const status: AuthStatus = isPreview ? 'signedIn' : authStatus

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      role,
      status,
      previewRole,
      signIn,
      signOut,
      setPreviewRole: updatePreviewRole,
    }),
    [
      firebaseUser,
      profile,
      role,
      status,
      previewRole,
      signIn,
      signOut,
      updatePreviewRole,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
