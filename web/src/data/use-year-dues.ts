import { useCallback, useEffect, useState } from 'react'
import { isValidYear } from '../lib/dues'
import type { Due } from '../types/entities'
import { listDues } from './dues'
import type { LoadStatus } from './use-areas'

export function useYearDues(
  year: string,
  areaIds: string[] | undefined,
  enabled = true,
) {
  const [dues, setDues] = useState<Due[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled || !isValidYear(year)) return
    let active = true
    listDues({ year, areaIds })
      .then((result) => {
        if (!active) return
        setDues(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [areaIds, enabled, version, year])

  return { dues, status, reload }
}
