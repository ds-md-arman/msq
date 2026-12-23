import { useCallback, useEffect, useState } from 'react'
import type { Notice } from '../types/entities'
import { listNotices } from './notices'

export type LoadStatus = 'loading' | 'ready' | 'error'

export function useNotices(enabled = true, limitCount = 50) {
  const [notices, setNotices] = useState<Notice[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true
    listNotices(limitCount)
      .then((result) => {
        if (!active) return
        setNotices(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [enabled, limitCount, version])

  return { notices, status, reload }
}
