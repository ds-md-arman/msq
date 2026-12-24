import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChartColumn, Clock, HandCoins, Megaphone, PhoneCall, PiggyBank, Search, Share2, Wallet, type LucideIcon } from 'lucide-react'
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
import { HintCard } from '../components/HintCard'
import { PrayerTimesCard } from '../components/PrayerTimesCard'
import { useNotices } from '../data/use-notices'
import { configFromSettings } from '../lib/prayer-times'
import { cn } from '../lib/utils'

interface QuickTile {
  key: string
  label: string
  icon: LucideIcon
  to?: string
  onClick?: () => void
  primary?: boolean
}

function QuickTileView({ tile }: { tile: QuickTile }) {
  const Icon = tile.icon
  const className = cn(
    'flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl p-3 text-center text-base font-semibold shadow-sm transition-colors',
    tile.primary
      ? 'bg-brand-600 text-white hover:bg-brand-700'
      : 'bg-white text-slate-800 ring-1 ring-inset ring-slate-200 hover:bg-brand-50',
  )
  const inner = (
    <>
      <Icon className="h-7 w-7" aria-hidden="true" />
      <span>{tile.label}</span>
    </>
  )
  return tile.to ? (
    <Link to={tile.to} className={className}>{inner}</Link>
  ) : (
    <button type="button" onClick={tile.onClick} className={className}>{inner}</button>
  )
}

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
  const { notices } = useNotices(!isPreview, 3)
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

  const tiles: QuickTile[] = [
    { key: 'record', label: t('dashboard.recordCollection'), icon: HandCoins, to: '/collections', primary: true },
    { key: 'unpaid', label: t('nav.unpaid'), icon: PhoneCall, to: '/unpaid' },
    { key: 'find', label: t('quick.findFamily'), icon: Search, to: '/families' },
    ...(todayPayments.length > 0
      ? [{ key: 'share', label: t('dashboard.shareSummary'), icon: Share2, onClick: shareDailySummary }]
      : []),
    ...(role === 'admin'
      ? [
          { key: 'notice', label: t('quick.postNotice'), icon: Megaphone, to: '/notices' },
          { key: 'box', label: t('funds.box'), icon: PiggyBank, to: '/funds?box=1' },
          { key: 'reports', label: t('nav.reports'), icon: ChartColumn, to: '/reports' },
        ]
      : []),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile?.displayName ? t('dashboard.greeting', { name: profile.displayName }) : t('dashboard.title')}
        subtitle={format(now, 'dd MMM yyyy')}
      />

      <HintCard id="home" text={t('hint.home')} />

      <PrayerTimesCard
        config={configFromSettings(settings)}
        jamat={settings.jamat}
        locationSet={typeof settings.latitude === 'number' && typeof settings.longitude === 'number'}
      />

      <section aria-label={t('dashboard.quick')} className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">{t('dashboard.quick')}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {tiles.map((tile) => <QuickTileView key={tile.key} tile={tile} />)}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      {notices.length > 0 ? (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t('notices.latest')}</h2>
            <Link to="/notices" className="text-sm font-medium text-brand-700 hover:underline">{t('notices.viewAll')}</Link>
          </CardHeader>
          <ul className="divide-y divide-slate-100">
            {notices.slice(0, 3).map((notice) => (
              <li key={notice.id} className="px-5 py-3">
                <p className="font-medium text-slate-900">{notice.title}</p>
                <p className="line-clamp-2 text-sm text-slate-600">{notice.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900">{t('dashboard.recent')}</h2>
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
