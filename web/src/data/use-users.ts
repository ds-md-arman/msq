import { useCallback, useEffect, useState } from 'react'
import type { CollectorUser } from '../types/entities'
import { listUsers } from './users'
import type { LoadStatus } from './use-areas'

export function useUsers(enabled = true) {
  const [users, setUsers] = useState<CollectorUser[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((v) => v + 1)
  }, [])
  useEffect(() => {
    if (!enabled) return
    let active = true
    listUsers()
      .then((result) => { if (active) { setUsers(result); setStatus('ready') } })
      .catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [enabled, version])
  return { users, status, reload }
}
