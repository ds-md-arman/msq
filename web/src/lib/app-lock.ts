export const LOCK_TIMEOUT_MS = 60_000
export const MAX_PIN_ATTEMPTS = 5

export interface PinRecord {
  salt: string
  hash: string
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export function shouldLock(
  hiddenAt: number | null,
  now: number,
  timeoutMs: number = LOCK_TIMEOUT_MS,
): boolean {
  if (hiddenAt === null) return false
  return now - hiddenAt >= timeoutMs
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return toHex(new Uint8Array(digest))
}

export async function createPinRecord(pin: string): Promise<PinRecord> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await hashPin(pin, salt) }
}

export async function checkPin(pin: string, record: PinRecord): Promise<boolean> {
  return (await hashPin(pin, record.salt)) === record.hash
}

const KEY_PREFIX = 'msq-app-lock:'

export function loadPinRecord(uid: string): PinRecord | null {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + uid)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PinRecord>
    return typeof parsed.salt === 'string' && typeof parsed.hash === 'string'
      ? { salt: parsed.salt, hash: parsed.hash }
      : null
  } catch {
    return null
  }
}

export function savePinRecord(uid: string, record: PinRecord): void {
  localStorage.setItem(KEY_PREFIX + uid, JSON.stringify(record))
}

export function removePinRecord(uid: string): void {
  localStorage.removeItem(KEY_PREFIX + uid)
}
