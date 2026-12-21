import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { AssignCollectorsModal } from '../components/forms/AssignCollectorsModal'
import { AreaFormModal } from '../components/forms/AreaFormModal'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { Switch } from '../components/ui/Switch'
import { setAreaActive } from '../data/areas'
import { useAreas } from '../data/use-areas'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import type { Area } from '../types/entities'

type StatusFilter = 'all' | 'active' | 'inactive'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function AreasPage() {
  const { t } = useTranslation()
  const isPreview = useIsPreview()
  const canManage = !isPreview
  const { areas, status, reload } = useAreas(!isPreview)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Area | null>(null)
  const [assignArea, setAssignArea] = useState<Area | null>(null)
  const [confirmArea, setConfirmArea] = useState<Area | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return areas.filter((area) => {
      if (statusFilter === 'active' && !area.active) return false
      if (statusFilter === 'inactive' && area.active) return false
      if (!query) return true
      return (
        area.name.toLowerCase().includes(query) ||
        (area.description ?? '').toLowerCase().includes(query)
      )
    })
  }, [areas, search, statusFilter])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
    setNotice(null)
  }

  function openEdit(area: Area) {
    setEditing(area)
    setFormOpen(true)
    setNotice(null)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reload()
    setNotice({ tone: 'success', message: t('common.saved') })
  }

  function handleAssigned() {
    setAssignArea(null)
    setNotice({ tone: 'success', message: t('common.assigned') })
  }

  async function changeActive(area: Area, next: boolean) {
    setBusyId(area.id)
    setNotice(null)
    try {
      await setAreaActive(area.id, next)
      reload()
      setNotice({
        tone: 'success',
        message: t(next ? 'common.activated' : 'common.deactivated'),
      })
    } catch (error) {
      setNotice({ tone: 'error', message: firestoreErrorMessage(error, t) })
    } finally {
      setBusyId(null)
    }
  }

  async function handleToggle(area: Area, next: boolean) {
    if (!next) {
      setConfirmArea(area)
      return
    }
    await changeActive(area, true)
  }

  async function confirmDeactivate() {
    if (!confirmArea) return
    await changeActive(confirmArea, false)
    setConfirmArea(null)
  }

  function renderContent() {
    if (isPreview) {
      return (
        <EmptyState
          title={t('state.preview.title')}
          description={t('state.preview.description')}
        />
      )
    }
    if (status === 'loading') {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }
    if (status === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      )
    }
    if (areas.length === 0) {
      return (
        <EmptyState
          title={t('areas.emptyTitle')}
          description={t('areas.emptyDescription')}
          action={
            canManage ? (
              <Button size="sm" onClick={openCreate}>
                {t('areas.new')}
              </Button>
            ) : undefined
          }
        />
      )
    }
    if (filtered.length === 0) {
      return (
        <EmptyState
          title={t('state.empty.title')}
          description={t('state.empty.description')}
        />
      )
    }
    return (
      <ul className="divide-y divide-slate-100">
        {filtered.map((area) => (
          <li
            key={area.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium text-slate-900">
                  {area.name}
                </p>
                <Badge tone={area.active ? 'brand' : 'slate'}>
                  {area.active ? t('common.active') : t('common.inactive')}
                </Badge>
              </div>
              {area.description ? (
                <p className="text-sm text-slate-500">{area.description}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openEdit(area)}
              >
                {t('common.edit')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setAssignArea(area)
                  setNotice(null)
                }}
              >
                {t('common.assign')}
              </Button>
              <Switch
                checked={area.active}
                onChange={(next) => void handleToggle(area, next)}
                label={t('common.status')}
                disabled={busyId === area.id}
              />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-6">
      <PreviewNotice />
      <PageHeader
        title={t('areas.title')}
        subtitle={t('areas.subtitle')}
        actions={
          canManage ? (
            <Button onClick={openCreate}>{t('areas.new')}</Button>
          ) : undefined
        }
      />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('areas.searchPlaceholder')}
            ariaLabel={t('common.search')}
            className="sm:max-w-xs"
          />
          <Select
            aria-label={t('filters.status')}
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="sm:w-44"
          >
            <option value="all">{t('filters.allStatus')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
          </Select>
        </div>
        {renderContent()}
      </Card>

      <AreaFormModal
        open={formOpen}
        area={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />

      {assignArea ? (
        <AssignCollectorsModal
          area={assignArea}
          onClose={() => setAssignArea(null)}
          onSaved={handleAssigned}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmArea)}
        title={t('areas.confirmDeactivateTitle')}
        description={t('areas.confirmDeactivateDescription')}
        confirmLabel={t('common.deactivate')}
        cancelLabel={t('common.cancel')}
        loading={busyId === confirmArea?.id}
        onClose={() => {
          if (!busyId) setConfirmArea(null)
        }}
        onConfirm={() => void confirmDeactivate()}
      />
    </div>
  )
}
