import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { FinancialEntryFormModal } from '../components/forms/FinancialEntryFormModal'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { useFinancialEntries } from '../data/use-financial-entries'
import { formatMoney } from '../lib/money'
import type { FinancialEntryType } from '../types/entities'

type TypeFilter = 'all' | FinancialEntryType

export function FinancePage() {
  const { t, i18n } = useTranslation()
  const isPreview = useIsPreview()
  const { entries, status, reload } = useFinancialEntries(!isPreview)
  const [filter, setFilter] = useState<TypeFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const filtered = useMemo(() => entries.filter((e) => filter === 'all' || e.type === filter), [entries, filter])
  const totals = useMemo(() => {
    return filtered.reduce((acc, e) => {
      if (e.type === 'income') acc.income += e.amount
      if (e.type === 'expense') acc.expense += e.amount
      if (e.type === 'reversal') acc.reversal += e.amount
      if (e.type === 'adjustment') acc.adjustment += e.amount
      return acc
    }, { income: 0, expense: 0, reversal: 0, adjustment: 0 })
  }, [filtered])

  function tone(type: FinancialEntryType): 'brand' | 'danger' | 'warning' | 'slate' {
    if (type === 'income') return 'brand'
    if (type === 'expense') return 'danger'
    if (type === 'reversal') return 'warning'
    return 'slate'
  }

  return (
    <div className="space-y-6">
      <PreviewNotice />
      <PageHeader title={t('finance.title')} subtitle={t('finance.subtitle')} actions={!isPreview ? <Button onClick={() => { setNotice(null); setFormOpen(true) }}>{t('finance.addEntry')}</Button> : undefined} />
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><div className="p-4"><p className="text-xs text-slate-500">{t('finance.types.income')}</p><p className="mt-1 text-lg font-semibold text-slate-900">{formatMoney(totals.income, i18n.language)}</p></div></Card>
        <Card><div className="p-4"><p className="text-xs text-slate-500">{t('finance.types.expense')}</p><p className="mt-1 text-lg font-semibold text-slate-900">{formatMoney(totals.expense, i18n.language)}</p></div></Card>
        <Card><div className="p-4"><p className="text-xs text-slate-500">{t('finance.types.reversal')}</p><p className="mt-1 text-lg font-semibold text-slate-900">{formatMoney(totals.reversal, i18n.language)}</p></div></Card>
        <Card><div className="p-4"><p className="text-xs text-slate-500">{t('finance.types.adjustment')}</p><p className="mt-1 text-lg font-semibold text-slate-900">{formatMoney(totals.adjustment, i18n.language)}</p></div></Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Select aria-label={t('finance.type')} value={filter} onChange={(e) => setFilter(e.target.value as TypeFilter)} className="sm:w-48">
            <option value="all">{t('filters.allStatus')}</option>
            <option value="income">{t('finance.types.income')}</option>
            <option value="expense">{t('finance.types.expense')}</option>
            <option value="reversal">{t('finance.types.reversal')}</option>
            <option value="adjustment">{t('finance.types.adjustment')}</option>
          </Select>
          <p className="text-sm text-slate-500">{t('finance.immutableHint')}</p>
        </div>
        {isPreview ? <EmptyState title={t('state.preview.title')} description={t('state.preview.description')} /> : status === 'loading' ? <div className="flex justify-center py-10"><Spinner /></div> : status === 'error' ? <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reload} /> : filtered.length === 0 ? <EmptyState title={t('finance.emptyTitle')} description={t('finance.emptyDescription')} /> : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-slate-900">{entry.category}</p>
                    <Badge tone={tone(entry.type)}>{t(`finance.types.${entry.type}`)}</Badge>
                  </div>
                  <p className="text-sm text-slate-500">{format(entry.date.toDate(), 'dd MMM yyyy')}{entry.referenceId ? ` • ${t('finance.referenceId')}: ${entry.referenceId}` : ''}</p>
                  {entry.note ? <p className="text-xs text-slate-500">{entry.note}</p> : null}
                </div>
                <p className="font-semibold text-slate-900">{formatMoney(entry.amount, i18n.language)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <FinancialEntryFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); setNotice(t('common.saved')); reload() }} />
    </div>
  )
}
