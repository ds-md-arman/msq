import { useCallback, useEffect, useState } from 'react'
import type { House } from '../types/entities'
import { listHouses } from './houses'
import type { LoadStatus } from './use-areas'

export function useHouses(areaIds: string[] | undefined, enabled = true) {
  const [houses, setHouses] = useState<House[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true

    listHouses(areaIds)
      .then((result) => {
        if (!active) return
        setHouses(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [areaIds, enabled, version])

  return { houses, status, reload }
}
