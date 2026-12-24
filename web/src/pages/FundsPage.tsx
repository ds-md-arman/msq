import { useState } from 'react'
import { PiggyBank } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { DonationModal } from '../components/forms/DonationModal'
import { FundFormModal } from '../components/forms/FundFormModal'
import { PageHeader } from '../components/PageHeader'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Spinner } from '../components/ui/Spinner'
import { setFundActive } from '../data/funds'
import { useFunds } from '../data/use-funds'
import { firestoreErrorWithHint } from '../lib/firestore-errors'
import { fundProgress } from '../lib/fund-progress'
import { formatMoney } from '../lib/money'
import type { Fund } from '../types/entities'

interface Flash {
  tone: 'success' | 'error'
  message: string
}

export function FundsPage() {
  const { t, i18n } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const isAdmin = role === 'admin' && !isPreview
  const [params, setParams] = useSearchParams()
  const { funds, status, reload } = useFunds(!isPreview)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Fund | null>(null)
  // `?box=1` (from the home screen shortcut) opens the Jumu'ah box form straight away.
  const [donationFor, setDonationFor] = useState<string | null>(
    isAdmin && params.get('box') === '1' ? '' : null,
  )
  const [flash, setFlash] = useState<Flash | null>(null)
  const openFunds = funds.filter((fund) => fund.active)

  function closeDonation() {
    setDonationFor(null)
    if (params.has('box')) setParams({}, { replace: true })
  }

  function handleFundSaved() {
    setFormOpen(false)
    setEditing(null)
    reload()
    setFlash({ tone: 'success', message: t('common.saved') })
  }

  function handleDonationSaved() {
    closeDonation()
    reload()
    setFlash({ tone: 'success', message: t('funds.donationSaved') })
  }

  async function toggleActive(fund: Fund) {
    try {
      await setFundActive(fund.id, !fund.active)
      reload()
    } catch (error) {
      setFlash({ tone: 'error', message: firestoreErrorWithHint(error, t, t('notices.permissionHint')) })
    }
  }

  function content() {
    if (isPreview) return <EmptyState title={t('state.preview.title')} description={t('state.preview.description')} />
    if (status === 'loading') return <div className="flex justify-center py-10"><Spinner /></div>
    if (status === 'error') {
      return <ErrorState title={t('state.error.title')} description={t('notices.permissionHint')} retryLabel={t('common.retry')} onRetry={reload} />
    }
    if (funds.length === 0) {
      return (
        <EmptyState
          title={t('funds.emptyTitle')}
          description={t('funds.emptyDescription')}
          action={isAdmin ? <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true) }}>{t('funds.new')}</Button> : undefined}
        />
      )
    }
    return (
      <ul className="divide-y divide-slate-100">
        {funds.map((fund) => {
          const progress = fundProgress(fund.raised, fund.goal)
          return (
            <li key={fund.id} className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <PiggyBank className="h-5 w-5 text-brand-600" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">{fund.name}</h2>
                {fund.active ? null : <Badge tone="slate">{t('funds.closed')}</Badge>}
                {progress.reached ? <Badge tone="brand">{t('funds.reached')}</Badge> : null}
              </div>
              <div>
                <p className="text-xl font-semibold text-slate-900">
                  {formatMoney(fund.raised, i18n.language)}
                  {progress.hasGoal ? (
                    <span className="text-sm font-normal text-slate-500"> {t('funds.goalOf', { goal: formatMoney(fund.goal, i18n.language) })}</span>
                  ) : null}
                </p>
                {progress.hasGoal ? (
                  <>
                    <div
                      className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress.percent}
                    >
                      <div className="h-full rounded-full bg-brand-600" style={{ width: `${progress.percent}%` }} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {progress.percent}%{progress.reached ? '' : ` · ${t('funds.remaining', { amount: formatMoney(progress.remaining, i18n.language) })}`}
                    </p>
                  </>
                ) : null}
              </div>
              {isAdmin ? (
                <div className="flex flex-wrap gap-2">
                  {fund.active ? <Button size="sm" onClick={() => setDonationFor(fund.id)}>{t('funds.addDonation')}</Button> : null}
                  <Button size="sm" variant="secondary" onClick={() => { setEditing(fund); setFormOpen(true) }}>{t('common.edit')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => void toggleActive(fund)}>
                    {fund.active ? t('funds.close') : t('funds.reopen')}
                  </Button>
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
      <PageHeader
        title={t('funds.title')}
        subtitle={t('funds.subtitle')}
        actions={isAdmin ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setDonationFor('')}>{t('funds.box')}</Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); setFlash(null) }}>{t('funds.new')}</Button>
          </div>
        ) : undefined}
      />
      {flash ? <Alert tone={flash.tone}>{flash.message}</Alert> : null}
      <Card>{content()}</Card>
      <FundFormModal open={formOpen} fund={editing} onClose={() => setFormOpen(false)} onSaved={handleFundSaved} />
      <DonationModal
        open={donationFor !== null}
        funds={openFunds}
        initialFundId={donationFor ?? ''}
        onClose={closeDonation}
        onSaved={handleDonationSaved}
      />
    </div>
  )
}
