import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import {
  generateDues,
  type GenerateDuesResult,
} from '../../data/dues'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { formatMoney } from '../../lib/money'
import {
  generateDuesSchema,
  type GenerateDuesValues,
} from '../../lib/validation'
import type { ContributionType, Family } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'

interface GenerateDuesModalProps {
  open: boolean
  families: Family[]
  types: ContributionType[]
  defaultPeriod: string
  onClose: () => void
  onGenerated: (result: GenerateDuesResult) => void
}

export function GenerateDuesModal({
  open,
  families,
  types,
  defaultPeriod,
  onClose,
  onGenerated,
}: GenerateDuesModalProps) {
  const { t, i18n } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<GenerateDuesValues>({
    resolver: zodResolver(generateDuesSchema),
    defaultValues: { contributionTypeId: '', period: defaultPeriod },
  })

  const activeFamilies = families.filter((family) => family.active)
  const noTypes = types.length === 0
  const noFamilies = activeFamilies.length === 0
  const selectedTypeId = useWatch({ control, name: 'contributionTypeId' })
  const selectedType = types.find((type) => type.id === selectedTypeId)

  useEffect(() => {
    if (!open) return
    reset({
      contributionTypeId:
        types.find((type) => type.active)?.id ?? types[0]?.id ?? '',
      period: defaultPeriod,
    })
  }, [open, types, defaultPeriod, reset])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: GenerateDuesValues) {
    setServerError(null)
    const contributionType = types.find(
      (type) => type.id === values.contributionTypeId,
    )
    if (!contributionType) {
      setServerError(t('validation.typeRequired'))
      return
    }
    if (!contributionType.active) {
      setServerError(t('dues.inactiveType'))
      return
    }
    try {
      const result = await generateDues({
        families,
        contributionType,
        period: values.period,
      })
      onGenerated(result)
    } catch (error) {
      setServerError(firestoreErrorMessage(error, t))
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('dues.generateTitle')}
      description={t('dues.generateDescription')}
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        {noTypes ? <Alert tone="info">{t('dues.noTypes')}</Alert> : null}
        {noFamilies ? <Alert tone="info">{t('dues.noFamilies')}</Alert> : null}
        <Select
          label={t('dues.generateType')}
          error={
            errors.contributionTypeId?.message
              ? t(errors.contributionTypeId.message)
              : undefined
          }
          disabled={noTypes}
          {...register('contributionTypeId')}
        >
          <option value="">{t('dues.generateTypePlaceholder')}</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.active
                ? type.name
                : `${type.name} (${t('common.inactive')})`}
            </option>
          ))}
        </Select>
        <Input
          type="month"
          label={t('dues.period')}
          error={errors.period?.message ? t(errors.period.message) : undefined}
          {...register('period')}
        />
        <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
          <p className="text-xs font-medium text-slate-500">
            {t('dues.generateExpected')}
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {selectedType
              ? formatMoney(selectedType.defaultAmount, i18n.language)
              : '—'}
          </p>
        </div>
        <p className="text-sm text-slate-500">{t('dues.generateExistingHint')}</p>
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
            disabled={noTypes || noFamilies}
          >
            {t('dues.generate')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
