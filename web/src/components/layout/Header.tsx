import { LogOut, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/auth-context'
import { AppLockSettingsButton } from '../AppLock'
import { LanguageSwitcher } from '../LanguageSwitcher'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { role, profile, previewRole, signOut } = useAuth()

  const displayName = profile?.displayName || profile?.email || ''
  const effectiveRole = role ?? previewRole

  async function handleSignOut() {
    await signOut()
    navigate('/signin', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label={t('common.menu')}
          >
            <Menu className="h-5 w-5" />
          </button>
          {displayName || effectiveRole ? (
            <div className="min-w-0">
              {displayName ? (
                <p className="truncate text-sm font-medium text-slate-900">
                  {displayName}
                </p>
              ) : null}
              {effectiveRole ? (
                <Badge
                  tone={effectiveRole === 'admin' ? 'brand' : 'slate'}
                  className="mt-0.5"
                >
                  {t(`roles.${effectiveRole}`)}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <AppLockSettingsButton />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleSignOut()}
            title={t('common.signOut')}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('common.signOut')}</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
