import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CircleDollarSign, HandCoins, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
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
import { syncAllQueuedCollections, type RecordCollectionResult } from '../data/payments'
import { useAreas } from '../data/use-areas'
import { useContributionTypes } from '../data/use-contribution-types'
import { useDues } from '../data/use-dues'
import { useFamilies } from '../data/use-families'
import { useHouses } from '../data/use-houses'
import { useMosqueSettings } from '../data/use-mosque-settings'
import { usePayments, useQueuedPayments } from '../data/use-payments'
import { isValidPeriod, roundCurrency } from '../lib/dues'
import { formatMoney } from '../lib/money'
import { Capacitor } from '@capacitor/core'
import { buildReceiptText, openReceiptPrint, type ReceiptData } from '../lib/receipt'
import { shareText } from '../lib/share'
import { FinancialEntryFormModal } from '../components/forms/FinancialEntryFormModal'
import type { Due, Family, Payment } from '../types/entities'

type StatusFilter = 'all' | 'collected' | 'uncollected'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function CollectionsPage() {
  const { t, i18n } = useTranslation()
  const { role, profile } = useAuth()
  const isPreview = useIsPreview()
  const { settings: mosqueSettings } = useMosqueSettings(!isPreview)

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
  const [typeId, setTypeId] = useState('')
  const [collectTarget, setCollectTarget] = useState<CollectionTarget | null>(
    null,
  )
  const [notice, setNotice] = useState<Notice | null>(null)
  const [correctionPaymentId, setCorrectionPaymentId] = useState<string>('')

  const {
    dues,
    status: duesStatus,
    reload: reloadDues,
  } = useDues(period, scope, dataEnabled)
  const {
    payments,
    status: paymentsStatus,
    reload: reloadPayments,
  } = usePayments(scope, dataEnabled)
  const { queued, refresh: refreshQueued } = useQueuedPayments(profile?.uid)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    async function runSync() {
      if (!profile?.uid || typeof navigator === 'undefined' || !navigator.onLine) return
      try {
        await syncAllQueuedCollections(profile.uid)
        refreshQueued()
        reloadPayments()
        reloadDues()
      } catch {
        // individual failures are stored in queue
      }
    }
    void runSync()
    window.addEventListener('online', runSync)
    return () => window.removeEventListener('online', runSync)
  }, [profile?.uid, refreshQueued, reloadPayments, reloadDues])

  const activeTypes = useMemo(
    () => types.filter((type) => type.active),
    [types],
  )

  const selectedType = useMemo(
    () =>
      activeTypes.find((type) => type.id === typeId) ??
      activeTypes[0] ??
      null,
    [activeTypes, typeId],
  )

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
  const dueByFamily = useMemo(() => {
    const map = new Map<string, Due>()
    if (!selectedType) return map
    dues.forEach((due) => {
      if (due.contributionTypeId === selectedType.id) {
        map.set(due.familyId, due)
      }
    })
    return map
  }, [dues, selectedType])

  const areaFamilies = useMemo(
    () =>
      families.filter(
        (family) =>
          family.active &&
          (areaFilter === 'all' || family.areaId === areaFilter),
      ),
    [families, areaFilter],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return areaFamilies
      .filter((family) => {
        const due = dueByFamily.get(family.id)
        const collected = Boolean(due && due.paidAmount > 0)
        if (statusFilter === 'collected' && !collected) return false
        if (statusFilter === 'uncollected' && collected) return false
        if (!query) return true
        const house = houseById.get(family.houseId)
        return (
          family.familyName.toLowerCase().includes(query) ||
          (family.contactNumber ?? '').toLowerCase().includes(query) ||
          (house?.houseCode.toLowerCase().includes(query) ?? false)
        )
      })
      .sort((a, b) => a.familyName.localeCompare(b.familyName))
  }, [
    areaFamilies,
    dueByFamily,
    houseById,
    search,
    statusFilter,
  ])

  const summary = useMemo(() => {
    const fallback = selectedType
      ? roundCurrency(selectedType.defaultAmount)
      : 0
    return areaFamilies.reduce(
      (totals, family) => {
        const due = dueByFamily.get(family.id)
        const expected = due ? due.expectedAmount : fallback
        const paid = due ? due.paidAmount : 0
        const outstanding = due ? due.balance : fallback
        return {
          expected: roundCurrency(totals.expected + expected),
          paid: roundCurrency(totals.paid + paid),
          outstanding: roundCurrency(totals.outstanding + outstanding),
        }
      },
      { expected: 0, paid: 0, outstanding: 0 },
    )
  }, [areaFamilies, dueByFamily, selectedType])

  const showSummary =
    !isPreview &&
    dataEnabled &&
    duesStatus === 'ready' &&
    familiesStatus === 'ready' &&
    isValidPeriod(period) &&
    selectedType !== null &&
    (role === 'admin' || areas.length > 0)
  const showPayments =
    !isPreview &&
    dataEnabled &&
    (role === 'admin' || areas.length > 0)

  function locationFor(family: Family): string {
    const house = houseById.get(family.houseId)
    const areaName = areaNames.get(family.areaId)
    if (house) {
      return areaName ? `${house.houseCode} - ${areaName}` : house.houseCode
    }
    return areaName ?? t('common.none')
  }

  function paymentLocation(payment: Payment): string {
    const house = houseById.get(payment.houseId)
    const areaName = areaNames.get(payment.areaId)
    if (house) {
      return areaName ? `${house.houseCode} - ${areaName}` : house.houseCode
    }
    return areaName ?? t('common.none')
  }

  function targetFor(family: Family): CollectionTarget | null {
    if (!selectedType) return null
    const due = dueByFamily.get(family.id)
    return {
      familyId: family.id,
      houseId: family.houseId,
      areaId: family.areaId,
      familyName: family.familyName,
      houseLabel: locationFor(family),
      contributionTypeId: selectedType.id,
      typeName: selectedType.name,
      period,
      expectedAmount: due
        ? due.balance
        : roundCurrency(selectedType.defaultAmount),
    }
  }

  function openCollect(family: Family) {
    const target = targetFor(family)
    if (!target) return
    setCollectTarget(target)
    setNotice(null)
  }

  const queuedByFamily = useMemo(() => {
    const map = new Map<string, { receiptId: string; syncStatus: 'pending' | 'failed' }>()
    if (!selectedType) return map
    queued.forEach((item) => {
      if (item.contributionTypeId === selectedType.id && item.period === period) {
        map.set(item.familyId, { receiptId: item.receiptId, syncStatus: item.syncStatus })
      }
    })
    return map
  }, [queued, selectedType, period])

  async function handleSyncNow() {
    if (!profile) return
    setSyncing(true)
    setNotice(null)
    try {
      const result = await syncAllQueuedCollections(profile.uid)
      refreshQueued()
      reloadDues()
      reloadPayments()
      setNotice({
        tone: result.failed > 0 ? 'error' : 'success',
        message: result.failed > 0
          ? t('payments.syncResultWithFailed', { synced: result.synced, failed: result.failed })
          : t('payments.syncResult', { synced: result.synced }),
      })
    } finally {
      setSyncing(false)
    }
  }

  function handleRecorded(result: RecordCollectionResult) {
    setCollectTarget(null)
    refreshQueued()
    reloadDues()
    reloadPayments()
    setNotice({
      tone: result.syncStatus === 'pending' ? 'success' : 'success',
      message:
        result.syncStatus === 'pending'
          ? t('payments.savedOffline', { receipt: result.receiptId })
          : t('payments.recorded', { receipt: result.receiptId }),
    })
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
    if (!period || !isValidPeriod(period)) {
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
    if (typesStatus === 'ready' && activeTypes.length === 0) {
      return (
        <EmptyState
          title={t('collections.noTypesTitle')}
          description={t('collections.noTypesDescription')}
        />
      )
    }
    if (
      duesStatus === 'loading' ||
      familiesStatus === 'loading' ||
      housesStatus === 'loading' ||
      typesStatus === 'loading' ||
      !selectedType
    ) {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }
    if (areaFamilies.length === 0) {
      return (
        <EmptyState
          title={t('collections.noFamiliesTitle')}
          description={t('collections.noFamiliesDescription')}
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
          const due = dueByFamily.get(family.id)
          const queuedItem = queuedByFamily.get(family.id)
          const collected = Boolean(due && due.paidAmount > 0) || Boolean(queuedItem)
          const partial = Boolean(due && due.paidAmount > 0 && due.status === 'partial')
          const amount = due && due.paidAmount > 0
            ? due.paidAmount
            : (due?.balance ?? roundCurrency(selectedType.defaultAmount))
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
                  <Badge
                    tone={
                      queuedItem
                        ? (queuedItem.syncStatus === 'failed' ? 'danger' : 'warning')
                        : collected
                          ? (partial ? 'warning' : 'brand')
                          : 'slate'
                    }
                  >
                    {queuedItem
                      ? t(queuedItem.syncStatus === 'failed' ? 'payments.status.failed' : 'payments.status.pending')
                      : collected
                        ? t(partial ? 'dues.status.partial' : 'dues.status.paid')
                        : t('collections.uncollected')}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500">
                  {locationFor(family)}
                  {selectedType ? ` - ${selectedType.name}` : ''}
                </p>
                {family.contactNumber ? (
                  <p className="text-xs text-slate-500">
                    {family.contactNumber}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    {collected ? t('dues.paid') : t('collections.amountDue')}
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatMoney(amount, i18n.language)}
                  </p>
                </div>
                {!collected ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openCollect(family)}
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

  function receiptLabels() {
    return {
      receipt: t('receipt.title'),
      receiptSubtitle: t('receipt.subtitle'),
      receiptNo: t('receipt.number'),
      mosqueName: t('receipt.mosqueName'),
      paid: t('receipt.paid'),
      family: t('families.name'),
      house: t('houses.houseCode'),
      area: t('areas.name'),
      contributionType: t('collections.type'),
      period: t('dues.period'),
      paymentMethod: t('payments.method'),
      collectedOn: t('payments.collectedOn'),
      collector: t('receipt.collector'),
      reference: t('payments.reference'),
      note: t('payments.note'),
      amountPaid: t('receipt.amountPaid'),
      generatedAt: t('receipt.generatedAt'),
      computerGenerated: t('receipt.computerGenerated'),
    }
  }

  function receiptDataFor(payment: Payment): ReceiptData {
    const family = familyById.get(payment.familyId)
    const type = typeById.get(payment.contributionTypeId)
    const house = houseById.get(payment.houseId)
    return {
      receiptId: payment.receiptId,
      mosqueName: mosqueSettings.mosqueName || t('receipt.mosqueName'),
      mosqueContact: mosqueSettings.contactNumber,
      mosqueAddress: mosqueSettings.address,
      familyName: family?.familyName ?? t('common.none'),
      houseLabel: house?.houseCode ?? t('common.none'),
      areaName: areaNames.get(payment.areaId) ?? t('common.none'),
      contributionType: type?.name ?? t('common.none'),
      period: payment.period,
      amountLabel: formatMoney(payment.amount, i18n.language),
      paymentMethodLabel: t(`payments.methods.${payment.paymentMethod}`),
      collectedOn: format(payment.collectedAt.toDate(), 'dd MMM yyyy'),
      collectorName: payment.collectorName ?? t('common.none'),
      reference: payment.reference,
      note: payment.note,
    }
  }

  function printPaymentReceipt(payment: Payment) {
    openReceiptPrint(receiptDataFor(payment), receiptLabels())
  }

  function sharePaymentReceipt(payment: Payment) {
    const labels = receiptLabels()
    void shareText(labels.receipt, buildReceiptText(receiptDataFor(payment), labels))
  }

  function renderPayments() {
    if (paymentsStatus === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reloadPayments}
        />
      )
    }
    if (paymentsStatus === 'loading') {
      return (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      )
    }
    if (payments.length === 0) {
      return (
        <EmptyState
          title={t('payments.emptyTitle')}
          description={t('payments.emptyDescription')}
        />
      )
    }
    return (
      <ul className="divide-y divide-slate-100">
        {payments.map((payment) => {
          const family = familyById.get(payment.familyId)
          const type = typeById.get(payment.contributionTypeId)
          return (
            <li
              key={payment.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-slate-900">
                    {family?.familyName ?? t('common.none')}
                  </p>
                  <Badge tone="slate">
                    {t(`payments.methods.${payment.paymentMethod}`)}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500">
                  {paymentLocation(payment)}
                  {type ? ` · ${type.name}` : ''}
                </p>
                <p className="text-xs text-slate-500">
                  <span className="font-mono">{payment.receiptId}</span>
                  {' · '}
                  {format(payment.collectedAt.toDate(), 'dd MMM yyyy')}
                  {' · '}
                  {payment.collectorName ?? t('common.none')}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <div className="text-right">
                  <p className="font-semibold text-slate-900">
                    {formatMoney(payment.amount, i18n.language)}
                  </p>
                  <p className="text-xs text-slate-500">{payment.period}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      Capacitor.isNativePlatform()
                        ? sharePaymentReceipt(payment)
                        : printPaymentReceipt(payment)
                    }
                  >
                    {Capacitor.isNativePlatform() ? t('receipt.share') : t('receipt.print')}
                  </Button>
                  {role === 'admin' ? (
                    <Button size="sm" variant="ghost" onClick={() => setCorrectionPaymentId(payment.id)}>
                      {t('finance.correct')}
                    </Button>
                  ) : null}
                </div>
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
        title={t('collections.title')}
        subtitle={t('collections.subtitle')}
      />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      {showSummary ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t('dues.summary.expected')}
            value={formatMoney(summary.expected, i18n.language)}
            icon={CircleDollarSign}
          />
          <StatCard
            label={t('dues.summary.collected')}
            value={formatMoney(summary.paid, i18n.language)}
            icon={HandCoins}
          />
          <StatCard
            label={t('dues.summary.outstanding')}
            value={formatMoney(summary.outstanding, i18n.language)}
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
          <Select
            aria-label={t('collections.type')}
            value={selectedType?.id ?? ''}
            onChange={(event) => setTypeId(event.target.value)}
            disabled={activeTypes.length === 0}
            className="sm:w-48"
          >
            {activeTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </Select>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('collections.searchPlaceholder')}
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
            <option value="all">{t('collections.status.all')}</option>
            <option value="uncollected">
              {t('collections.status.uncollected')}
            </option>
            <option value="collected">
              {t('collections.status.collected')}
            </option>
          </Select>
        </div>
        {renderContent()}
      </Card>

      {showPayments ? (
        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">{t('payments.pendingTitle')}</h2>
              <p className="text-sm text-slate-500">{t('payments.pendingHint')}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={handleSyncNow} loading={syncing} disabled={queued.length === 0}>
              {syncing ? t('payments.syncing') : t('payments.syncNow')}
            </Button>
          </div>
          {queued.length === 0 ? (
            <EmptyState title={t('payments.emptyPendingTitle')} description={t('payments.emptyPendingDescription')} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {queued.map((item) => {
                const family = familyById.get(item.familyId)
                const type = typeById.get(item.contributionTypeId)
                return (
                  <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium text-slate-900">{family?.familyName ?? t('common.none')}</p>
                        <Badge tone={item.syncStatus === 'failed' ? 'danger' : 'warning'}>
                          {t(item.syncStatus === 'failed' ? 'payments.status.failed' : 'payments.status.pending')}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500">{type?.name ?? t('common.none')}</p>
                      <p className="text-xs text-slate-500"><span className="font-mono">{item.receiptId}</span>{' - '}{item.period}</p>
                    </div>
                    <div className="text-right"><p className="text-xs text-slate-500">{item.paymentMethod}</p></div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      ) : null}

      {showPayments ? (
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              {t('payments.recentTitle')}
            </h2>
            <p className="text-sm text-slate-500">
              {t('payments.recentHint')}
            </p>
          </div>
          {renderPayments()}
        </Card>
      ) : null}

      <RecordCollectionModal
        open={Boolean(collectTarget)}
        target={collectTarget}
        onClose={() => setCollectTarget(null)}
        onRecorded={handleRecorded}
      />
      <FinancialEntryFormModal
        open={Boolean(correctionPaymentId)}
        onClose={() => setCorrectionPaymentId('')}
        onSaved={() => { setCorrectionPaymentId(''); setNotice({ tone: 'success', message: t('finance.correctionSaved') }) }}
        defaultType="reversal"
        defaultReferenceId={correctionPaymentId}
        lockCorrection
      />
    </div>
  )
}
