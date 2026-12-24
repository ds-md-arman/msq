import { useCallback, useEffect, useState } from 'react'
import type { Fund } from '../types/entities'
import { listFunds } from './funds'

export type LoadStatus = 'loading' | 'ready' | 'error'

export function useFunds(enabled = true) {
  const [funds, setFunds] = useState<Fund[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true
    listFunds()
      .then((result) => {
        if (!active) return
        setFunds(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [enabled, version])

  return { funds, status, reload }
}
