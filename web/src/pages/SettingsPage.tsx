import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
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
import { CALC_METHODS, PRAYER_CITIES, type JamatTimes } from '../lib/prayer-times'
import { mosqueSettingsSchema, type MosqueSettingsValues } from '../lib/validation'

interface Notice {
  tone: 'success' | 'error'
  message: string
}

const JAMAT_FIELDS = [
  { field: 'jamatFajr', key: 'fajr' },
  { field: 'jamatDhuhr', key: 'dhuhr' },
  { field: 'jamatAsr', key: 'asr' },
  { field: 'jamatMaghrib', key: 'maghrib' },
  { field: 'jamatIsha', key: 'isha' },
  { field: 'jamatJumuah', key: 'jumuah' },
] as const

const EMPTY_FORM: MosqueSettingsValues = {
  mosqueName: DEFAULT_MOSQUE_SETTINGS.mosqueName,
  address: DEFAULT_MOSQUE_SETTINGS.address,
  contactNumber: DEFAULT_MOSQUE_SETTINGS.contactNumber,
  currency: DEFAULT_MOSQUE_SETTINGS.currency,
  defaultLanguage: DEFAULT_MOSQUE_SETTINGS.defaultLanguage,
  city: DEFAULT_MOSQUE_SETTINGS.city,
  latitude: String(DEFAULT_MOSQUE_SETTINGS.latitude),
  longitude: String(DEFAULT_MOSQUE_SETTINGS.longitude),
  calcMethod: DEFAULT_MOSQUE_SETTINGS.calcMethod,
  asrMadhab: DEFAULT_MOSQUE_SETTINGS.asrMadhab,
  jamatFajr: '',
  jamatDhuhr: '',
  jamatAsr: '',
  jamatMaghrib: '',
  jamatIsha: '',
  jamatJumuah: '',
}

function cityFor(settings: { city?: string; latitude?: number; longitude?: number }): string {
  if (settings.city) return settings.city
  const match = PRAYER_CITIES.find(
    (c) => c.latitude === settings.latitude && c.longitude === settings.longitude,
  )
  return match ? match.key : settings.latitude === undefined ? 'dhaka' : 'custom'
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
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MosqueSettingsValues>({
    resolver: zodResolver(mosqueSettingsSchema),
    defaultValues: EMPTY_FORM,
  })
  const city = useWatch({ control, name: 'city' })

  useEffect(() => {
    if (status !== 'ready') return
    reset({
      mosqueName: settings.mosqueName,
      address: settings.address,
      contactNumber: settings.contactNumber,
      currency: settings.currency,
      defaultLanguage: settings.defaultLanguage,
      city: cityFor(settings),
      latitude: String(settings.latitude ?? DEFAULT_MOSQUE_SETTINGS.latitude),
      longitude: String(settings.longitude ?? DEFAULT_MOSQUE_SETTINGS.longitude),
      calcMethod: settings.calcMethod ?? DEFAULT_MOSQUE_SETTINGS.calcMethod,
      asrMadhab: settings.asrMadhab ?? DEFAULT_MOSQUE_SETTINGS.asrMadhab,
      jamatFajr: settings.jamat?.fajr ?? '',
      jamatDhuhr: settings.jamat?.dhuhr ?? '',
      jamatAsr: settings.jamat?.asr ?? '',
      jamatMaghrib: settings.jamat?.maghrib ?? '',
      jamatIsha: settings.jamat?.isha ?? '',
      jamatJumuah: settings.jamat?.jumuah ?? '',
    })
  }, [status, settings, reset])

  function handleCityChange(key: string) {
    const preset = PRAYER_CITIES.find((c) => c.key === key)
    if (!preset) return
    setValue('latitude', String(preset.latitude), { shouldValidate: true })
    setValue('longitude', String(preset.longitude), { shouldValidate: true })
  }

  async function onSubmit(values: MosqueSettingsValues) {
    setNotice(null)
    try {
      const jamat: JamatTimes = {}
      for (const { field, key } of JAMAT_FIELDS) {
        if (values[field]) jamat[key] = values[field]
      }
      await saveMosqueSettings({
        mosqueName: values.mosqueName,
        address: values.address,
        contactNumber: values.contactNumber,
        currency: values.currency,
        defaultLanguage: values.defaultLanguage,
        city: values.city,
        latitude: Number(values.latitude),
        longitude: Number(values.longitude),
        calcMethod: values.calcMethod,
        asrMadhab: values.asrMadhab,
        jamat,
      })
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
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900">{t('prayer.settingsTitle')}</h2>
              <p className="mt-1 text-sm text-slate-500">{t('prayer.settingsDescription')}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label={t('prayer.city')}
                  disabled={disabled}
                  {...register('city', { onChange: (e) => handleCityChange(e.target.value) })}
                >
                  {PRAYER_CITIES.map((c) => (
                    <option key={c.key} value={c.key}>{t(`prayer.city.${c.key}`)}</option>
                  ))}
                  <option value="custom">{t('prayer.cityCustom')}</option>
                </Select>
                <Select label={t('prayer.method')} disabled={disabled} {...register('calcMethod')}>
                  {CALC_METHODS.map((m) => (
                    <option key={m} value={m}>{t(`prayer.method.${m}`)}</option>
                  ))}
                </Select>
                <Select label={t('prayer.asrMadhab')} disabled={disabled} {...register('asrMadhab')}>
                  <option value="hanafi">{t('prayer.hanafi')}</option>
                  <option value="shafi">{t('prayer.shafi')}</option>
                </Select>
                {city === 'custom' ? (
                  <>
                    <Input
                      label={t('prayer.latitude')}
                      inputMode="decimal"
                      error={errors.latitude?.message ? t(errors.latitude.message) : undefined}
                      disabled={disabled}
                      {...register('latitude')}
                    />
                    <Input
                      label={t('prayer.longitude')}
                      inputMode="decimal"
                      error={errors.longitude?.message ? t(errors.longitude.message) : undefined}
                      disabled={disabled}
                      {...register('longitude')}
                    />
                  </>
                ) : null}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{t('prayer.jamatTitle')}</h3>
                <p className="mb-3 mt-1 text-sm text-slate-500">{t('prayer.jamatHint')}</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  {JAMAT_FIELDS.map(({ field, key }) => (
                    <Input
                      key={field}
                      type="time"
                      label={t(`prayer.${key}`)}
                      error={errors[field]?.message ? t(errors[field]?.message as string) : undefined}
                      disabled={disabled}
                      {...register(field)}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  )
}
