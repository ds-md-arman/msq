import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { createFamily, updateFamily } from '../../data/families'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { familySchema, type FamilyValues } from '../../lib/validation'
import type { Area, Family, FamilyInput, House } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'

interface FamilyFormModalProps {
  open: boolean
  family: Family | null
  houses: House[]
  areas: Area[]
  defaultHouseId?: string
  onClose: () => void
  onSaved: () => void
}

export function FamilyFormModal({
  open,
  family,
  houses,
  areas,
  defaultHouseId,
  onClose,
  onSaved,
}: FamilyFormModalProps) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FamilyValues>({
    resolver: zodResolver(familySchema),
    defaultValues: { familyName: '', houseId: '', contactNumber: '' },
  })

  const areaNames = useMemo(
    () => new Map(areas.map((area) => [area.id, area.name])),
    [areas],
  )

  useEffect(() => {
    if (!open) return
    reset({
      familyName: family?.familyName ?? '',
      houseId: family?.houseId ?? defaultHouseId ?? houses[0]?.id ?? '',
      contactNumber: family?.contactNumber ?? '',
    })
  }, [open, family, defaultHouseId, houses, reset])

  const editing = Boolean(family)
  const noHouses = houses.length === 0

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: FamilyValues) {
    setServerError(null)
    const selectedHouse = houses.find((house) => house.id === values.houseId)
    if (!selectedHouse) {
      setServerError(t('validation.houseRequired'))
      return
    }
    const input: FamilyInput = {
      houseId: values.houseId,
      areaId: selectedHouse.areaId,
      familyName: values.familyName,
      contactNumber: values.contactNumber,
    }
    try {
      if (family) {
        await updateFamily(family.id, input)
      } else {
        await createFamily(input)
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
        editing ? t('families.form.editTitle') : t('families.form.createTitle')
      }
      description={
        editing
          ? t('families.form.editDescription')
          : t('families.form.createDescription')
      }
      size="md"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        {noHouses ? (
          <Alert tone="info">{t('families.form.noHouses')}</Alert>
        ) : null}
        <Input
          label={t('families.form.familyName')}
          placeholder={t('families.form.familyNamePlaceholder')}
          error={
            errors.familyName?.message
              ? t(errors.familyName.message)
              : undefined
          }
          {...register('familyName')}
        />
        <Select
          label={t('families.form.house')}
          error={errors.houseId?.message ? t(errors.houseId.message) : undefined}
          disabled={noHouses}
          {...register('houseId')}
        >
          <option value="">{t('families.form.housePlaceholder')}</option>
          {houses.map((house) => {
            const areaName = areaNames.get(house.areaId)
            return (
              <option key={house.id} value={house.id}>
                {areaName ? `${house.houseCode} - ${areaName}` : house.houseCode}
              </option>
            )
          })}
        </Select>
        <Input
          label={t('families.form.contactNumber')}
          placeholder={t('families.form.contactPlaceholder')}
          error={
            errors.contactNumber?.message
              ? t(errors.contactNumber.message)
              : undefined
          }
          {...register('contactNumber')}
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
          <Button type="submit" loading={isSubmitting} disabled={noHouses}>
            {editing ? t('common.save') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
