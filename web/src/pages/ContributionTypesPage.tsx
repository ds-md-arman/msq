import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { ContributionTypeFormModal } from '../components/forms/ContributionTypeFormModal'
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
import { setContributionTypeActive } from '../data/contribution-types'
import { useContributionTypes } from '../data/use-contribution-types'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import { formatMoney } from '../lib/money'
import type { ContributionType } from '../types/entities'

type StatusFilter = 'all' | 'active' | 'inactive'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function ContributionTypesPage() {
  const { t, i18n } = useTranslation()
  const isPreview = useIsPreview()
  const canManage = !isPreview
  const { types, status, reload } = useContributionTypes(!isPreview)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ContributionType | null>(null)
  const [confirmType, setConfirmType] = useState<ContributionType | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return types.filter((type) => {
      if (statusFilter === 'active' && !type.active) return false
      if (statusFilter === 'inactive' && type.active) return false
      if (!query) return true
      return type.name.toLowerCase().includes(query)
    })
  }, [types, search, statusFilter])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
    setNotice(null)
  }

  function openEdit(type: ContributionType) {
    setEditing(type)
    setFormOpen(true)
    setNotice(null)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reload()
    setNotice({ tone: 'success', message: t('common.saved') })
  }

  async function changeActive(type: ContributionType, next: boolean) {
    setBusyId(type.id)
    setNotice(null)
    try {
      await setContributionTypeActive(type.id, next)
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

  async function handleToggle(type: ContributionType, next: boolean) {
    if (!next) {
      setConfirmType(type)
      return
    }
    await changeActive(type, true)
  }

  async function confirmDeactivate() {
    if (!confirmType) return
    await changeActive(confirmType, false)
    setConfirmType(null)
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
    if (types.length === 0) {
      return (
        <EmptyState
          title={t('contributionTypes.emptyTitle')}
          description={t('contributionTypes.emptyDescription')}
          action={
            canManage ? (
              <Button size="sm" onClick={openCreate}>
                {t('contributionTypes.new')}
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
        {filtered.map((type) => (
          <li
            key={type.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium text-slate-900">
                  {type.name}
                </p>
                <Badge tone={type.active ? 'brand' : 'slate'}>
                  {type.active ? t('common.active') : t('common.inactive')}
                </Badge>
                <Badge tone="slate">
                  {t('contributionTypes.frequency.monthly')}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                {formatMoney(type.defaultAmount, i18n.language)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openEdit(type)}
              >
                {t('common.edit')}
              </Button>
              <Switch
                checked={type.active}
                onChange={(next) => void handleToggle(type, next)}
                label={t('common.status')}
                disabled={busyId === type.id}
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
        title={t('contributionTypes.title')}
        subtitle={t('contributionTypes.subtitle')}
        actions={
          canManage ? (
            <Button onClick={openCreate}>{t('contributionTypes.new')}</Button>
          ) : undefined
        }
      />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('contributionTypes.searchPlaceholder')}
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

      <ContributionTypeFormModal
        open={formOpen}
        contributionType={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(confirmType)}
        title={t('contributionTypes.confirmDeactivateTitle')}
        description={t('contributionTypes.confirmDeactivateDescription')}
        confirmLabel={t('common.deactivate')}
        cancelLabel={t('common.cancel')}
        loading={busyId === confirmType?.id}
        onClose={() => {
          if (!busyId) setConfirmType(null)
        }}
        onConfirm={() => void confirmDeactivate()}
      />
    </div>
  )
}
