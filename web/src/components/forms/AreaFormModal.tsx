import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { createArea, updateArea } from '../../data/areas'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { areaSchema, type AreaValues } from '../../lib/validation'
import type { Area } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Textarea } from '../ui/Textarea'

interface AreaFormModalProps {
  open: boolean
  area: Area | null
  onClose: () => void
  onSaved: () => void
}

export function AreaFormModal({
  open,
  area,
  onClose,
  onSaved,
}: AreaFormModalProps) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AreaValues>({
    resolver: zodResolver(areaSchema),
    defaultValues: { name: '', description: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ name: area?.name ?? '', description: area?.description ?? '' })
  }, [open, area, reset])

  const editing = Boolean(area)

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: AreaValues) {
    setServerError(null)
    try {
      if (area) {
        await updateArea(area.id, values)
      } else {
        await createArea(values)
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
        editing ? t('areas.form.editTitle') : t('areas.form.createTitle')
      }
      description={
        editing
          ? t('areas.form.editDescription')
          : t('areas.form.createDescription')
      }
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Input
          label={t('areas.form.name')}
          placeholder={t('areas.form.namePlaceholder')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
          {...register('name')}
        />
        <Textarea
          label={t('areas.form.description')}
          placeholder={t('areas.form.descriptionPlaceholder')}
          error={
            errors.description?.message
              ? t(errors.description.message)
              : undefined
          }
          {...register('description')}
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
