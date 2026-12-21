import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import {
  PaymentError,
  recordCollection,
  type RecordCollectionResult,
} from '../../data/payments'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { formatMoney } from '../../lib/money'
import { paymentMethodRequiresReference } from '../../lib/payments'
import {
  collectionSchema,
  type CollectionValues,
} from '../../lib/validation'
import { PAYMENT_METHODS } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'

export interface CollectionTarget {
  familyId: string
  houseId: string
  areaId: string
  familyName: string
  houseLabel: string
  contributionTypeId: string
  typeName: string
  period: string
  expectedAmount: number
}

interface RecordCollectionModalProps {
  open: boolean
  target: CollectionTarget | null
  onClose: () => void
  onRecorded: (result: RecordCollectionResult) => void
}

function todayValue(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function RecordCollectionModal({
  open,
  target,
  onClose,
  onRecorded,
}: RecordCollectionModalProps) {
  const { t, i18n } = useTranslation()
  const { profile } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CollectionValues>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      paymentMethod: 'cash',
      collectedOn: todayValue(),
      reference: '',
      note: '',
    },
  })

  const selectedMethod = useWatch({ control, name: 'paymentMethod' })

  useEffect(() => {
    if (!open || !target) return
    reset({
      paymentMethod: 'cash',
      collectedOn: todayValue(),
      reference: '',
      note: '',
    })
  }, [open, target, reset])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: CollectionValues) {
    setServerError(null)
    if (!target || !profile) {
      setServerError(t('errors.generic'))
      return
    }

    try {
      const result = await recordCollection({
        familyId: target.familyId,
        houseId: target.houseId,
        areaId: target.areaId,
        contributionTypeId: target.contributionTypeId,
        period: target.period,
        paymentMethod: values.paymentMethod,
        collectedAt: new Date(`${values.collectedOn}T00:00:00`),
        reference: values.reference || undefined,
        note: values.note || undefined,
        collector: {
          uid: profile.uid,
          name: profile.displayName,
        },
      })
      onRecorded(result)
    } catch (error) {
      if (error instanceof PaymentError) {
        setServerError(t(`payments.errors.${error.code}`))
        return
      }
      setServerError(firestoreErrorMessage(error, t))
    }
  }

  const requiresReference = paymentMethodRequiresReference(selectedMethod)

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('payments.recordTitle')}
      description={t('payments.recordDescription')}
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}

        {target ? (
          <div className="space-y-2 rounded-lg bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-slate-900">{target.familyName}</p>
              <p className="text-sm text-slate-500">{target.period}</p>
            </div>
            <p className="text-sm text-slate-500">
              {target.houseLabel}
              {target.typeName ? ` - ${target.typeName}` : ''}
            </p>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="text-sm text-slate-500">
                {t('payments.amount')}
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(target.expectedAmount, i18n.language)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t('payments.onePaymentHint')}
            </p>
          </div>
        ) : null}

        <Select
          label={t('payments.method')}
          error={
            errors.paymentMethod?.message
              ? t(errors.paymentMethod.message)
              : undefined
          }
          {...register('paymentMethod')}
        >
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {t(`payments.methods.${method}`)}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          label={t('payments.collectedOn')}
          max={todayValue()}
          error={
            errors.collectedOn?.message
              ? t(errors.collectedOn.message)
              : undefined
          }
          {...register('collectedOn')}
        />
        <Input
          label={t('payments.reference')}
          placeholder={t('payments.referencePlaceholder')}
          autoComplete="off"
          hint={
            requiresReference
              ? t('payments.referenceRequiredHint')
              : t('common.optional')
          }
          error={
            errors.reference?.message
              ? t(errors.reference.message)
              : undefined
          }
          {...register('reference')}
        />
        <Textarea
          label={t('payments.note')}
          placeholder={t('payments.notePlaceholder')}
          rows={2}
          error={errors.note?.message ? t(errors.note.message) : undefined}
          {...register('note')}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={isSubmitting} disabled={!target}>
            {t('payments.collect')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
