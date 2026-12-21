import { useCallback, useEffect, useState } from 'react'
import type { Family } from '../types/entities'
import { listFamilies } from './families'
import type { LoadStatus } from './use-areas'

export function useFamilies(areaIds: string[] | undefined, enabled = true) {
  const [families, setFamilies] = useState<Family[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true

    listFamilies(areaIds === undefined ? {} : { areaIds })
      .then((result) => {
        if (!active) return
        setFamilies(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [areaIds, enabled, version])

  return { families, status, reload }
}
