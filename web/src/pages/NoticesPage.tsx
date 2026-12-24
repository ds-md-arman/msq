import { useState } from 'react'
import { format } from 'date-fns'
import { Megaphone, Pin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth, useIsPreview } from '../auth/auth-context'
import { NoticeFormModal } from '../components/forms/NoticeFormModal'
import { PageHeader } from '../components/PageHeader'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Spinner } from '../components/ui/Spinner'
import { deleteNotice } from '../data/notices'
import { useNotices } from '../data/use-notices'
import { firestoreErrorWithHint } from '../lib/firestore-errors'
import type { Notice } from '../types/entities'

interface Flash {
  tone: 'success' | 'error'
  message: string
}

export function NoticesPage() {
  const { t } = useTranslation()
  const { role } = useAuth()
  const isPreview = useIsPreview()
  const isAdmin = role === 'admin' && !isPreview
  const { notices, status, reload } = useNotices(!isPreview)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Notice | null>(null)
  const [toDelete, setToDelete] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState<Flash | null>(null)

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
    setFlash(null)
  }

  function openEdit(notice: Notice) {
    setEditing(notice)
    setFormOpen(true)
    setFlash(null)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reload()
    setFlash({ tone: 'success', message: t('common.saved') })
  }

  async function confirmDelete() {
    if (!toDelete) return
    setBusy(true)
    try {
      await deleteNotice(toDelete.id)
      setToDelete(null)
      reload()
    } catch (error) {
      setFlash({ tone: 'error', message: firestoreErrorWithHint(error, t, t('notices.permissionHint')) })
      setToDelete(null)
    } finally {
      setBusy(false)
    }
  }

  function content() {
    if (isPreview) {
      return <EmptyState title={t('state.preview.title')} description={t('state.preview.description')} />
    }
    if (status === 'loading') return <div className="flex justify-center py-10"><Spinner /></div>
    if (status === 'error') {
      return <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reload} />
    }
    if (notices.length === 0) {
      return (
        <EmptyState
          title={t('notices.emptyTitle')}
          description={t('notices.emptyDescription')}
          action={isAdmin ? <Button size="sm" onClick={openCreate}>{t('notices.new')}</Button> : undefined}
        />
      )
    }
    return (
      <ul className="divide-y divide-slate-100">
        {notices.map((notice) => (
          <li key={notice.id} className="space-y-2 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Megaphone className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">{notice.title}</h2>
              {notice.pinned ? (
                <Badge tone="brand"><Pin className="mr-1 inline h-3 w-3" aria-hidden="true" />{t('notices.pinnedBadge')}</Badge>
              ) : null}
            </div>
            <p className="whitespace-pre-wrap text-slate-700">{notice.body}</p>
            <p className="text-xs text-slate-500">
              {notice.createdAt ? format(notice.createdAt.toDate(), 'dd MMM yyyy') : ''}
              {notice.createdByName ? ` · ${t('notices.postedBy', { name: notice.createdByName })}` : ''}
            </p>
            {isAdmin ? (
              <div className="flex gap-2 pt-1">
                <Button size="sm" variant="secondary" onClick={() => openEdit(notice)}>{t('common.edit')}</Button>
                <Button size="sm" variant="secondary" onClick={() => setToDelete(notice)}>{t('common.delete')}</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('notices.title')}
        subtitle={t('notices.subtitle')}
        actions={isAdmin ? <Button onClick={openCreate}>{t('notices.new')}</Button> : undefined}
      />
      {flash ? <Alert tone={flash.tone}>{flash.message}</Alert> : null}
      <Card>{content()}</Card>
      <NoticeFormModal open={formOpen} notice={editing} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
      <ConfirmDialog
        open={toDelete !== null}
        title={t('notices.deleteTitle')}
        description={t('notices.deleteDescription')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
        loading={busy}
      />
    </div>
  )
}
