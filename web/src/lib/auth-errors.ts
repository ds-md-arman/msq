import { FirebaseError } from 'firebase/app'

type Translate = (key: string) => string

export function authErrorMessage(error: unknown, t: Translate): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/invalid-email':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return t('auth.invalidCredentials')
      case 'auth/too-many-requests':
        return t('auth.tooManyRequests')
      default:
        return t('auth.genericError')
    }
  }
  return t('auth.genericError')
}
