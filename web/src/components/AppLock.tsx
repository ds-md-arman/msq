import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Lock, LockKeyhole } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/auth-context'
import {
  MAX_PIN_ATTEMPTS,
  checkPin,
  createPinRecord,
  isValidPin,
  loadPinRecord,
  removePinRecord,
  savePinRecord,
  shouldLock,
  type PinRecord,
} from '../lib/app-lock'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Modal } from './ui/Modal'

const CHANGED_EVENT = 'msq-app-lock-changed'

function notifyChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT))
}

export function AppLockGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { profile, signOut } = useAuth()
  const uid = profile?.uid
  const [record, setRecord] = useState<PinRecord | null>(() => (uid ? loadPinRecord(uid) : null))
  const [locked, setLocked] = useState<boolean>(() => (uid ? loadPinRecord(uid) !== null : false))
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const attempts = useRef(0)
  const hiddenAt = useRef<number | null>(null)

  const reload = useCallback(() => {
    const next = uid ? loadPinRecord(uid) : null
    setRecord(next)
    if (!next) setLocked(false)
  }, [uid])

  useEffect(() => {
    window.addEventListener(CHANGED_EVENT, reload)
    return () => window.removeEventListener(CHANGED_EVENT, reload)
  }, [reload])

  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now()
      } else {
        if (record && shouldLock(hiddenAt.current, Date.now())) setLocked(true)
        hiddenAt.current = null
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [record])

  async function handleUnlock(event: FormEvent) {
    event.preventDefault()
    if (!record) return
    if (await checkPin(pin, record)) {
      attempts.current = 0
      setPin('')
      setError(false)
      setLocked(false)
      return
    }
    attempts.current += 1
    setPin('')
    setError(true)
    if (attempts.current >= MAX_PIN_ATTEMPTS) {
      attempts.current = 0
      await signOut()
    }
  }

  return (
    <>
      {children}
      {locked && record ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-50 px-6">
          <form onSubmit={(e) => void handleUnlock(e)} className="w-full max-w-xs space-y-4 text-center">
            <LockKeyhole className="mx-auto h-10 w-10 text-brand-700" aria-hidden="true" />
            <h1 className="text-lg font-semibold text-slate-900">{t('lock.title')}</h1>
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              label={t('lock.enterPin')}
              error={error ? t('lock.wrongPin') : undefined}
            />
            <Button type="submit" className="w-full" disabled={!isValidPin(pin)}>
              {t('lock.unlock')}
            </Button>
            <button
              type="button"
              className="text-sm text-slate-500 underline"
              onClick={() => void signOut()}
            >
              {t('lock.forgot')}
            </button>
          </form>
        </div>
      ) : null}
    </>
  )
}

export function AppLockSettingsButton() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const uid = profile?.uid
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [enabled, setEnabled] = useState(false)

  function openModal() {
    setEnabled(uid ? loadPinRecord(uid) !== null : false)
    setCurrent('')
    setNext('')
    setConfirm('')
    setMessage(null)
    setOpen(true)
  }

  async function verifyCurrent(): Promise<boolean> {
    const record = uid ? loadPinRecord(uid) : null
    if (!record) return true
    if (await checkPin(current, record)) return true
    setMessage(t('lock.wrongPin'))
    return false
  }

  async function handleSave() {
    if (!uid) return
    if (!(await verifyCurrent())) return
    if (!isValidPin(next)) return setMessage(t('lock.pinInvalid'))
    if (next !== confirm) return setMessage(t('lock.pinMismatch'))
    savePinRecord(uid, await createPinRecord(next))
    notifyChanged()
    setOpen(false)
  }

  async function handleTurnOff() {
    if (!uid) return
    if (!(await verifyCurrent())) return
    removePinRecord(uid)
    notifyChanged()
    setOpen(false)
  }

  if (!uid) return null

  return (
    <>
      <Button variant="ghost" size="sm" onClick={openModal} title={t('lock.settingsTitle')} aria-label={t('lock.settingsTitle')}>
        <Lock className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('lock.settingsTitle')}
        description={enabled ? t('lock.statusOn') : t('lock.statusOff')}
        size="sm"
        footer={
          <>
            {enabled ? (
              <Button variant="danger" onClick={() => void handleTurnOff()}>
                {t('lock.turnOff')}
              </Button>
            ) : null}
            <Button onClick={() => void handleSave()}>{t('lock.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          {enabled ? (
            <Input type="password" inputMode="numeric" maxLength={6} label={t('lock.currentPin')}
              value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ''))} />
          ) : null}
          <Input type="password" inputMode="numeric" maxLength={6} label={t('lock.newPin')}
            value={next} onChange={(e) => setNext(e.target.value.replace(/\D/g, ''))} />
          <Input type="password" inputMode="numeric" maxLength={6} label={t('lock.confirmPin')}
            value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))} />
          {message ? <p role="alert" className="text-sm text-red-600">{message}</p> : null}
        </div>
      </Modal>
    </>
  )
}
