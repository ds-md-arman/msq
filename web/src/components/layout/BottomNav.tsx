import { Ellipsis } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/auth-context'
import { cn } from '../../lib/utils'
import { navSections, type NavItem } from '../../navigation/nav-config'

const BOTTOM_PATHS = ['/', '/collections', '/unpaid', '/families']

// Short labels so the tab names fit on small phones.
const BOTTOM_LABELS: Record<string, string> = {
  '/': 'nav.home',
  '/collections': 'nav.collect',
}

export function BottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation()
  const { role } = useAuth()
  if (!role) return null

  const items = BOTTOM_PATHS.map((path) =>
    navSections.flatMap((section) => section.items).find((item) => item.to === path),
  ).filter((item): item is NavItem => item !== undefined && item.roles.includes(role))

  const tabClass = 'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[0.8125rem] font-medium'

  return (
    <nav
      aria-label={t('nav.bottom')}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(tabClass, isActive ? 'text-brand-700' : 'text-slate-500')
            }
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
            <span className="max-w-full truncate px-1">{t(BOTTOM_LABELS[item.to] ?? item.labelKey)}</span>
          </NavLink>
        )
      })}
      <button type="button" onClick={onOpenMenu} className={cn(tabClass, 'text-slate-500')}>
        <Ellipsis className="h-6 w-6" aria-hidden="true" />
        <span>{t('nav.more')}</span>
      </button>
    </nav>
  )
}
