import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import { createNotice, updateNotice } from '../../data/notices'
import { firestoreErrorWithHint } from '../../lib/firestore-errors'
import { noticeSchema, type NoticeValues } from '../../lib/validation'
import type { Notice } from '../../types/entities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { Switch } from '../ui/Switch'
import { Textarea } from '../ui/Textarea'

interface NoticeFormModalProps {
  open: boolean
  notice: Notice | null
  onClose: () => void
  onSaved: () => void
}

export function NoticeFormModal({ open, notice, onClose, onSaved }: NoticeFormModalProps) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NoticeValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: { title: '', body: '', pinned: false },
  })

  const pinned = useWatch({ control, name: 'pinned' })

  useEffect(() => {
    if (!open) return
    reset({ title: notice?.title ?? '', body: notice?.body ?? '', pinned: notice?.pinned ?? false })
  }, [open, notice, reset])

  function handleClose() {
    setServerError(null)
    onClose()
  }

  async function onSubmit(values: NoticeValues) {
    setServerError(null)
    try {
      if (notice) {
        await updateNotice(notice.id, values)
      } else {
        await createNotice(values, {
          uid: profile?.uid ?? '',
          name: profile?.displayName ?? '',
        })
      }
      onSaved()
    } catch (error) {
      setServerError(firestoreErrorWithHint(error, t, t('notices.permissionHint')))
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={notice ? t('notices.editTitle') : t('notices.createTitle')}
      size="sm"
      dismissible={!isSubmitting}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError ? <Alert tone="error">{serverError}</Alert> : null}
        <Input
          label={t('notices.noticeTitle')}
          placeholder={t('notices.titlePlaceholder')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
          {...register('title')}
        />
        <Textarea
          label={t('notices.body')}
          rows={5}
          error={errors.body?.message ? t(errors.body.message) : undefined}
          {...register('body')}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-700">{t('notices.pinned')}</span>
          <Switch
            checked={pinned}
            onChange={(checked) => setValue('pinned', checked)}
            label={t('notices.pinned')}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {notice ? t('common.save') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
