import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  computeDayTimes,
  configFromSettings,
  DEFAULT_PRAYER_CONFIG,
  formatClockText,
  isRamadan,
  isValidTimeText,
  nextPrayer,
  splitDuration,
} from '../src/lib/prayer-times.ts'

// 2026-12-23 12:00 in Dhaka (UTC+6) = 06:00 UTC
const noonDhaka = new Date(Date.UTC(2026, 11, 23, 6, 0, 0))

function dhakaHour(date: Date): number {
  return (date.getUTCHours() + 6) % 24 + date.getUTCMinutes() / 60
}

describe('computeDayTimes (Dhaka, December)', () => {
  const t = computeDayTimes(noonDhaka, DEFAULT_PRAYER_CONFIG)
  it('puts the five prayers in order', () => {
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d.getTime())
    assert.deepEqual(order, [...order].sort((a, b) => a - b))
  })
  it('gives plausible Dhaka winter times', () => {
    assert.ok(dhakaHour(t.fajr) > 5.0 && dhakaHour(t.fajr) < 5.8, 'fajr ' + dhakaHour(t.fajr))
    assert.ok(dhakaHour(t.dhuhr) > 11.5 && dhakaHour(t.dhuhr) < 12.2, 'dhuhr ' + dhakaHour(t.dhuhr))
    assert.ok(dhakaHour(t.maghrib) > 17.0 && dhakaHour(t.maghrib) < 17.8, 'maghrib ' + dhakaHour(t.maghrib))
  })
  it('Hanafi Asr is later than Shafi Asr', () => {
    const shafi = computeDayTimes(noonDhaka, { ...DEFAULT_PRAYER_CONFIG, asr: 'shafi' })
    assert.ok(t.asr.getTime() > shafi.asr.getTime())
  })
})

describe('nextPrayer', () => {
  it('returns Asr in the early afternoon', () => {
    const afterDhuhr = new Date(Date.UTC(2026, 11, 23, 7, 30, 0)) // 13:30 Dhaka
    assert.equal(nextPrayer(afterDhuhr, DEFAULT_PRAYER_CONFIG).key, 'asr')
  })
  it('wraps to tomorrow Fajr after Isha', () => {
    const lateNight = new Date(Date.UTC(2026, 11, 23, 16, 30, 0)) // 22:30 Dhaka
    const next = nextPrayer(lateNight, DEFAULT_PRAYER_CONFIG)
    assert.equal(next.key, 'fajr')
    assert.ok(next.time.getTime() > lateNight.getTime())
    assert.ok(next.time.getTime() - lateNight.getTime() < 12 * 3600 * 1000)
  })
})

describe('helpers', () => {
  it('splitDuration rounds up to whole minutes', () => {
    assert.deepEqual(splitDuration(61 * 60000 + 1), { hours: 1, minutes: 2 })
    assert.deepEqual(splitDuration(-5), { hours: 0, minutes: 0 })
  })
  it('validates HH:MM', () => {
    assert.equal(isValidTimeText('13:30'), true)
    assert.equal(isValidTimeText('24:00'), false)
    assert.equal(isValidTimeText('1:30'), false)
    assert.equal(isValidTimeText(''), false)
  })
  it('formatClockText gives empty text for bad input', () => {
    assert.equal(formatClockText('', 'en'), '')
    assert.equal(formatClockText('99:99', 'en'), '')
    assert.match(formatClockText('13:30', 'en'), /1:30/)
  })
  it('falls back to Dhaka when settings have no location', () => {
    assert.deepEqual(configFromSettings({}), DEFAULT_PRAYER_CONFIG)
    assert.equal(configFromSettings({ latitude: 22.3, longitude: 91.8 }).latitude, 22.3)
  })
  it('detects Ramadan 2027 and not December 2026', () => {
    assert.equal(isRamadan(new Date(Date.UTC(2027, 1, 20))), true)
    assert.equal(isRamadan(new Date(Date.UTC(2026, 11, 23))), false)
  })
})
