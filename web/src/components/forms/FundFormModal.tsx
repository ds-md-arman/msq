import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import { createFund, updateFund } from '../../data/funds'
import { parseGoal } from '../../lib/fund-progress'
import { firestoreErrorWithHint } from '../../lib/firestore-errors'
import { fundSchema, type FundValues } from '../../lib/validation'
import type { Fund } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'

interface FundFormModalProps {
  open: boolean
  fund: Fund | null
  onClose: () => void
  onSaved: () => void
}

export function FundFormModal({ open, fund, onClose, onSaved }: FundFormModalProps) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FundValues>({
    resolver: zodResolver(fundSchema),
    defaultValues: { name: '', goal: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ name: fund?.name ?? '', goal: fund && fund.goal > 0 ? String(fund.goal) : '' })
  }, [open, fund, reset])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: FundValues) {
    setServerError(null)
    const input = { name: values.name, goal: parseGoal(values.goal) }
    try {
      if (fund) await updateFund(fund.id, input)
      else await createFund(input, { uid: profile?.uid ?? '' })
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorWithHint(error, t, t('notices.permissionHint')))
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={fund ? t('funds.editTitle') : t('funds.createTitle')}
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Input
          label={t('funds.name')}
          placeholder={t('funds.namePlaceholder')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
          {...register('name')}
        />
        <Input
          label={t('funds.goal')}
          inputMode="decimal"
          hint={t('funds.goalHint')}
          error={errors.goal?.message ? t(errors.goal.message) : undefined}
          {...register('goal')}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {fund ? t('common.save') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
