import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { createUserProfile, updateUserProfile } from '../../data/users'
import { firestoreErrorMessage } from '../../lib/firestore-errors'
import { provisionAuthUser } from '../../lib/firebase'
import { userCreateSchema, userEditSchema, type UserCreateValues, type UserEditValues } from '../../lib/validation'
import type { Area, CollectorUser } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Switch } from '../ui/Switch'

interface Props {
  open: boolean
  user: CollectorUser | null
  areas: Area[]
  onClose: () => void
  onSaved: () => void
}

export function UserFormModal({ open, user, areas, onClose, onSaved }: Props) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const editing = Boolean(user)
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<UserCreateValues | UserEditValues>({
    resolver: zodResolver(editing ? userEditSchema : userCreateSchema),
    defaultValues: { uid: '', displayName: '', email: '', password: '', role: 'collector', assignedAreaIds: [], active: true } as UserCreateValues,
  })
  const role = watch('role')
  const selectedAreas = (watch('assignedAreaIds') as string[]) ?? []

  useEffect(() => {
    if (!open) return
    reset({
      uid: '',
      displayName: user?.displayName ?? '',
      email: user?.email ?? '',
      password: '',
      role: user?.role ?? 'collector',
      assignedAreaIds: user?.assignedAreaIds ?? [],
      active: user?.active ?? true,
    } as UserCreateValues)
  }, [open, user, reset])

  async function onSubmit(values: UserCreateValues | UserEditValues) {
    setServerError(null)
    try {
      const input = {
        displayName: values.displayName,
        email: values.email,
        role: values.role,
        assignedAreaIds: values.role === 'admin' ? [] : (values.assignedAreaIds as string[]),
        active: values.active,
      }
      if (user) {
        await updateUserProfile(user.uid, input)
      } else {
        const v = values as UserCreateValues
        const uid = v.uid?.trim() || await provisionAuthUser(values.email, v.password ?? '')
        await createUserProfile({ uid, ...input })
      }
      onSaved()
    } catch (error) {
      const code = (error as { code?: string })?.code
      if (code === 'auth/email-already-in-use') { setServerError(t('users.emailInUse')); return }
      if (code === 'auth/weak-password') { setServerError(t('validation.passwordMin')); return }
      if (code === 'auth/invalid-email') { setServerError(t('validation.emailInvalid')); return }
      setServerError(firestoreErrorMessage(error, t))
    }
  }

  function toggleArea(id: string) {
    const next = selectedAreas.includes(id) ? selectedAreas.filter((a) => a !== id) : [...selectedAreas, id]
    setValue('assignedAreaIds', next, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <Modal open={open} onClose={() => { setServerError(null); onClose() }} title={user ? t('users.editTitle') : t('users.createTitle')} description={user ? t('users.editDescription') : t('users.createDescription')} size="md" dismissible={!isSubmitting}>
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        {!user ? <Input label={t('users.uidOptional')} placeholder={t('users.uidPlaceholder')} hint={t('users.uidHint')} error={(errors as { uid?: { message?: string } }).uid?.message ? t((errors as { uid?: { message?: string } }).uid!.message as string) : undefined} {...register('uid' as never)} /> : null}
        <Input label={t('users.displayName')} placeholder={t('users.displayNamePlaceholder')} error={errors.displayName?.message ? t(errors.displayName.message) : undefined} {...register('displayName')} />
        <Input label={t('common.email')} type="email" placeholder="name@example.com" error={errors.email?.message ? t(errors.email.message) : undefined} {...register('email')} />
        {!user ? <Input label={t('users.passwordOptional')} type="password" placeholder={t('signin.passwordPlaceholder')} hint={t('users.passwordHint')} error={(errors as { password?: { message?: string } }).password?.message ? t((errors as { password?: { message?: string } }).password!.message as string) : undefined} {...register('password' as never)} /> : null}
        <Select label={t('users.role')} error={errors.role?.message ? t(errors.role.message) : undefined} {...register('role')}>
          <option value="collector">{t('roles.collector')}</option>
          <option value="admin">{t('roles.admin')}</option>
        </Select>
        {role === 'collector' ? (
          <div className="space-y-2">
            <p className="block text-sm font-medium text-slate-700">{t('users.assignedAreas')}</p>
            <div className="max-h-40 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2">
              {areas.length === 0 ? <p className="text-sm text-slate-500">{t('users.noAreas')}</p> : areas.map((area) => (
                <label key={area.id} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={selectedAreas.includes(area.id)} onChange={() => toggleArea(area.id)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                  <span>{area.name}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
        <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
          <span className="text-sm font-medium text-slate-700">{t('users.active')}</span>
          <Switch label={t('users.active')} checked={Boolean(watch('active'))} onChange={(v) => setValue('active', v, { shouldDirty: true })} />
        </label>
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">{t(user ? 'users.authNoteEdit' : 'users.authNoteCreate')}</div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={() => { setServerError(null); onClose() }} disabled={isSubmitting}>{t('common.cancel')}</Button>
          <Button type="submit" loading={isSubmitting}>{user ? t('common.save') : t('common.create')}</Button>
        </div>
      </form>
    </Modal>
  )
}
