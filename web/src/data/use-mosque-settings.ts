import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_MOSQUE_SETTINGS, getMosqueSettings } from './mosque-settings'
import type { MosqueSettings } from '../types/entities'

export type LoadStatus = 'loading' | 'ready' | 'error'

export function useMosqueSettings(enabled = true) {
  const [settings, setSettings] = useState<MosqueSettings>(DEFAULT_MOSQUE_SETTINGS)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true
    getMosqueSettings()
      .then((result) => {
        if (!active) return
        setSettings(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [enabled, version])

  return { settings, status, reload }
}
