import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { replaceUserProfileUid } from '../../data/users'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { provisionAuthUser, sendPasswordReset } from '../../lib/firebase'
import type { CollectorUser } from '../../types/entities'

interface Props {
  open: boolean
  user: CollectorUser | null
  onClose: () => void
  onSaved: (message: string) => void
}

export function UserLoginModal({ open, user, onClose, onSaved }: Props) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'create' | 'reset' | null>(null)

  async function createLogin() {
    if (!user) return
    setError(null)
    if (!user.email?.trim()) { setError(t('users.emailMissing')); return }
    if (password.length < 6) { setError(t('validation.passwordMin')); return }
    setBusy('create')
    try {
      const uid = await provisionAuthUser(user.email.trim(), password)
      await replaceUserProfileUid(user.uid, uid)
      onSaved(t('users.loginCreated'))
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code === 'auth/email-already-in-use') { setError(t('users.authExists')); return }
      if (code === 'auth/weak-password') { setError(t('validation.passwordMin')); return }
      if (code === 'auth/invalid-email') { setError(t('validation.emailInvalid')); return }
      setError(firestoreErrorMessage(err, t))
    } finally {
      setBusy(null)
    }
  }

  async function resetPassword() {
    if (!user) return
    setError(null)
    if (!user.email?.trim()) { setError(t('users.emailMissing')); return }
    setBusy('reset')
    try {
      await sendPasswordReset(user.email.trim())
      onSaved(t('users.resetSent'))
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code === 'auth/user-not-found') { setError(t('users.authMissing')); return }
      setError(firestoreErrorMessage(err, t))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => { setError(null); onClose() }}
      title={t('users.loginTitle')}
      description={t('users.loginDescription')}
      size="sm"
      dismissible={busy === null}
    >
      <div className="space-y-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <p className="text-sm text-slate-600">{user?.email}</p>
        <Input
          label={t('users.newPassword')}
          type="password"
          placeholder={t('signin.passwordPlaceholder')}
          hint={t('users.loginHint')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy !== null}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => void resetPassword()} loading={busy === 'reset'} disabled={busy !== null}>{t('users.sendReset')}</Button>
          <Button type="button" onClick={() => void createLogin()} loading={busy === 'create'} disabled={busy !== null}>{t('users.createLogin')}</Button>
        </div>
      </div>
    </Modal>
  )
}
