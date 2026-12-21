import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import {
  createContributionType,
  updateContributionType,
} from '../../data/contribution-types'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import {
  contributionTypeSchema,
  type ContributionTypeValues,
} from '../../lib/validation'
import type { ContributionType } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'

interface ContributionTypeFormModalProps {
  open: boolean
  contributionType: ContributionType | null
  onClose: () => void
  onSaved: () => void
}

export function ContributionTypeFormModal({
  open,
  contributionType,
  onClose,
  onSaved,
}: ContributionTypeFormModalProps) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContributionTypeValues>({
    resolver: zodResolver(contributionTypeSchema),
    defaultValues: { name: '', defaultAmount: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({
      name: contributionType?.name ?? '',
      defaultAmount: contributionType
        ? String(contributionType.defaultAmount)
        : '',
    })
  }, [open, contributionType, reset])

  const editing = Boolean(contributionType)

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: ContributionTypeValues) {
    setServerError(null)
    const input = {
      name: values.name,
      defaultAmount: Number(values.defaultAmount),
    }
    try {
      if (contributionType) {
        await updateContributionType(contributionType.id, input)
      } else {
        await createContributionType(input)
      }
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorMessage(error, t))
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        editing
          ? t('contributionTypes.form.editTitle')
          : t('contributionTypes.form.createTitle')
      }
      description={
        editing
          ? t('contributionTypes.form.editDescription')
          : t('contributionTypes.form.createDescription')
      }
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Input
          label={t('contributionTypes.form.name')}
          placeholder={t('contributionTypes.form.namePlaceholder')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
          {...register('name')}
        />
        <Input
          label={t('contributionTypes.form.amount')}
          placeholder={t('contributionTypes.form.amountPlaceholder')}
          inputMode="decimal"
          autoComplete="off"
          hint={t('contributionTypes.form.monthlyNote')}
          error={
            errors.defaultAmount?.message
              ? t(errors.defaultAmount.message)
              : undefined
          }
          {...register('defaultAmount')}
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
          <Button type="submit" loading={isSubmitting}>
            {editing ? t('common.save') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
