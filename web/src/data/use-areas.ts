import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import type { Area } from '../types/entities'
import { getAreasByIds, listAreas } from './areas'

export type LoadStatus = 'loading' | 'ready' | 'error'

export function useAreas(enabled = true) {
  const { role, profile } = useAuth()
  const [areas, setAreas] = useState<Area[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true

    const request =
      role === 'admin'
        ? listAreas()
        : getAreasByIds(profile?.assignedAreaIds ?? [])

    request
      .then((result) => {
        if (!active) return
        setAreas(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [enabled, role, profile, version])

  return { areas, status, reload }
}
