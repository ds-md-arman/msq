import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { StatCard } from '../components/StatCard'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { useAreas } from '../data/use-areas'
import { useContributionTypes } from '../data/use-contribution-types'
import { useDues } from '../data/use-dues'
import { useFamilies } from '../data/use-families'
import { useFinancialEntries } from '../data/use-financial-entries'
import { useHouses } from '../data/use-houses'
import { useMosqueSettings } from '../data/use-mosque-settings'
import { usePayments } from '../data/use-payments'
import { useYearDues } from '../data/use-year-dues'
import { isValidPeriod, isValidYear, sumDues } from '../lib/dues'
import { downloadCsv, downloadJson } from '../lib/export'
import { ReportPreviewModal } from '../components/ReportPreviewModal'
import { buildReportHtml, type ReportTable } from '../lib/report-html'
import { formatMoney } from '../lib/money'
import type { Due, Payment } from '../types/entities'

type Tab = 'collections' | 'arrears' | 'finance' | 'yearly'

interface YearRow {
  key: string
  family: string
  house: string
  area: string
  expected: number
  paid: number
  balance: number
  status: string
  months: Record<string, { paid: number; balance: number }>
}

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']

export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const isAdmin = role === 'admin'
  const { settings: mosqueSettings } = useMosqueSettings(!isPreview)
  const { areas, status: areasStatus } = useAreas(!isPreview)
  const assignedIds = useMemo(() => areas.map((a) => a.id), [areas])
  const scope = useMemo(() => (role === 'admin' ? undefined : assignedIds), [role, assignedIds])
  const dataEnabled = !isPreview && areasStatus === 'ready' && (isAdmin || areas.length > 0)

  const { families } = useFamilies(scope, dataEnabled)
  const { houses } = useHouses(scope, dataEnabled)
  const { types } = useContributionTypes(!isPreview)
  const { payments, status: paymentsStatus, reload: reloadPayments } = usePayments(scope, dataEnabled, null)
  const { entries, status: entriesStatus, reload: reloadEntries } = useFinancialEntries(!isPreview && isAdmin)
  const [period, setPeriod] = useState(() => format(new Date(), 'yyyy-MM'))
  const { dues, status: duesStatus, reload: reloadDues } = useDues(period, scope, dataEnabled && isValidPeriod(period))

  const [year, setYear] = useState(() => format(new Date(), 'yyyy'))
  const {
    dues: yearDues,
    status: yearDuesStatus,
    reload: reloadYearDues,
  } = useYearDues(year, scope, dataEnabled && isValidYear(year))
  const yearPayments = useMemo(
    () => payments.filter((p) => format(p.collectedAt.toDate(), 'yyyy') === year),
    [payments, year],
  )

  const [tab, setTab] = useState<Tab>('collections')
  const visibleTab: Tab = isAdmin || tab !== 'finance' ? tab : 'collections'
  const [areaFilter, setAreaFilter] = useState('all')
  const [houseFilter, setHouseFilter] = useState('all')
  const [familyFilter, setFamilyFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [collectorFilter, setCollectorFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const areaById = useMemo(() => new Map(areas.map((a) => [a.id, a.name])), [areas])
  const familyById = useMemo(() => new Map(families.map((f) => [f.id, f])), [families])
  const houseById = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses])
  const typeById = useMemo(() => new Map(types.map((type) => [type.id, type])), [types])

  const collectors = useMemo(() => {
    const map = new Map<string, string>()
    payments.forEach((p) => { if (p.collectorId) map.set(p.collectorId, p.collectorName || p.collectorId) })
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [payments])
  const categories = useMemo(() => [...new Set(entries.map((e) => e.category).filter(Boolean))].sort(), [entries])

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (areaFilter !== 'all' && p.areaId !== areaFilter) return false
      if (typeFilter !== 'all' && p.contributionTypeId !== typeFilter) return false
      if (methodFilter !== 'all' && p.paymentMethod !== methodFilter) return false
      if (collectorFilter !== 'all' && p.collectorId !== collectorFilter) return false
      const day = format(p.collectedAt.toDate(), 'yyyy-MM-dd')
      if (from && day < from) return false
      if (to && day > to) return false
      return true
    })
  }, [payments, areaFilter, typeFilter, methodFilter, collectorFilter, from, to])

  const filteredDues = useMemo(() => dues.filter((d) => {
    if (areaFilter !== 'all' && d.areaId !== areaFilter) return false
    if (typeFilter !== 'all' && d.contributionTypeId !== typeFilter) return false
    return d.balance > 0
  }), [dues, areaFilter, typeFilter])

  const filteredEntries = useMemo(() => entries.filter((e) => {
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false
    const day = format(e.date.toDate(), 'yyyy-MM-dd')
    if (from && day < from) return false
    if (to && day > to) return false
    return true
  }), [entries, categoryFilter, from, to])

  const totals = useMemo(() => {
    const collected = filteredPayments.reduce((s, p) => s + p.amount, 0)
    const arrears = sumDues(filteredDues)
    const income = filteredEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0)
    const expense = filteredEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
    return { collected, outstanding: arrears.outstanding, income, expense }
  }, [filteredPayments, filteredDues, filteredEntries])

  const houseOptions = useMemo(
    () => houses.filter((h) => areaFilter === 'all' || h.areaId === areaFilter),
    [houses, areaFilter],
  )
  const familyOptions = useMemo(
    () => families.filter((f) =>
      (areaFilter === 'all' || f.areaId === areaFilter) &&
      (houseFilter === 'all' || f.houseId === houseFilter),
    ),
    [families, areaFilter, houseFilter],
  )

  function paymentMonth(payment: Payment): string {
    return format(payment.collectedAt.toDate(), 'MM')
  }

  const yearRows = useMemo(() => {
    const matchesScope = (item: { familyId: string; houseId: string; areaId: string }) =>
      (areaFilter === 'all' || item.areaId === areaFilter) &&
      (houseFilter === 'all' || item.houseId === houseFilter) &&
      (familyFilter === 'all' || item.familyId === familyFilter) &&
      familyById.has(item.familyId)
    const rows = new Map<string, YearRow>()
    yearDues.filter(matchesScope).forEach((due: Due) => {
      const family = familyById.get(due.familyId)
      if (!family) return
      const key = `${due.familyId}_${due.contributionTypeId}`
      const month = due.period.slice(5, 7)
      const row = rows.get(key) ?? {
        key,
        family: family.familyName,
        house: houseById.get(due.houseId)?.houseCode ?? '',
        area: areaById.get(due.areaId) ?? '',
        expected: 0,
        paid: 0,
        balance: 0,
        status: due.status,
        months: {},
      }
      row.expected += due.expectedAmount
      row.paid += due.paidAmount
      row.balance += due.balance
      row.months[month] = { paid: due.paidAmount, balance: due.balance }
      if (due.paidAmount > 0) row.status = 'paid'
      rows.set(key, row)
    })
    yearPayments.filter(matchesScope).forEach((payment) => {
      const key = `${payment.familyId}_${payment.contributionTypeId}`
      if (rows.has(key)) return
      const family = familyById.get(payment.familyId)
      if (!family) return
      rows.set(key, {
        key,
        family: family.familyName,
        house: houseById.get(payment.houseId)?.houseCode ?? '',
        area: areaById.get(payment.areaId) ?? '',
        expected: payment.amount,
        paid: payment.amount,
        balance: 0,
        status: 'paid',
        months: { [paymentMonth(payment)]: { paid: payment.amount, balance: 0 } },
      })
    })
    return [...rows.values()].sort((a, b) =>
      a.area.localeCompare(b.area) || a.house.localeCompare(b.house) || a.family.localeCompare(b.family),
    )
  }, [yearDues, yearPayments, familyById, houseById, areaById, areaFilter, houseFilter, familyFilter])

  const yearSummary = useMemo(() => yearRows.reduce((acc, row) => ({
    expected: acc.expected + row.expected,
    paid: acc.paid + row.paid,
    balance: acc.balance + row.balance,
  }), { expected: 0, paid: 0, balance: 0 }), [yearRows])

  async function exportCurrentFile() {
    if (visibleTab === 'yearly') {
      const columns = ['family', 'house', 'area', 'expected', 'paid', 'balance', ...MONTHS.map((m) => `month_${m}`)]
      const rows = yearRows.map((row) => ({
        family: row.family,
        house: row.house,
        area: row.area,
        expected: row.expected,
        paid: row.paid,
        balance: row.balance,
        ...Object.fromEntries(MONTHS.map((m) => [`month_${m}`, row.months[m]?.paid ?? 0])),
      }))
      await downloadCsv(`yearly-report-${year}.csv`, rows, columns)
      return
    }
    if (visibleTab === 'collections') {
      const rows = filteredPayments.map((p) => ({
        receiptId: p.receiptId,
        date: format(p.collectedAt.toDate(), 'yyyy-MM-dd'),
        family: familyById.get(p.familyId)?.familyName ?? '',
        house: houseById.get(p.houseId)?.houseCode ?? '',
        area: areaById.get(p.areaId) ?? '',
        type: typeById.get(p.contributionTypeId)?.name ?? '',
        period: p.period,
        amount: p.amount,
        method: p.paymentMethod,
        collector: p.collectorName ?? '',
        reference: p.reference ?? '',
      }))
      await downloadCsv('collections-report.csv', rows, ['receiptId','date','family','house','area','type','period','amount','method','collector','reference'])
      return
    }
    if (visibleTab === 'arrears') {
      const rows = filteredDues.map((d) => ({
        family: familyById.get(d.familyId)?.familyName ?? '',
        house: houseById.get(d.houseId)?.houseCode ?? '',
        area: areaById.get(d.areaId) ?? '',
        type: typeById.get(d.contributionTypeId)?.name ?? '',
        period: d.period,
        expected: d.expectedAmount,
        paid: d.paidAmount,
        balance: d.balance,
        status: d.status,
      }))
      await downloadCsv('arrears-report.csv', rows, ['family','house','area','type','period','expected','paid','balance','status'])
      return
    }
    const rows = filteredEntries.map((e) => ({
      type: e.type,
      category: e.category,
      amount: e.amount,
      date: format(e.date.toDate(), 'yyyy-MM-dd'),
      referenceId: e.referenceId ?? '',
      note: e.note ?? '',
      recordedBy: e.recordedByName ?? '',
    }))
    await downloadCsv('finance-report.csv', rows, ['type','category','amount','date','referenceId','note','recordedBy'])
  }

  async function runExport(job: () => Promise<void>, successMessage?: string) {
    setNotice(null)
    setExportError(null)
    try {
      await job()
      if (successMessage) setNotice(successMessage)
    } catch {
      setExportError(t('reports.exportFailed'))
    }
  }

  function exportCurrent() {
    void runExport(exportCurrentFile)
  }

  function exportBackup() {
    void runExport(
      () => downloadJson(`mosque-backup-${format(new Date(), 'yyyy-MM-dd')}.json`, {
        exportedAt: new Date().toISOString(),
        payments: filteredPayments,
        dues: filteredDues,
        financialEntries: filteredEntries,
      }),
      t('reports.backupExported'),
    )
  }

  /** The table shown in the preview and the PDF: same rows as the screen, with readable labels. */
  function buildCurrentTable(): ReportTable {
    const lang = i18n.language
    const money = (value: number) => formatMoney(value, lang)
    const heading = [
      mosqueSettings.mosqueName || t('receipt.mosqueName'),
      mosqueSettings.address,
      mosqueSettings.contactNumber,
    ]
    const generatedLabel = `${t('receipt.generatedAt')}: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`
    const range = [from, to].filter(Boolean).join(' - ')
    if (visibleTab === 'yearly') {
      return {
        heading,
        title: t('reports.yearlyTitle'),
        subtitle: year,
        generatedLabel,
        columns: [t('reports.family'), t('filters.house'), t('filters.area'), ...MONTHS, t('reports.expectedTotal'), t('reports.paidTotal'), t('reports.balanceTotal')],
        rows: yearRows.map((row) => [
          row.family, row.house, row.area,
          ...MONTHS.map((m) => (row.months[m]?.paid ? money(row.months[m].paid) : '-')),
          money(row.expected), money(row.paid), money(row.balance),
        ]),
        totals: [
          t('reports.total'), '', '',
          ...MONTHS.map((m) => money(yearRows.reduce((sum, row) => sum + (row.months[m]?.paid ?? 0), 0))),
          money(yearSummary.expected), money(yearSummary.paid), money(yearSummary.balance),
        ],
        numericColumns: Array.from({ length: 15 }, (_, i) => i + 3),
      }
    }
    if (visibleTab === 'collections') {
      return {
        heading,
        title: t('reports.collections'),
        subtitle: range,
        generatedLabel,
        columns: [t('receipt.number'), t('finance.date'), t('reports.family'), t('filters.house'), t('filters.area'), t('collections.type'), t('dues.period'), t('payments.method'), t('reports.collector'), t('finance.amount')],
        rows: filteredPayments.map((p) => [
          p.receiptId,
          format(p.collectedAt.toDate(), 'dd MMM yyyy'),
          familyById.get(p.familyId)?.familyName ?? '',
          houseById.get(p.houseId)?.houseCode ?? '',
          areaById.get(p.areaId) ?? '',
          typeById.get(p.contributionTypeId)?.name ?? '',
          p.period,
          t(`payments.methods.${p.paymentMethod}`),
          p.collectorName ?? '',
          money(p.amount),
        ]),
        totals: [t('reports.total'), '', '', '', '', '', '', '', '', money(totals.collected)],
        numericColumns: [9],
      }
    }
    if (visibleTab === 'arrears') {
      return {
        heading,
        title: t('reports.arrears'),
        subtitle: period,
        generatedLabel,
        columns: [t('reports.family'), t('filters.house'), t('filters.area'), t('collections.type'), t('dues.period'), t('dues.expected'), t('dues.paid'), t('dues.balance'), t('common.status')],
        rows: filteredDues.map((d) => [
          familyById.get(d.familyId)?.familyName ?? '',
          houseById.get(d.houseId)?.houseCode ?? '',
          areaById.get(d.areaId) ?? '',
          typeById.get(d.contributionTypeId)?.name ?? '',
          d.period,
          money(d.expectedAmount),
          money(d.paidAmount),
          money(d.balance),
          t(`dues.status.${d.status}`),
        ]),
        totals: [t('reports.total'), '', '', '', '',
          money(filteredDues.reduce((s, d) => s + d.expectedAmount, 0)),
          money(filteredDues.reduce((s, d) => s + d.paidAmount, 0)),
          money(totals.outstanding), ''],
        numericColumns: [5, 6, 7],
      }
    }
    return {
      heading,
      title: t('reports.finance'),
      subtitle: range,
      generatedLabel,
      columns: [t('finance.type'), t('finance.category'), t('finance.date'), t('finance.referenceId'), t('payments.note'), t('reports.recordedBy'), t('finance.amount')],
      rows: filteredEntries.map((e) => [
        t(`finance.types.${e.type}`),
        e.category,
        format(e.date.toDate(), 'dd MMM yyyy'),
        e.referenceId ?? '',
        e.note ?? '',
        e.recordedByName ?? '',
        money(e.amount),
      ]),
      numericColumns: [6],
    }
  }

  function renderYearly() {
    if (yearDuesStatus === 'loading' || paymentsStatus === 'loading') {
      return <div className="flex justify-center py-10"><Spinner /></div>
    }
    if (yearDuesStatus === 'error' || paymentsStatus === 'error') {
      return <ErrorState
        title={t('state.error.title')}
        description={t('state.error.description')}
        retryLabel={t('common.retry')}
        onRetry={() => { reloadYearDues(); reloadPayments() }}
      />
    }
    if (yearRows.length === 0) {
      return <EmptyState title={t('reports.yearlyEmptyTitle')} description={t('reports.yearlyEmptyDescription')} />
    }
    return (
      <div className="print-report overflow-x-auto p-4">
        <div className="print-only mb-4 text-center">
          <h2 className="text-lg font-bold">{mosqueSettings.mosqueName || t('receipt.mosqueName')}</h2>
          <p className="text-sm">{t('reports.yearlyTitle')} - {year}</p>
          {mosqueSettings.address ? <p className="text-xs">{mosqueSettings.address}</p> : null}
          {mosqueSettings.contactNumber ? <p className="text-xs">{mosqueSettings.contactNumber}</p> : null}
        </div>
        <table className="w-full min-w-[1200px] border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="report-cell">{t('reports.family')}</th>
              <th className="report-cell">{t('filters.house')}</th>
              <th className="report-cell">{t('filters.area')}</th>
              {MONTHS.map((month) => <th key={month} className="report-cell">{month}</th>)}
              <th className="report-cell">{t('reports.expectedTotal')}</th>
              <th className="report-cell">{t('reports.paidTotal')}</th>
              <th className="report-cell">{t('reports.balanceTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {yearRows.map((row) => (
              <tr key={row.key}>
                <td className="report-cell">{row.family}</td>
                <td className="report-cell">{row.house}</td>
                <td className="report-cell">{row.area}</td>
                {MONTHS.map((month) => (
                  <td key={month} className={`report-cell ${(row.months[month]?.paid ?? 0) > 0 ? 'report-paid' : ''}`}>
                    {row.months[month]?.paid ? formatMoney(row.months[month].paid, i18n.language) : '-'}
                  </td>
                ))}
                <td className="report-cell">{formatMoney(row.expected, i18n.language)}</td>
                <td className="report-cell">{formatMoney(row.paid, i18n.language)}</td>
                <td className="report-cell">{formatMoney(row.balance, i18n.language)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="report-cell" colSpan={3}>{t('reports.total')}</td>
              {MONTHS.map((month) => (
                <td className="report-cell">
                  {formatMoney(yearRows.reduce((sum, row) => sum + (row.months[month]?.paid ?? 0), 0), i18n.language)}
                </td>
              ))}
              <td className="report-cell">{formatMoney(yearSummary.expected, i18n.language)}</td>
              <td className="report-cell">{formatMoney(yearSummary.paid, i18n.language)}</td>
              <td className="report-cell">{formatMoney(yearSummary.balance, i18n.language)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PreviewNotice />
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={!isPreview ? <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setPreviewOpen(true)}>{t('reports.print')}</Button>
          <Button variant="secondary" onClick={exportCurrent}>{t('reports.exportCsv')}</Button>
          <Button variant="secondary" onClick={exportBackup}>{t('reports.exportBackup')}</Button>
        </div> : undefined}
      />
      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {exportError ? <Alert tone="error">{exportError}</Alert> : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatCard label={t('dashboard.monthCollections')} value={formatMoney(totals.collected, i18n.language)} />
        <StatCard label={t('dashboard.outstanding')} value={formatMoney(totals.outstanding, i18n.language)} />
        {isAdmin ? <StatCard label={t('finance.types.income')} value={formatMoney(totals.income, i18n.language)} /> : null}
        {isAdmin ? <StatCard label={t('finance.types.expense')} value={formatMoney(totals.expense, i18n.language)} /> : null}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Select aria-label={t('reports.tab')} value={visibleTab} onChange={(e) => setTab(e.target.value as Tab)} className="sm:w-44">
            <option value="collections">{t('reports.collections')}</option>
            <option value="arrears">{t('reports.arrears')}</option>
            {isAdmin ? <option value="finance">{t('reports.finance')}</option> : null}
            <option value="yearly">{t('reports.yearly')}</option>
          </Select>
          {visibleTab === 'yearly' ? (
            <>
              <Input type="number" min="2000" max="9999" aria-label={t('reports.year')} value={year} onChange={(e) => setYear(e.target.value)} className="sm:w-32" />
              <Select aria-label={t('filters.area')} value={areaFilter} onChange={(e) => { setAreaFilter(e.target.value); setHouseFilter('all'); setFamilyFilter('all') }} className="sm:w-44">
                <option value="all">{t('filters.allAreas')}</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
              <Select aria-label={t('filters.house')} value={houseFilter} onChange={(e) => { setHouseFilter(e.target.value); setFamilyFilter('all') }} className="sm:w-44">
                <option value="all">{t('filters.allHouses')}</option>
                {houseOptions.map((h) => <option key={h.id} value={h.id}>{h.houseCode}</option>)}
              </Select>
              <Select aria-label={t('reports.family')} value={familyFilter} onChange={(e) => setFamilyFilter(e.target.value)} className="sm:w-44">
                <option value="all">{t('reports.allFamilies')}</option>
                {familyOptions.map((f) => <option key={f.id} value={f.id}>{f.familyName}</option>)}
              </Select>
            </>
          ) : (
            <>
              <Input type="month" aria-label={t('dues.period')} value={period} onChange={(e) => setPeriod(e.target.value)} className="sm:w-44" />
              <Input type="date" aria-label={t('reports.from')} value={from} onChange={(e) => setFrom(e.target.value)} className="sm:w-40" />
              <Input type="date" aria-label={t('reports.to')} value={to} onChange={(e) => setTo(e.target.value)} className="sm:w-40" />
              <Select aria-label={t('filters.area')} value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} className="sm:w-44">
                <option value="all">{t('filters.allAreas')}</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
              <Select aria-label={t('collections.type')} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="sm:w-44">
                <option value="all">{t('filters.allStatus')}</option>
                {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
              </Select>
              {visibleTab === 'collections' ? (
                <>
                  <Select aria-label={t('payments.method')} value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="sm:w-40">
                    <option value="all">{t('filters.allStatus')}</option>
                    <option value="cash">{t('payments.methods.cash')}</option>
                    <option value="bkash">{t('payments.methods.bkash')}</option>
                    <option value="nagad">{t('payments.methods.nagad')}</option>
                    <option value="rocket">{t('payments.methods.rocket')}</option>
                    <option value="bank">{t('payments.methods.bank')}</option>
                  </Select>
                  <Select aria-label={t('reports.collector')} value={collectorFilter} onChange={(e) => setCollectorFilter(e.target.value)} className="sm:w-44">
                    <option value="all">{t('reports.allCollectors')}</option>
                    {collectors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </Select>
                </>
              ) : null}
              {visibleTab === 'finance' ? (
                <Select aria-label={t('finance.category')} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="sm:w-44">
                  <option value="all">{t('reports.allCategories')}</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              ) : null}
            </>
          )}
        </div>

        <div className="print-area">
        {isPreview ? <EmptyState title={t('state.preview.title')} description={t('state.preview.description')} /> : visibleTab === 'yearly' ? renderYearly() : visibleTab === 'collections' ? (
          paymentsStatus === 'loading' ? <div className="flex justify-center py-10"><Spinner /></div> : paymentsStatus === 'error' ? <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reloadPayments} /> : filteredPayments.length === 0 ? <EmptyState title={t('payments.emptyTitle')} description={t('state.empty.description')} /> : (
            <ul className="divide-y divide-slate-100">{filteredPayments.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{familyById.get(p.familyId)?.familyName ?? t('common.none')}</p><p className="text-xs text-slate-500">{format(p.collectedAt.toDate(), 'dd MMM yyyy')} - {typeById.get(p.contributionTypeId)?.name ?? ''} - <span className="font-mono">{p.receiptId}</span></p></div><div className="text-right"><p className="text-sm font-semibold text-slate-900">{formatMoney(p.amount, i18n.language)}</p><Badge tone="slate">{t(`payments.methods.${p.paymentMethod}`)}</Badge></div></li>)}</ul>
          )
        ) : visibleTab === 'arrears' ? (
          duesStatus === 'loading' ? <div className="flex justify-center py-10"><Spinner /></div> : duesStatus === 'error' ? <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reloadDues} /> : filteredDues.length === 0 ? <EmptyState title={t('dues.emptyTitle')} description={t('reports.noArrears')} /> : (
            <ul className="divide-y divide-slate-100">{filteredDues.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{familyById.get(d.familyId)?.familyName ?? t('common.none')}</p><p className="text-xs text-slate-500">{typeById.get(d.contributionTypeId)?.name ?? ''} - {d.period}</p></div><div className="text-right"><p className="text-sm font-semibold text-slate-900">{formatMoney(d.balance, i18n.language)}</p><p className="text-xs text-slate-500">{t('dues.balance')}</p></div></li>)}</ul>
          )
        ) : (
          entriesStatus === 'loading' ? <div className="flex justify-center py-10"><Spinner /></div> : entriesStatus === 'error' ? <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reloadEntries} /> : filteredEntries.length === 0 ? <EmptyState title={t('finance.emptyTitle')} description={t('finance.emptyDescription')} /> : (
            <ul className="divide-y divide-slate-100">{filteredEntries.map((e) => <li key={e.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{e.category}</p><p className="text-xs text-slate-500">{format(e.date.toDate(), 'dd MMM yyyy')} {e.referenceId ? ` - ${e.referenceId}` : ''}</p></div><div className="text-right"><p className="text-sm font-semibold text-slate-900">{formatMoney(e.amount, i18n.language)}</p><Badge tone={e.type === 'income' ? 'brand' : e.type === 'expense' ? 'danger' : 'warning'}>{t(`finance.types.${e.type}`)}</Badge></div></li>)}</ul>
          )
        )}
        </div>
      </Card>
      {previewOpen ? (() => {
        const table = buildCurrentTable()
        const wide = table.columns.length > 7
        return (
          <ReportPreviewModal
            open
            onClose={() => setPreviewOpen(false)}
            title={table.title}
            fileName={`${visibleTab}-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`}
            html={buildReportHtml(table, i18n.language)}
            landscape={wide}
            layoutWidth={table.columns.length > 12 ? 1500 : wide ? 1100 : 760}
          />
        )
      })() : null}
    </div>
  )
}
