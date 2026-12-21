import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  listCollectors,
  saveAreaAssignments,
  type AreaAssignmentUpdate,
} from '../../data/users'
import type { LoadStatus } from '../../data/use-areas'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import type { Area, CollectorUser } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { ErrorState } from '../ui/ErrorState'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'

interface AssignCollectorsModalProps {
  area: Area
  onClose: () => void
  onSaved: () => void
}

export function AssignCollectorsModal({
  area,
  onClose,
  onSaved,
}: AssignCollectorsModalProps) {
  const { t } = useTranslation()
  const [collectors, setCollectors] = useState<CollectorUser[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true

    listCollectors()
      .then((result) => {
        if (!active) return
        setCollectors(result)
        setSelected(
          Object.fromEntries(
            result.map((collector) => [
              collector.uid,
              collector.assignedAreaIds.includes(area.id),
            ]),
          ),
        )
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [area.id, version])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function handleSave() {
    setSaving(true)
    setServerError(null)
    try {
      const updates = collectors
        .map((collector) => {
          const hasArea = collector.assignedAreaIds.includes(area.id)
          const shouldHaveArea = selected[collector.uid] ?? false
          if (hasArea === shouldHaveArea) return null
          const assignedAreaIds = shouldHaveArea
            ? [...collector.assignedAreaIds, area.id]
            : collector.assignedAreaIds.filter((id) => id !== area.id)
          return { uid: collector.uid, assignedAreaIds }
        })
        .filter((update): update is AreaAssignmentUpdate => update !== null)

      await saveAreaAssignments(updates)
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorMessage(error, t))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title={t('areas.assign.title')}
      description={t('areas.assign.description', { area: area.name })}
      size="md"
      dismissible={!saving}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={saving}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            loading={saving}
            disabled={status !== 'ready' || collectors.length === 0}
          >
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        {status === 'loading' ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : status === 'error' ? (
          <ErrorState
            title={t('state.error.title')}
            description={t('state.error.description')}
            retryLabel={t('common.retry')}
            onRetry={() => {
              setStatus('loading')
              setVersion((value) => value + 1)
            }}
          />
        ) : collectors.length === 0 ? (
          <EmptyState title={t('areas.assign.empty')} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {collectors.map((collector) => (
              <li key={collector.uid}>
                <label className="flex cursor-pointer items-center gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected[collector.uid] ?? false}
                    onChange={(event) =>
                      setSelected((previous) => ({
                        ...previous,
                        [collector.uid]: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">
                      {collector.displayName || collector.email}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {collector.email}
                    </span>
                  </span>
                  <Badge tone={collector.active ? 'brand' : 'slate'}>
                    {collector.active
                      ? t('common.active')
                      : t('common.inactive')}
                  </Badge>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
