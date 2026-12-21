import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import { createFinancialEntry } from '../../data/financial-entries'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { financialEntrySchema, type FinancialEntryValues } from '../../lib/validation'
import { FINANCIAL_ENTRY_TYPES } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'

interface Props {
  open: boolean
  onClose: () => void
  onSaved: () => void
  defaultType?: FinancialEntryValues['type']
  defaultReferenceId?: string
  lockCorrection?: boolean
}

export function FinancialEntryFormModal({ open, onClose, onSaved, defaultType = 'income', defaultReferenceId = '', lockCorrection = false }: Props) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FinancialEntryValues>({
    resolver: zodResolver(financialEntrySchema),
    defaultValues: { type: defaultType, category: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), referenceId: defaultReferenceId, note: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ type: defaultType, category: defaultType === 'reversal' ? 'payment_reversal' : defaultType === 'adjustment' ? 'payment_adjustment' : '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), referenceId: defaultReferenceId, note: '' })
  }, [open, defaultType, defaultReferenceId, reset])

  async function onSubmit(values: FinancialEntryValues) {
    setServerError(null)
    if (!profile) { setServerError(t('errors.generic')); return }
    try {
      await createFinancialEntry({
        type: values.type,
        category: values.category,
        amount: Number(values.amount),
        date: new Date(`${values.date}T00:00:00`),
        referenceId: values.referenceId || undefined,
        note: values.note || undefined,
      }, { uid: profile.uid, name: profile.displayName })
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorMessage(error, t))
    }
  }

  return (
    <Modal open={open} onClose={() => { setServerError(null); onClose() }} title={lockCorrection ? t('finance.recordCorrection') : t('finance.addEntry')} description={lockCorrection ? t('finance.correctionDescription') : t('finance.addEntryDescription')} size="sm" dismissible={!isSubmitting}>
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Select label={t('finance.type')} error={errors.type?.message ? t(errors.type.message) : undefined} disabled={lockCorrection} {...register('type')}>
          {(lockCorrection ? (['reversal', 'adjustment'] as const) : FINANCIAL_ENTRY_TYPES).map((type) => (
            <option key={type} value={type}>{t(`finance.types.${type}`)}</option>
          ))}
        </Select>
        <Input label={t('finance.category')} placeholder={t('finance.categoryPlaceholder')} error={errors.category?.message ? t(errors.category.message) : undefined} {...register('category')} />
        <Input label={t('finance.amount')} placeholder={t('contributionTypes.form.amountPlaceholder')} inputMode="decimal" error={errors.amount?.message ? t(errors.amount.message) : undefined} {...register('amount')} />
        <Input type="date" label={t('finance.date')} error={errors.date?.message ? t(errors.date.message) : undefined} {...register('date')} />
        <Input label={t('finance.referenceId')} placeholder={t('finance.referenceIdPlaceholder')} hint={lockCorrection ? t('finance.referenceRequiredHint') : t('common.optional')} error={errors.referenceId?.message ? t(errors.referenceId.message) : undefined} {...register('referenceId')} />
        <Textarea label={t('payments.note')} placeholder={t('payments.notePlaceholder')} rows={2} error={errors.note?.message ? t(errors.note.message) : undefined} {...register('note')} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={() => { setServerError(null); onClose() }} disabled={isSubmitting}>{t('common.cancel')}</Button>
          <Button type="submit" loading={isSubmitting}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  )
}
