import { useEffect, useSyncExternalStore } from 'react'
import { CloudOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/auth-context'
import { useQueuedPayments } from '../data/use-payments'

function subscribe(callback: () => void): () => void {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
}

export function OfflineBanner() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const online = useOnlineStatus()
  const { queued, refresh } = useQueuedPayments(profile?.uid)

  useEffect(() => {
    const id = window.setInterval(refresh, 5000)
    return () => window.clearInterval(id)
  }, [refresh])

  if (online && queued.length === 0) return null

  return (
    <div
      role="status"
      className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 sm:px-6 lg:px-8"
    >
      <CloudOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        {online ? t('offline.syncing') : t('offline.message')}
        {queued.length > 0 ? ` ${t('offline.pending', { count: queued.length })}` : ''}
      </p>
    </div>
  )
}
