import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { UserFormModal } from '../components/forms/UserFormModal'
import { UserLoginModal } from '../components/forms/UserLoginModal'
import { PageHeader } from '../components/PageHeader'
import { PreviewNotice } from '../components/PreviewNotice'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { Spinner } from '../components/ui/Spinner'
import { Switch } from '../components/ui/Switch'
import { setUserActive } from '../data/users'
import { useAreas } from '../data/use-areas'
import { useUsers } from '../data/use-users'
import { firestoreErrorMessage } from '../lib/firestore-errors'
import type { CollectorUser } from '../types/entities'

type StatusFilter = 'all' | 'active' | 'inactive'
type RoleFilter = 'all' | 'admin' | 'collector'
interface Notice { tone: 'success' | 'error'; message: string }

export function UsersPage() {
  const { t } = useTranslation()
  const isPreview = useIsPreview()
  const canManage = !isPreview
  const { users, status, reload } = useUsers(!isPreview)
  const { areas } = useAreas(!isPreview)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CollectorUser | null>(null)
  const [loginUser, setLoginUser] = useState<CollectorUser | null>(null)
  const [confirmUser, setConfirmUser] = useState<CollectorUser | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const areaNames = useMemo(() => new Map(areas.map((a) => [a.id, a.name])), [areas])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (statusFilter === 'active' && !u.active) return false
      if (statusFilter === 'inactive' && u.active) return false
      if (roleFilter !== 'all' && u.role !== roleFilter) return false
      if (!q) return true
      return (u.displayName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    })
  }, [users, search, statusFilter, roleFilter])

  async function changeActive(user: CollectorUser, next: boolean) {
    setBusyId(user.uid)
    setNotice(null)
    try {
      await setUserActive(user.uid, next)
      reload()
      setNotice({ tone: 'success', message: t(next ? 'common.activated' : 'common.deactivated') })
    } catch (error) {
      setNotice({ tone: 'error', message: firestoreErrorMessage(error, t) })
    } finally {
      setBusyId(null)
    }
  }

  async function handleToggle(user: CollectorUser, next: boolean) {
    if (!next) { setConfirmUser(user); return }
    await changeActive(user, true)
  }

  function renderContent() {
    if (isPreview) return <EmptyState title={t('state.preview.title')} description={t('state.preview.description')} />
    if (status === 'loading') return <div className="flex justify-center py-10"><Spinner /></div>
    if (status === 'error') return <ErrorState title={t('state.error.title')} description={t('state.error.description')} retryLabel={t('common.retry')} onRetry={reload} />
    if (users.length === 0) return <EmptyState title={t('users.emptyTitle')} description={t('users.emptyDescription')} action={canManage ? <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true) }}>{t('users.new')}</Button> : undefined} />
    if (filtered.length === 0) return <EmptyState title={t('state.empty.title')} description={t('state.empty.description')} />
    return (
      <ul className="divide-y divide-slate-100">
        {filtered.map((user) => (
          <li key={user.uid} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium text-slate-900">{user.displayName || user.email}</p>
                <Badge tone={user.role === 'admin' ? 'warning' : 'slate'}>{t(`roles.${user.role}`)}</Badge>
                <Badge tone={user.active ? 'brand' : 'slate'}>{user.active ? t('common.active') : t('common.inactive')}</Badge>
              </div>
              <p className="text-sm text-slate-500">{user.email}</p>
              {user.role === 'collector' ? <p className="text-xs text-slate-500">{user.assignedAreaIds?.length ? user.assignedAreaIds.map((id) => areaNames.get(id) ?? id).join(', ') : t('users.noAssignedAreas')}</p> : null}
            </div>
            {canManage ? (
              <div className="flex items-center gap-3">
                <Switch label={t('common.active')} checked={user.active} disabled={busyId === user.uid} onChange={(next) => void handleToggle(user, next)} />
                <Button variant="ghost" size="sm" onClick={() => { setLoginUser(user); setNotice(null) }}>{t('users.loginAction')}</Button>
                <Button variant="ghost" size="sm" onClick={() => { setEditing(user); setFormOpen(true); setNotice(null) }}>{t('common.edit')}</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-6">
      <PreviewNotice />
      <PageHeader title={t('users.title')} subtitle={t('users.subtitle')} actions={canManage ? <Button onClick={() => { setEditing(null); setFormOpen(true); setNotice(null) }}>{t('users.new')}</Button> : undefined} />
      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder={t('users.searchPlaceholder')} ariaLabel={t('common.search')} className="sm:max-w-xs" />
          <Select aria-label={t('users.role')} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as RoleFilter)} className="sm:w-44">
            <option value="all">{t('filters.allStatus')}</option>
            <option value="admin">{t('roles.admin')}</option>
            <option value="collector">{t('roles.collector')}</option>
          </Select>
          <Select aria-label={t('filters.status')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} className="sm:w-44">
            <option value="all">{t('filters.allStatus')}</option>
            <option value="active">{t('filters.active')}</option>
            <option value="inactive">{t('filters.inactive')}</option>
          </Select>
        </div>
        {renderContent()}
      </Card>
      <UserFormModal open={formOpen} user={editing} areas={areas} onClose={() => { setFormOpen(false); setEditing(null) }} onSaved={() => { setFormOpen(false); setEditing(null); reload(); setNotice({ tone: 'success', message: t('common.saved') }) }} />
      <UserLoginModal key={loginUser ? `${loginUser.uid}-${Boolean(loginUser)}` : 'closed'} open={Boolean(loginUser)} user={loginUser} onClose={() => setLoginUser(null)} onSaved={(message) => { setLoginUser(null); reload(); setNotice({ tone: 'success', message }) }} />
      <ConfirmDialog open={Boolean(confirmUser)} title={t('users.confirmDeactivateTitle')} description={t('users.confirmDeactivateDescription')} confirmLabel={t('common.deactivate')} cancelLabel={t('common.cancel')} tone="danger" loading={Boolean(confirmUser && busyId === confirmUser.uid)} onClose={() => setConfirmUser(null)} onConfirm={() => { if (confirmUser) void changeActive(confirmUser, false).then(() => setConfirmUser(null)) }} />
    </div>
  )
}
