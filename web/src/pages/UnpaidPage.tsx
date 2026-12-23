import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { MessageCircle, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { HintCard } from '../components/HintCard'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Input } from '../components/ui/Input'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { useAreas } from '../data/use-areas'
import { useDues } from '../data/use-dues'
import { useFamilies } from '../data/use-families'
import { useHouses } from '../data/use-houses'
import { useMosqueSettings } from '../data/use-mosque-settings'
import { isValidPeriod } from '../lib/dues'
import { formatMoney } from '../lib/money'
import { groupUnpaidByFamily, telLink, whatsappLink } from '../lib/unpaid'

export function UnpaidPage() {
  const { t, i18n } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const { areas, status: areasStatus } = useAreas(!isPreview)
  const assignedIds = useMemo(() => areas.map((area) => area.id), [areas])
  const scope = useMemo(() => (role === 'admin' ? undefined : assignedIds), [role, assignedIds])
  const dataEnabled = !isPreview && areasStatus === 'ready' && (role === 'admin' || areas.length > 0)

  const [period, setPeriod] = useState(() => format(new Date(), 'yyyy-MM'))
  const [areaFilter, setAreaFilter] = useState('all')
  const [search, setSearch] = useState('')

  const { dues, status, reload } = useDues(period, scope, dataEnabled && isValidPeriod(period))
  const { families, status: familiesStatus } = useFamilies(scope, dataEnabled)
  const { houses } = useHouses(scope, dataEnabled)
  const { settings } = useMosqueSettings(!isPreview)

  const familyById = useMemo(() => new Map(families.map((f) => [f.id, f])), [families])
  const houseById = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses])
  const areaNames = useMemo(() => new Map(areas.map((a) => [a.id, a.name])), [areas])

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return groupUnpaidByFamily(dues).filter((row) => {
      if (areaFilter !== 'all' && row.areaId !== areaFilter) return false
      if (!query) return true
      const family = familyById.get(row.familyId)
      const house = houseById.get(row.houseId)
      return (
        (family?.familyName.toLowerCase().includes(query) ?? false) ||
        (family?.contactNumber ?? '').toLowerCase().includes(query) ||
        (house?.houseCode.toLowerCase().includes(query) ?? false)
      )
    })
  }, [dues, areaFilter, search, familyById, houseById])

  const totalOwed = rows.reduce((sum, row) => sum + row.owed, 0)

  function renderList() {
    if (status === 'error' || familiesStatus === 'error') {
      return (
        <ErrorState
          title={t('state.error.title')}
          description={t('state.error.description')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      )
    }
    if (status === 'loading' || familiesStatus === 'loading') {
      return <div className="flex justify-center py-10"><Spinner /></div>
    }
    if (rows.length === 0) {
      return <EmptyState title={t('unpaid.emptyTitle')} description={t('unpaid.emptyDescription')} />
    }
    return (
      <ul className="divide-y divide-slate-100">
        {rows.map((row) => {
          const family = familyById.get(row.familyId)
          const house = houseById.get(row.houseId)
          const areaName = areaNames.get(row.areaId)
          const amountLabel = formatMoney(row.owed, i18n.language)
          const reminder = t('unpaid.reminderText', {
            family: family?.familyName ?? '',
            amount: amountLabel,
            period,
            mosque: settings.mosqueName || t('receipt.mosqueName'),
          })
          const call = telLink(family?.contactNumber)
          const chat = whatsappLink(family?.contactNumber, reminder)
          return (
            <li key={row.familyId} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{family?.familyName ?? t('common.none')}</p>
                <p className="text-sm text-slate-500">
                  {[house?.houseCode, areaName].filter(Boolean).join(' - ') || t('common.none')}
                </p>
                <p className="mt-1 text-base font-semibold text-red-600">{amountLabel}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {call ? (
                  <a
                    href={call}
                    aria-label={t('unpaid.call')}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </a>
                ) : null}
                {chat ? (
                  <a
                    href={chat}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('unpaid.whatsapp')}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </a>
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
      <PageHeader
        title={t('unpaid.title')}
        subtitle={t('unpaid.subtitle', { count: rows.length, amount: formatMoney(totalOwed, i18n.language) })}
      />
      <HintCard id="unpaid" text={t('hint.unpaid')} />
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
              <option key={area.id} value={area.id}>{area.name}</option>
            ))}
          </Select>
        </div>
        {renderList()}
      </Card>
    </div>
  )
}
