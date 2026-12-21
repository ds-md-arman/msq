import { useCallback, useEffect, useState } from 'react'
import type { FinancialEntry } from '../types/entities'
import { listFinancialEntries } from './financial-entries'
import type { LoadStatus } from './use-areas'

export function useFinancialEntries(enabled = true) {
  const [entries, setEntries] = useState<FinancialEntry[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((v) => v + 1)
  }, [])
  useEffect(() => {
    if (!enabled) return
    let active = true
    listFinancialEntries()
      .then((result) => { if (active) { setEntries(result); setStatus('ready') } })
      .catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [enabled, version])
  return { entries, status, reload }
}
