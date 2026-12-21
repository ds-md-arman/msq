import { FirebaseError } from 'firebase/app'

type Translate = (key: string) => string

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
