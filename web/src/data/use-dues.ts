import { useCallback, useEffect, useState } from 'react'
import { isValidPeriod } from '../lib/dues'
import type { Due } from '../types/entities'
import { listDues } from './dues'
import type { LoadStatus } from './use-areas'

export function useDues(
  period: string,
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
    if (!enabled || !isValidPeriod(period)) return
    let active = true

    listDues({ period, areaIds })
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
  }, [areaIds, enabled, period, version])

  return { dues, status, reload }
}
