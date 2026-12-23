import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChartColumn, Clock, HandCoins, Share2, Wallet } from 'lucide-react'
import { format, isSameMonth, isToday } from 'date-fns'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Spinner } from '../components/ui/Spinner'
import { useAreas } from '../data/use-areas'
import { usePayments, useQueuedPayments } from '../data/use-payments'
import { useFamilies } from '../data/use-families'
import { useContributionTypes } from '../data/use-contribution-types'
import { useDues } from '../data/use-dues'
import { syncAllQueuedCollections } from '../data/payments'
import { isValidPeriod, sumDues } from '../lib/dues'
import { buildDailySummaryText, summarizeByArea } from '../lib/daily-summary'
import { formatMoney } from '../lib/money'
import { shareText } from '../lib/share'
import { useMosqueSettings } from '../data/use-mosque-settings'
import { Button } from '../components/ui/Button'

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const { role, profile } = useAuth()
  const isPreview = useIsPreview()
  const { areas, status: areasStatus } = useAreas(!isPreview)
  const assignedIds = useMemo(() => areas.map((a) => a.id), [areas])
  const scope = useMemo(() => (role === 'admin' ? undefined : assignedIds), [role, assignedIds])
  const dataEnabled = !isPreview && areasStatus === 'ready' && (role === 'admin' || areas.length > 0)
  const { payments, status, reload } = usePayments(scope, dataEnabled)
  const { queued, refresh } = useQueuedPayments(profile?.uid)
  const { families } = useFamilies(scope, dataEnabled)
  const { types } = useContributionTypes(!isPreview)
  const { settings } = useMosqueSettings(!isPreview)
  const now = new Date()
  const period = format(now, 'yyyy-MM')
  const { dues, status: duesStatus } = useDues(period, scope, dataEnabled && isValidPeriod(period))
  const familyById = useMemo(() => new Map(families.map((f) => [f.id, f])), [families])
  const typeById = useMemo(() => new Map(types.map((type) => [type.id, type])), [types])

  useEffect(() => {
    if (!profile?.uid) return
    syncAllQueuedCollections(profile.uid).then((r) => {
      if (r.synced > 0) { refresh(); reload() }
    }).catch(() => {})
  }, [profile?.uid, refresh, reload])

  const todayTotal = payments.filter((p) => isToday(p.collectedAt.toDate())).reduce((s, p) => s + p.amount, 0)
  const monthTotal = payments.filter((p) => isSameMonth(p.collectedAt.toDate(), now)).reduce((s, p) => s + p.amount, 0)
  const outstanding = useMemo(() => sumDues(dues).outstanding, [dues])

  const todayPayments = payments.filter((p) => isToday(p.collectedAt.toDate()))

  function shareDailySummary() {
    const areaNames = new Map(areas.map((a) => [a.id, a.name]))
    const rows = summarizeByArea(todayPayments).map((row) => ({
      name: areaNames.get(row.areaId) ?? t('common.none'),
      amount: formatMoney(row.total, i18n.language),
      count: row.count,
    }))
    const text = buildDailySummaryText({
      heading: settings.mosqueName || t('receipt.mosqueName'),
      title: t('dashboard.summaryTitle'),
      dateLabel: format(now, 'dd MMM yyyy'),
      totalLabel: t('dashboard.summaryTotal'),
      totalAmount: formatMoney(todayTotal, i18n.language),
      countLabel: t('dashboard.summaryCount'),
      count: todayPayments.length,
      byAreaLabel: t('dashboard.summaryByArea'),
      rows,
    })
    void shareText(t('dashboard.summaryTitle'), text)
  }

  const stats = [
    { label: t('dashboard.todayCollections'), value: formatMoney(todayTotal, i18n.language), icon: HandCoins },
    { label: t('dashboard.monthCollections'), value: formatMoney(monthTotal, i18n.language), icon: ChartColumn },
    { label: t('dashboard.outstanding'), value: duesStatus === 'ready' ? formatMoney(outstanding, i18n.language) : '—', icon: Wallet },
    { label: t('dashboard.pendingSync'), value: String(queued.length), icon: Clock },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <Link
        to="/collections"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-base font-semibold text-white shadow-sm hover:bg-brand-700 sm:w-auto sm:px-8"
      >
        <HandCoins className="h-5 w-5" aria-hidden="true" />
        {t('dashboard.recordCollection')}
      </Link>

      {todayPayments.length > 0 ? (
        <Button variant="secondary" size="lg" className="w-full sm:w-auto" onClick={shareDailySummary}>
          <Share2 className="mr-2 h-5 w-5" aria-hidden="true" />
          {t('dashboard.shareSummary')}
        </Button>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-slate-900">{t('dashboard.recent')}</h2>
        </CardHeader>
        {status === 'loading' && dataEnabled ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : payments.length === 0 ? (
          <EmptyState title={t('state.empty.title')} description={t('state.empty.description')} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {payments.slice(0, 8).map((p) => {
              const family = familyById.get(p.familyId)
              const type = typeById.get(p.contributionTypeId)
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{family?.familyName ?? t('common.none')}</p>
                    <p className="text-xs text-slate-500">{type?.name ?? t('common.none')} · {format(p.collectedAt.toDate(), 'dd MMM yyyy')}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{formatMoney(p.amount, i18n.language)}</p>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
