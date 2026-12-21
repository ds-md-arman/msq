import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { createHouse, updateHouse } from '../../data/houses'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { houseSchema, type HouseValues } from '../../lib/validation'
import type { Area, House, HouseInput } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'

interface HouseFormModalProps {
  open: boolean
  house: House | null
  areas: Area[]
  onClose: () => void
  onSaved: () => void
}

export function HouseFormModal({
  open,
  house,
  areas,
  onClose,
  onSaved,
}: HouseFormModalProps) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HouseValues>({
    resolver: zodResolver(houseSchema),
    defaultValues: { houseCode: '', areaId: '', address: '' },
  })

  useEffect(() => {
    if (!open) return
    const defaultAreaId =
      areas.find((area) => area.active)?.id ?? areas[0]?.id ?? ''
    reset({
      houseCode: house?.houseCode ?? '',
      areaId: house?.areaId ?? defaultAreaId,
      address: house?.address ?? '',
    })
  }, [open, house, areas, reset])

  const editing = Boolean(house)
  const noAreas = areas.length === 0

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: HouseValues) {
    setServerError(null)
    const input: HouseInput = {
      houseCode: values.houseCode,
      areaId: values.areaId,
      address: values.address,
    }
    try {
      if (house) {
        await updateHouse(house.id, input, house.areaId)
      } else {
        await createHouse(input)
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
        editing ? t('houses.form.editTitle') : t('houses.form.createTitle')
      }
      description={
        editing
          ? t('houses.form.editDescription')
          : t('houses.form.createDescription')
      }
      size="md"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        {noAreas ? <Alert tone="info">{t('houses.form.noAreas')}</Alert> : null}
        <Input
          label={t('houses.form.houseCode')}
          placeholder={t('houses.form.houseCodePlaceholder')}
          error={
            errors.houseCode?.message
              ? t(errors.houseCode.message)
              : undefined
          }
          {...register('houseCode')}
        />
        <Select
          label={t('houses.form.area')}
          error={errors.areaId?.message ? t(errors.areaId.message) : undefined}
          disabled={noAreas}
          {...register('areaId')}
        >
          <option value="">{t('houses.form.areaPlaceholder')}</option>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.active
                ? area.name
                : `${area.name} (${t('common.inactive')})`}
            </option>
          ))}
        </Select>
        <Textarea
          label={t('houses.form.address')}
          placeholder={t('houses.form.addressPlaceholder')}
          error={errors.address?.message ? t(errors.address.message) : undefined}
          {...register('address')}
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
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={noAreas}
          >
            {editing ? t('common.save') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
