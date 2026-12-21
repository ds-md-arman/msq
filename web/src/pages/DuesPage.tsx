import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CircleDollarSign, HandCoins, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { GenerateDuesModal } from '../components/forms/GenerateDuesModal'
import {
  RecordCollectionModal,
  type CollectionTarget,
} from '../components/forms/RecordCollectionModal'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { StatCard } from '../components/StatCard'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Input } from '../components/ui/Input'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import type { GenerateDuesResult } from '../data/dues'
import type { RecordCollectionResult } from '../data/payments'
import { useAreas } from '../data/use-areas'
import { useContributionTypes } from '../data/use-contribution-types'
import { useDues } from '../data/use-dues'
import { useFamilies } from '../data/use-families'
import { useHouses } from '../data/use-houses'
import { isValidPeriod, sumDues } from '../lib/dues'
import { formatMoney } from '../lib/money'
import type { Due, DueStatus } from '../types/entities'

type StatusFilter = 'all' | DueStatus

interface Notice {
  tone: 'success' | 'error'
  message: string
}

function dueTone(status: DueStatus): 'brand' | 'warning' | 'danger' {
  if (status === 'paid') return 'brand'
  if (status === 'partial') return 'warning'
  return 'danger'
}

export function DuesPage() {
  const { t, i18n } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const canManage = role === 'admin' && !isPreview
  const canCollect = !isPreview

  const {
    areas,
    status: areasStatus,
    reload: reloadAreas,
  } = useAreas(!isPreview)
  const assignedIds = useMemo(() => areas.map((area) => area.id), [areas])
  const scope = useMemo(
    () => (role === 'admin' ? undefined : assignedIds),
    [role, assignedIds],
  )
  const dataEnabled = !isPreview && areasStatus === 'ready'

  const {
    houses,
    status: housesStatus,
    reload: reloadHouses,
  } = useHouses(scope, dataEnabled)
  const {
    families,
    status: familiesStatus,
    reload: reloadFamilies,
  } = useFamilies(scope, dataEnabled)
  const {
    types,
    status: typesStatus,
    reload: reloadTypes,
  } = useContributionTypes(!isPreview)

  const [period, setPeriod] = useState(() => format(new Date(), 'yyyy-MM'))
  const [areaFilter, setAreaFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [generateOpen, setGenerateOpen] = useState(false)
  const [collectTarget, setCollectTarget] = useState<CollectionTarget | null>(
    null,
  )
  const [notice, setNotice] = useState<Notice | null>(null)

  const {
    dues,
    status: duesStatus,
    reload: reloadDues,
  } = useDues(period, scope, dataEnabled)

  const areaNames = useMemo(
    () => new Map(areas.map((area) => [area.id, area.name])),
    [areas],
  )
  const houseById = useMemo(
    () => new Map(houses.map((house) => [house.id, house])),
    [houses],
  )
  const familyById = useMemo(
    () => new Map(families.map((family) => [family.id, family])),
    [families],
  )
  const typeById = useMemo(
    () => new Map(types.map((type) => [type.id, type])),
    [types],
  )

  const areaFiltered = useMemo(
    () =>
      areaFilter === 'all'
        ? dues
        : dues.filter((due) => due.areaId === areaFilter),
    [dues, areaFilter],
  )
  const totals = useMemo(() => sumDues(areaFiltered), [areaFiltered])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const matches = areaFiltered.filter((due) => {
      if (statusFilter !== 'all' && due.status !== statusFilter) return false
      if (!query) return true
      const family = familyById.get(due.familyId)
      const house = houseById.get(due.houseId)
      const type = typeById.get(due.contributionTypeId)
      return (
        (family?.familyName.toLowerCase().includes(query) ?? false) ||
        (house?.houseCode.toLowerCase().includes(query) ?? false) ||
        (type?.name.toLowerCase().includes(query) ?? false)
      )
    })
    return [...matches].sort((a, b) => {
      const familyA = familyById.get(a.familyId)?.familyName ?? ''
      const familyB = familyById.get(b.familyId)?.familyName ?? ''
      const byFamily = familyA.localeCompare(familyB)
      if (byFamily !== 0) return byFamily
      const typeA = typeById.get(a.contributionTypeId)?.name ?? ''
      const typeB = typeById.get(b.contributionTypeId)?.name ?? ''
      return typeA.localeCompare(typeB)
    })
  }, [areaFiltered, statusFilter, search, familyById, houseById, typeById])

  const generationReady =
    canManage &&
    areasStatus === 'ready' &&
    familiesStatus === 'ready' &&
    typesStatus === 'ready' &&
    isValidPeriod(period)
  const showSummary =
    !isPreview &&
    duesStatus === 'ready' &&
    isValidPeriod(period) &&
    (role === 'admin' || areas.length > 0)

  function openGenerate() {
    setGenerateOpen(true)
    setNotice(null)
  }

  function handleGenerated(result: GenerateDuesResult) {
    setGenerateOpen(false)
    reloadDues()
    setNotice({
      tone: 'success',
      message: t('dues.generated', {
        created: result.created,
        skipped: result.skipped,
      }),
    })
  }

  function handleRecorded(result: RecordCollectionResult) {
    setCollectTarget(null)
    reloadDues()
    setNotice({
      tone: 'success',
      message:
        result.syncStatus === 'pending'
          ? t('payments.savedOffline', { receipt: result.receiptId })
          : t('payments.recorded', { receipt: result.receiptId }),
    })
  }

  function dueLocation(due: Due): string {
    const house = houseById.get(due.houseId)
    const areaName = areaNames.get(due.areaId)
    if (house) {
      return areaName ? `${house.houseCode} - ${areaName}` : house.houseCode
    }
    return areaName ?? t('common.none')
  }

  function openCollect(due: Due) {
    const family = familyById.get(due.familyId)
    const type = typeById.get(due.contributionTypeId)
    if (!type) {
      setNotice({ tone: 'error', message: t('errors.generic') })
      return
    }
    setCollectTarget({
      familyId: due.familyId,
      houseId: due.houseId,
      areaId: due.areaId,
      familyName: family?.familyName ?? t('common.none'),
      houseLabel: dueLocation(due),
      contributionTypeId: type.id,
      typeName: type.name,
      period: due.period,
      expectedAmount: due.balance,
    })
    setNotice(null)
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
    if (!period) {
      return (
        <EmptyState
          title={t('dues.noPeriodTitle')}
          description={t('dues.noPeriodDescription')}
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
    if (
      duesStatus === 'error' ||
      familiesStatus === 'error' ||
      housesStatus === 'error' ||
      typesStatus === 'error'
    ) {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={() => {
            reloadDues()
            reloadFamilies()
            reloadHouses()
            reloadTypes()
          }}
        />
      )
    }
    if (
      duesStatus === 'loading' ||
      familiesStatus === 'loading' ||
      housesStatus === 'loading' ||
      typesStatus === 'loading'
    ) {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }
    if (dues.length === 0) {
      return (
        <EmptyState
          title={t('dues.emptyTitle')}
          description={t('dues.emptyDescription')}
          action={
            canManage ? (
              <Button
                size="sm"
                onClick={openGenerate}
                disabled={!generationReady}
              >
                {t('dues.generate')}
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
        {filtered.map((due) => {
          const family = familyById.get(due.familyId)
          const house = houseById.get(due.houseId)
          const type = typeById.get(due.contributionTypeId)
          const areaName = areaNames.get(due.areaId)
          const location = house
            ? areaName
              ? `${house.houseCode} - ${areaName}`
              : house.houseCode
            : (areaName ?? t('common.none'))
          return (
            <li
              key={due.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-slate-900">
                    {family?.familyName ?? t('common.none')}
                  </p>
                  <Badge tone={dueTone(due.status)}>
                    {t(`dues.status.${due.status}`)}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500">
                  {location}
                  {type ? ` · ${type.name}` : ''}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <div className="grid grid-cols-3 gap-3 text-right sm:w-72">
                  <div>
                    <p className="text-xs text-slate-500">
                      {t('dues.expected')}
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {formatMoney(due.expectedAmount, i18n.language)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">{t('dues.paid')}</p>
                    <p className="text-sm font-medium text-slate-900">
                      {formatMoney(due.paidAmount, i18n.language)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">
                      {t('dues.balance')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatMoney(due.balance, i18n.language)}
                    </p>
                  </div>
                </div>
                {canCollect && due.paidAmount === 0 && due.balance > 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openCollect(due)}
                  >
                    {t('payments.collect')}
                  </Button>
                ) : null}
              </div>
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
        title={t('dues.title')}
        subtitle={t('dues.subtitle')}
        actions={
          canManage ? (
            <Button onClick={openGenerate} disabled={!generationReady}>
              {t('dues.generate')}
            </Button>
          ) : undefined
        }
      />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      {showSummary ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t('dues.summary.expected')}
            value={formatMoney(totals.expected, i18n.language)}
            icon={CircleDollarSign}
          />
          <StatCard
            label={t('dues.summary.collected')}
            value={formatMoney(totals.paid, i18n.language)}
            icon={HandCoins}
          />
          <StatCard
            label={t('dues.summary.outstanding')}
            value={formatMoney(totals.outstanding, i18n.language)}
            icon={Wallet}
          />
        </div>
      ) : null}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Input
            type="month"
            aria-label={t('dues.period')}
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="sm:w-44"
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('dues.searchPlaceholder')}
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
            aria-label={t('filters.status')}
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="sm:w-44"
          >
            <option value="all">{t('filters.allStatus')}</option>
            <option value="unpaid">{t('dues.status.unpaid')}</option>
            <option value="partial">{t('dues.status.partial')}</option>
            <option value="paid">{t('dues.status.paid')}</option>
          </Select>
        </div>
        {renderContent()}
      </Card>

      <GenerateDuesModal
        open={generateOpen}
        families={families}
        types={types}
        defaultPeriod={period}
        onClose={() => setGenerateOpen(false)}
        onGenerated={handleGenerated}
      />
      <RecordCollectionModal
        open={Boolean(collectTarget)}
        target={collectTarget}
        onClose={() => setCollectTarget(null)}
        onRecorded={handleRecorded}
      />
    </div>
  )
}
