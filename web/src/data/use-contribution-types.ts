import { useCallback, useEffect, useState } from 'react'
import type { ContributionType } from '../types/entities'
import { listContributionTypes } from './contribution-types'
import type { LoadStatus } from './use-areas'

export function useContributionTypes(enabled = true) {
  const [types, setTypes] = useState<ContributionType[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return
    let active = true

    listContributionTypes()
      .then((result) => {
        if (!active) return
        setTypes(result)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [enabled, version])

  return { types, status, reload }
}
