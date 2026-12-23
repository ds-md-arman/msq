import { useMemo } from 'react'
import { Moon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../lib/utils'
import {
  computeDayTimes,
  formatClock,
  formatClockText,
  isFriday,
  isRamadan,
  nextPrayer,
  PRAYER_ORDER,
  splitDuration,
  type JamatTimes,
  type PrayerConfig,
  type PrayerKey,
} from '../lib/prayer-times'
import { useNow } from '../lib/use-now'
import { Card } from './ui/Card'

interface PrayerTimesCardProps {
  config: PrayerConfig
  jamat?: JamatTimes
  locationSet: boolean
}

export function PrayerTimesCard({ config, jamat, locationSet }: PrayerTimesCardProps) {
  const { t, i18n } = useTranslation()
  const now = useNow()
  const locale = i18n.language
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  const times = useMemo(
    () => computeDayTimes(now, config),
    // recompute once per calendar day or when settings change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey, config.latitude, config.longitude, config.method, config.asr],
  )
  const next = nextPrayer(now, config)
  const friday = isFriday(now)
  const ramadan = isRamadan(now)
  const left = splitDuration(next.time.getTime() - now.getTime())

  const countdown = [
    left.hours > 0 ? t('prayer.hoursShort', { count: left.hours }) : '',
    t('prayer.minutesShort', { count: left.minutes }),
  ].filter(Boolean).join(' ')

  function label(key: PrayerKey): string {
    return key === 'dhuhr' && friday ? t('prayer.jumuah') : t(`prayer.${key}`)
  }

  function jamatFor(key: PrayerKey): string {
    const value = key === 'dhuhr' && friday ? (jamat?.jumuah ?? jamat?.dhuhr) : jamat?.[key]
    return formatClockText(value, locale)
  }

  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-700 px-5 py-4 text-white">
        <p className="text-sm text-brand-100">{t('prayer.title')}</p>
        <p className="mt-1 text-xl font-semibold">
          {t('prayer.next', { name: label(next.key), time: formatClock(next.time, locale) })}
        </p>
        <p className="text-sm text-brand-100">{t('prayer.in', { time: countdown })}</p>
      </div>
      <div className="grid grid-cols-5 divide-x divide-slate-100">
        {PRAYER_ORDER.map((key) => {
          const isNext = key === next.key
          const jamatText = jamatFor(key)
          return (
            <div key={key} className={cn('px-1 py-3 text-center sm:px-3', isNext && 'bg-brand-50')}>
              <p className={cn('text-xs font-medium sm:text-sm', isNext ? 'text-brand-800' : 'text-slate-500')}>
                {label(key)}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 sm:text-base">
                {formatClock(times[key], locale, false)}
              </p>
              {jamatText ? (
                <p className="mt-1 text-xs text-slate-500">
                  {t('prayer.jamat')} {jamatText}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
      {ramadan ? (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          <span className="inline-flex items-center gap-2">
            <Moon className="h-4 w-4" aria-hidden="true" />
            {t('prayer.sehriEnds')}: <strong>{formatClock(times.fajr, locale)}</strong>
          </span>
          <span>
            {t('prayer.iftar')}: <strong>{formatClock(times.maghrib, locale)}</strong>
          </span>
        </div>
      ) : null}
      {!locationSet ? (
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {t('prayer.setLocationHint')}
        </p>
      ) : null}
    </Card>
  )
}
