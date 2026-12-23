import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'

export type CalcMethodKey = 'Karachi' | 'MuslimWorldLeague' | 'Egyptian' | 'UmmAlQura'
export type AsrMadhab = 'hanafi' | 'shafi'
export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export type JamatTimes = Partial<Record<PrayerKey | 'jumuah', string>>

export const CALC_METHODS: CalcMethodKey[] = ['Karachi', 'MuslimWorldLeague', 'Egyptian', 'UmmAlQura']
export const PRAYER_ORDER: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

export interface PrayerConfig {
  latitude: number
  longitude: number
  method: CalcMethodKey
  asr: AsrMadhab
}

export interface PrayerCity {
  key: string
  latitude: number
  longitude: number
}

export const PRAYER_CITIES: PrayerCity[] = [
  { key: 'dhaka', latitude: 23.8103, longitude: 90.4125 },
  { key: 'chattogram', latitude: 22.3569, longitude: 91.7832 },
  { key: 'rajshahi', latitude: 24.3745, longitude: 88.6042 },
  { key: 'khulna', latitude: 22.8456, longitude: 89.5403 },
  { key: 'barishal', latitude: 22.701, longitude: 90.3535 },
  { key: 'sylhet', latitude: 24.8949, longitude: 91.8687 },
  { key: 'rangpur', latitude: 25.7439, longitude: 89.2752 },
  { key: 'mymensingh', latitude: 24.7471, longitude: 90.4203 },
]

export const DEFAULT_PRAYER_CONFIG: PrayerConfig = {
  latitude: 23.8103,
  longitude: 90.4125,
  method: 'Karachi',
  asr: 'hanafi',
}

export interface DayTimes {
  fajr: Date
  sunrise: Date
  dhuhr: Date
  asr: Date
  maghrib: Date
  isha: Date
}

export function computeDayTimes(date: Date, config: PrayerConfig): DayTimes {
  const params = CalculationMethod[config.method]()
  params.madhab = config.asr === 'shafi' ? Madhab.Shafi : Madhab.Hanafi
  const times = new PrayerTimes(new Coordinates(config.latitude, config.longitude), date, params)
  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  }
}

export interface NextPrayer {
  key: PrayerKey
  time: Date
}

/** Next prayer start after `now`. After Isha it is tomorrow's Fajr. */
export function nextPrayer(now: Date, config: PrayerConfig): NextPrayer {
  const today = computeDayTimes(now, config)
  for (const key of PRAYER_ORDER) {
    if (today[key].getTime() > now.getTime()) return { key, time: today[key] }
  }
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12)
  return { key: 'fajr', time: computeDayTimes(tomorrow, config).fajr }
}

export function splitDuration(ms: number): { hours: number; minutes: number } {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000))
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 }
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidTimeText(value: string): boolean {
  return TIME_PATTERN.test(value)
}

/** Turns "13:30" into a clock label such as "1:30 PM". Returns '' for empty or bad input. */
export function formatClockText(value: string | undefined, locale: string): string {
  if (!value || !TIME_PATTERN.test(value)) return ''
  const [h, m] = value.split(':').map(Number)
  return formatClock(new Date(2000, 0, 1, h, m), locale)
}

export function formatClock(date: Date, locale: string, withMeridiem = true): string {
  const formatter = new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  if (withMeridiem) return formatter.format(date)
  return formatter
    .formatToParts(date)
    .filter((part) => part.type !== 'dayPeriod')
    .map((part) => part.value)
    .join('')
    .trim()
}

export function isRamadan(date: Date): boolean {
  try {
    const month = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' })
      .formatToParts(date)
      .find((part) => part.type === 'month')?.value
    return month === '9'
  } catch {
    return false
  }
}

export function isFriday(date: Date): boolean {
  return date.getDay() === 5
}

export function configFromSettings(settings: {
  latitude?: number
  longitude?: number
  calcMethod?: CalcMethodKey
  asrMadhab?: AsrMadhab
}): PrayerConfig {
  const hasPlace =
    typeof settings.latitude === 'number' && typeof settings.longitude === 'number'
  return {
    latitude: hasPlace ? (settings.latitude as number) : DEFAULT_PRAYER_CONFIG.latitude,
    longitude: hasPlace ? (settings.longitude as number) : DEFAULT_PRAYER_CONFIG.longitude,
    method: settings.calcMethod ?? DEFAULT_PRAYER_CONFIG.method,
    asr: settings.asrMadhab ?? DEFAULT_PRAYER_CONFIG.asr,
  }
}
