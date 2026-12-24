import { FirebaseError } from 'firebase/app'

type Translate = (key: string) => string

/** Like firestoreErrorMessage, but a permission error shows `hint` (what to check) instead. */
export function firestoreErrorWithHint(error: unknown, t: Translate, hint: string): string {
  if (error instanceof FirebaseError && error.code === 'permission-denied') return hint
  return firestoreErrorMessage(error, t)
}

export function firestoreErrorMessage(error: unknown, t: Translate): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'permission-denied':
        return t('errors.permissionDenied')
      case 'unavailable':
        return t('errors.offline')
      case 'failed-precondition':
        return t('errors.indexMissing')
      case 'not-found':
        return t('errors.notFound')
      default:
        return `${t('errors.generic')} (${error.code})`
    }
  }
  if (error instanceof Error && error.message) {
    return `${t('errors.generic')} (${error.message})`
  }
  return t('errors.generic')
}
