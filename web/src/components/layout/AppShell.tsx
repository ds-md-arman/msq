import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../../auth/auth-context'
import { useMosqueSettings } from '../../data/use-mosque-settings'
import { applyDefaultLanguage } from '../../i18n'
import { OfflineBanner } from '../OfflineBanner'
import { BottomNav } from './BottomNav'
import { Brand } from './Brand'
import { Header } from './Header'
import { SidebarNav } from './SidebarNav'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useTranslation()
  const isPreview = useIsPreview()
  const { settings } = useMosqueSettings(!isPreview)

  useEffect(() => {
    if (settings.defaultLanguage) applyDefaultLanguage(settings.defaultLanguage)
  }, [settings.defaultLanguage])

  return (
    <div className="min-h-svh bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-100 px-5">
          <Brand />
        </div>
        <SidebarNav />
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <Brand />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label={t('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      ) : null}

      <BottomNav onOpenMenu={() => setMenuOpen(true)} />

      <div className="lg:pl-72">
        <Header onOpenMenu={() => setMenuOpen(true)} />
        <OfflineBanner />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 lg:pb-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
