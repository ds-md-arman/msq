import { useCallback, useEffect, useMemo, useState } from 'react'
import { listPayments } from './payments'
import type { LoadStatus } from './use-areas'
import type { Payment } from '../types/entities'
import { listQueuedPayments } from '../lib/offline-queue'

export function usePayments(
  areaIds: string[] | undefined,
  enabled = true,
  limitCount?: number | null,
) {
  const [payments, setPayments] = useState<Payment[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true

    listPayments({ areaIds, limitCount })
      .then((result) => {
        if (!active) return
        setPayments(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [areaIds, enabled, limitCount, version])

  return { payments, status, reload }
}

export function useQueuedPayments(uid: string | undefined) {
  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick((n) => n + 1), [])
  const queued = useMemo(() => {
    void tick
    if (!uid) return []
    try {
      return listQueuedPayments(uid)
    } catch {
      return []
    }
  }, [uid, tick])
  return { queued, refresh }
}
