import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { FamilyFormModal } from '../components/forms/FamilyFormModal'
import { HintCard } from '../components/HintCard'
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
import { setFamilyActive } from '../data/families'
import { useAreas } from '../data/use-areas'
import { useFamilies } from '../data/use-families'
import { useHouses } from '../data/use-houses'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import type { Family } from '../types/entities'

type StatusFilter = 'all' | 'active' | 'inactive'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function FamiliesPage() {
  const { t } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const canManage = role === 'admin' && !isPreview
  const {
    areas,
    status: areasStatus,
    reload: reloadAreas,
  } = useAreas(!isPreview)

  const assignedIds = useMemo(() => areas.map((area) => area.id), [areas])
  const houseScope = useMemo(
    () => (role === 'admin' ? undefined : assignedIds),
    [role, assignedIds],
  )
  const {
    houses,
    status: housesStatus,
    reload: reloadHouses,
  } = useHouses(houseScope, !isPreview && areasStatus === 'ready')

  const [searchParams, setSearchParams] = useSearchParams()
  const houseFilter = searchParams.get('houseId') ?? 'all'
  const [areaFilter, setAreaFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const {
    families,
    status: familiesStatus,
    reload: reloadFamilies,
  } = useFamilies(houseScope, !isPreview && areasStatus === 'ready')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Family | null>(null)
  const [confirmFamily, setConfirmFamily] = useState<Family | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const areaNames = useMemo(
    () => new Map(areas.map((area) => [area.id, area.name])),
    [areas],
  )
  const houseById = useMemo(
    () => new Map(houses.map((house) => [house.id, house])),
    [houses],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return families.filter((family) => {
      if (houseFilter !== 'all' && family.houseId !== houseFilter) return false
      if (areaFilter !== 'all' && family.areaId !== areaFilter) return false
      if (statusFilter === 'active' && !family.active) return false
      if (statusFilter === 'inactive' && family.active) return false
      if (!query) return true
      const house = houseById.get(family.houseId)
      return (
        family.familyName.toLowerCase().includes(query) ||
        (family.contactNumber ?? '').toLowerCase().includes(query) ||
        (house?.houseCode.toLowerCase().includes(query) ?? false)
      )
    })
  }, [families, houseFilter, areaFilter, statusFilter, search, houseById])

  const defaultHouseId =
    houseFilter !== 'all' && houses.some((house) => house.id === houseFilter)
      ? houseFilter
      : undefined

  function setHouseFilter(value: string) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value === 'all') {
          next.delete('houseId')
        } else {
          next.set('houseId', value)
        }
        return next
      },
      { replace: true },
    )
  }

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
    setNotice(null)
  }

  function openEdit(family: Family) {
    setEditing(family)
    setFormOpen(true)
    setNotice(null)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reloadFamilies()
    setNotice({ tone: 'success', message: t('common.saved') })
  }

  async function changeActive(family: Family, next: boolean) {
    setBusyId(family.id)
    setNotice(null)
    try {
      await setFamilyActive(family.id, next)
      reloadFamilies()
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

  async function handleToggle(family: Family, next: boolean) {
    if (!next) {
      setConfirmFamily(family)
      return
    }
    await changeActive(family, true)
  }

  async function confirmDeactivate() {
    if (!confirmFamily) return
    await changeActive(confirmFamily, false)
    setConfirmFamily(null)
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
    if (familiesStatus === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reloadFamilies}
        />
      )
    }
    if (familiesStatus === 'loading' || housesStatus === 'loading') {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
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
    if (families.length === 0) {
      return (
        <EmptyState
          title={t('families.emptyTitle')}
          description={t('families.emptyDescription')}
          action={
            canManage ? (
              <Button size="sm" onClick={openCreate}>
                {t('families.new')}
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
        {filtered.map((family) => {
          const house = houseById.get(family.houseId)
          const areaName = areaNames.get(family.areaId)
          const location = house
            ? areaName
              ? `${house.houseCode} - ${areaName}`
              : house.houseCode
            : (areaName ?? t('common.none'))
          return (
            <li
              key={family.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-slate-900">
                    {family.familyName}
                  </p>
                  <Badge tone={family.active ? 'brand' : 'slate'}>
                    {family.active ? t('common.active') : t('common.inactive')}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500">
                  {location}
                  {family.contactNumber ? ` · ${family.contactNumber}` : ''}
                </p>
              </div>
              {canManage ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openEdit(family)}
                  >
                    {t('common.edit')}
                  </Button>
                  <Switch
                    checked={family.active}
                    onChange={(next) => void handleToggle(family, next)}
                    label={t('common.status')}
                    disabled={busyId === family.id}
                  />
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="space-y-6">
      <PreviewNotice />
      <PageHeader
        title={t('families.title')}
        subtitle={t('families.subtitle')}
        actions={
          canManage ? (
            <Button onClick={openCreate}>{t('families.new')}</Button>
          ) : undefined
        }
      />
      <HintCard id="families" text={t('hint.families')} />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('families.searchPlaceholder')}
            ariaLabel={t('common.search')}
            className="sm:max-w-xs"
          />
          <Select
            aria-label={t('filters.area')}
            value={areaFilter}
            onChange={(event) => setAreaFilter(event.target.value)}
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
            aria-label={t('filters.house')}
            value={houseFilter}
            onChange={(event) => setHouseFilter(event.target.value)}
            className="sm:w-56"
          >
            <option value="all">{t('filters.allHouses')}</option>
            {houses.map((house) => {
              const areaName = areaNames.get(house.areaId)
              return (
                <option key={house.id} value={house.id}>
                  {areaName
                    ? `${house.houseCode} - ${areaName}`
                    : house.houseCode}
                </option>
              )
            })}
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

      <FamilyFormModal
        open={formOpen}
        family={editing}
        houses={houses}
        areas={areas}
        defaultHouseId={defaultHouseId}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(confirmFamily)}
        title={t('families.confirmDeactivateTitle')}
        description={t('families.confirmDeactivateDescription')}
        confirmLabel={t('common.deactivate')}
        cancelLabel={t('common.cancel')}
        loading={busyId === confirmFamily?.id}
        onClose={() => {
          if (!busyId) setConfirmFamily(null)
        }}
        onConfirm={() => void confirmDeactivate()}
      />
    </div>
  )
}
