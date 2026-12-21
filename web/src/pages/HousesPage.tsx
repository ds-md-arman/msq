import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { HouseFormModal } from '../components/forms/HouseFormModal'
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
import { setHouseActive } from '../data/houses'
import { useAreas } from '../data/use-areas'
import { useHouses } from '../data/use-houses'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import type { House } from '../types/entities'

type StatusFilter = 'all' | 'active' | 'inactive'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function HousesPage() {
  const { t } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const canManage = role === 'admin' && !isPreview
  const {
    areas,
    status: areasStatus,
    reload: reloadAreas,
  } = useAreas(!isPreview)
  const [areaFilter, setAreaFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<House | null>(null)
  const [confirmHouse, setConfirmHouse] = useState<House | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const assignedIds = useMemo(() => areas.map((area) => area.id), [areas])
  const houseScope = useMemo(() => {
    if (areaFilter !== 'all') return [areaFilter]
    return role === 'admin' ? undefined : assignedIds
  }, [areaFilter, role, assignedIds])
  const {
    houses,
    status: housesStatus,
    reload: reloadHouses,
  } = useHouses(houseScope, !isPreview && areasStatus === 'ready')

  const areaNames = useMemo(
    () => new Map(areas.map((area) => [area.id, area.name])),
    [areas],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return houses.filter((house) => {
      if (statusFilter === 'active' && !house.active) return false
      if (statusFilter === 'inactive' && house.active) return false
      if (!query) return true
      return (
        house.houseCode.toLowerCase().includes(query) ||
        (house.address ?? '').toLowerCase().includes(query)
      )
    })
  }, [houses, search, statusFilter])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
    setNotice(null)
  }

  function openEdit(house: House) {
    setEditing(house)
    setFormOpen(true)
    setNotice(null)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reloadHouses()
    setNotice({ tone: 'success', message: t('common.saved') })
  }

  function handleAreaFilter(value: string) {
    setAreaFilter(value)
    reloadHouses()
  }

  async function changeActive(house: House, next: boolean) {
    setBusyId(house.id)
    setNotice(null)
    try {
      await setHouseActive(house.id, next)
      reloadHouses()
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

  async function handleToggle(house: House, next: boolean) {
    if (!next) {
      setConfirmHouse(house)
      return
    }
    await changeActive(house, true)
  }

  async function confirmDeactivate() {
    if (!confirmHouse) return
    await changeActive(confirmHouse, false)
    setConfirmHouse(null)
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
    if (areasStatus === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reloadAreas}
        />
      )
    }
    if (areasStatus === 'loading') {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }
    if (role === 'collector' && areas.length === 0) {
      return (
        <EmptyState
          title={t('state.noAreas.title')}
          description={t('state.noAreas.description')}
        />
      )
    }
    if (housesStatus === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reloadHouses}
        />
      )
    }
    if (housesStatus === 'loading') {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }
    if (houses.length === 0) {
      return (
        <EmptyState
          title={t('houses.emptyTitle')}
          description={t('houses.emptyDescription')}
          action={
            canManage ? (
              <Button size="sm" onClick={openCreate}>
                {t('houses.new')}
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
        {filtered.map((house) => (
          <li
            key={house.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium text-slate-900">
                  {house.houseCode}
                </p>
                <Badge tone={house.active ? 'brand' : 'slate'}>
                  {house.active ? t('common.active') : t('common.inactive')}
                </Badge>
                <Badge tone="slate">
                  {areaNames.get(house.areaId) ?? t('common.none')}
                </Badge>
              </div>
              {house.address ? (
                <p className="text-sm text-slate-500">{house.address}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/families?houseId=${encodeURIComponent(house.id)}`}
                className="inline-flex h-9 items-center rounded-lg bg-white px-3 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50"
              >
                {t('houses.viewFamilies')}
              </Link>
              {canManage ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEdit(house)}
                >
                  {t('common.edit')}
                </Button>
              ) : null}
              {canManage ? (
                <Switch
                  checked={house.active}
                  onChange={(next) => void handleToggle(house, next)}
                  label={t('common.status')}
                  disabled={busyId === house.id}
                />
              ) : null}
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
        title={t('houses.title')}
        subtitle={t('houses.subtitle')}
        actions={
          canManage ? (
            <Button onClick={openCreate}>{t('houses.new')}</Button>
          ) : undefined
        }
      />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('houses.searchPlaceholder')}
            ariaLabel={t('common.search')}
            className="sm:max-w-xs"
          />
          <Select
            aria-label={t('filters.area')}
            value={areaFilter}
            onChange={(event) => handleAreaFilter(event.target.value)}
            className="sm:w-48"
          >
            <option value="all">{t('filters.allAreas')}</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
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

      <HouseFormModal
        open={formOpen}
        house={editing}
        areas={areas}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(confirmHouse)}
        title={t('houses.confirmDeactivateTitle')}
        description={t('houses.confirmDeactivateDescription')}
        confirmLabel={t('common.deactivate')}
        cancelLabel={t('common.cancel')}
        loading={busyId === confirmHouse?.id}
        onClose={() => {
          if (!busyId) setConfirmHouse(null)
        }}
        onConfirm={() => void confirmDeactivate()}
      />
    </div>
  )
}
