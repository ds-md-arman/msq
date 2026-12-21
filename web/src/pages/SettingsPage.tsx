import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader } from '../components/ui/Card'
import { ErrorState } from '../components/ui/ErrorState'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { DEFAULT_MOSQUE_SETTINGS, saveMosqueSettings } from '../data/mosque-settings'
import { useMosqueSettings } from '../data/use-mosque-settings'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import { mosqueSettingsSchema, type MosqueSettingsValues } from '../lib/validation'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const isPreview = useIsPreview()
  const { settings, status, reload } = useMosqueSettings(!isPreview)
  const [notice, setNotice] = useState<Notice | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MosqueSettingsValues>({
    resolver: zodResolver(mosqueSettingsSchema),
    defaultValues: DEFAULT_MOSQUE_SETTINGS,
  })

  useEffect(() => {
    if (status !== 'ready') return
    reset({
      mosqueName: settings.mosqueName,
      address: settings.address,
      contactNumber: settings.contactNumber,
      currency: settings.currency,
      defaultLanguage: settings.defaultLanguage,
    })
  }, [status, settings, reset])

  async function onSubmit(values: MosqueSettingsValues) {
    setNotice(null)
    try {
      await saveMosqueSettings(values)
      await i18n.changeLanguage(values.defaultLanguage)
      reload()
      setNotice({ tone: 'success', message: t('common.saved') })
    } catch (error) {
      setNotice({ tone: 'error', message: firestoreErrorMessage(error, t) })
    }
  }

  const disabled = isPreview || isSubmitting

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        actions={
          <Button type="submit" form="settings-form" loading={isSubmitting} disabled={isPreview}>
            {t('common.save')}
          </Button>
        }
      />
      <PreviewNotice />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      {status === 'error' ? (
        <Card>
          <ErrorState
            title={t('state.error.title')}
            description={t('state.error.description')}
            retryLabel={t('common.retry')}
            onRetry={reload}
          />
        </Card>
      ) : status === 'loading' && !isPreview ? (
        <Card><div className="flex justify-center py-10"><Spinner /></div></Card>
      ) : (
        <form id="settings-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900">{t('settings.mosque.title')}</h2>
              <p className="mt-1 text-sm text-slate-500">{t('settings.mosque.description')}</p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('settings.mosque.name')}
                placeholder={t('settings.mosque.namePlaceholder')}
                error={errors.mosqueName?.message ? t(errors.mosqueName.message) : undefined}
                disabled={disabled}
                {...register('mosqueName')}
              />
              <Input
                label={t('settings.mosque.contactNumber')}
                placeholder={t('settings.mosque.contactPlaceholder')}
                error={errors.contactNumber?.message ? t(errors.contactNumber.message) : undefined}
                disabled={disabled}
                {...register('contactNumber')}
              />
              <Input
                label={t('settings.mosque.address')}
                placeholder={t('settings.mosque.addressPlaceholder')}
                error={errors.address?.message ? t(errors.address.message) : undefined}
                disabled={disabled}
                className="sm:col-span-2"
                {...register('address')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900">{t('settings.preferences.title')}</h2>
              <p className="mt-1 text-sm text-slate-500">{t('settings.preferences.description')}</p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Select
                label={t('settings.preferences.currency')}
                error={errors.currency?.message ? t(errors.currency.message) : undefined}
                disabled={disabled}
                {...register('currency')}
              >
                <option value="BDT">BDT (৳)</option>
              </Select>
              <Select
                label={t('settings.preferences.defaultLanguage')}
                error={errors.defaultLanguage?.message ? t(errors.defaultLanguage.message) : undefined}
                disabled={disabled}
                {...register('defaultLanguage')}
              >
                <option value="en">{t('settings.preferences.language.en')}</option>
                <option value="bn">{t('settings.preferences.language.bn')}</option>
              </Select>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  )
}
