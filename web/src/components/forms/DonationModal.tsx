import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import { recordDonation } from '../../data/funds'
import { firestoreErrorWithHint } from '../../lib/firestore-errors'
import { donationSchema, type DonationValues } from '../../lib/validation'
import type { Fund } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'

interface DonationModalProps {
  open: boolean
  /** Funds that accept donations (open funds only). */
  funds: Fund[]
  /** Fund to select first. Empty string selects the Jumu'ah box. */
  initialFundId: string
  onClose: () => void
  onSaved: () => void
}

export function DonationModal({ open, funds, initialFundId, onClose, onSaved }: DonationModalProps) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DonationValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: { fundId: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), donorName: '', note: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ fundId: initialFundId, amount: '', date: format(new Date(), 'yyyy-MM-dd'), donorName: '', note: '' })
  }, [open, initialFundId, reset])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: DonationValues) {
    setServerError(null)
    const [year, month, day] = values.date.split('-').map(Number)
    const fund = funds.find((item) => item.id === values.fundId)
    try {
      await recordDonation(
        {
          fundId: fund ? fund.id : '',
          fundName: fund?.name ?? '',
          amount: Number(values.amount),
          date: new Date(year, month - 1, day),
          donorName: values.donorName,
          note: values.note,
        },
        { uid: profile?.uid ?? '', name: profile?.displayName ?? '' },
        t('funds.boxCategory'),
      )
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorWithHint(error, t, t('notices.permissionHint')))
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('funds.donationTitle')}
      description={t('funds.donationDescription')}
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Select label={t('funds.donationFund')} {...register('fundId')}>
          <option value="">{t('funds.box')}</option>
          {funds.map((fund) => (
            <option key={fund.id} value={fund.id}>{fund.name}</option>
          ))}
        </Select>
        <Input
          label={t('finance.amount')}
          inputMode="decimal"
          error={errors.amount?.message ? t(errors.amount.message) : undefined}
          {...register('amount')}
        />
        <Input
          type="date"
          label={t('finance.date')}
          error={errors.date?.message ? t(errors.date.message) : undefined}
          {...register('date')}
        />
        <Input
          label={t('funds.donor')}
          error={errors.donorName?.message ? t(errors.donorName.message) : undefined}
          {...register('donorName')}
        />
        <Input
          label={t('payments.note')}
          placeholder={t('payments.notePlaceholder')}
          error={errors.note?.message ? t(errors.note.message) : undefined}
          {...register('note')}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={isSubmitting}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  )
}
