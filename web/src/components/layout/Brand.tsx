import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function Brand() {
  const { t } = useTranslation()

  return (
    <Link
      to="/"
      className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
        <svg
          viewBox="0 0 32 32"
          className="h-6 w-6"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M16 5c.7 1.8 2.5 2.7 3.9 4 1.6 1.5 2.1 3.4 1.5 5.3H10.6c-.6-1.9-.1-3.8 1.5-5.3C13.5 7.7 15.3 6.8 16 5Z"
            fill="currentColor"
            opacity="0.9"
          />
          <path
            d="M8.5 15.5h15v2.2h-15zM9.5 19h13v8h-13z"
            fill="currentColor"
            opacity="0.6"
          />
          <path d="M14 22.5h4V27h-4z" fill="#047857" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {t('app.name')}
        </span>
        <span className="block truncate text-xs text-slate-500">
          {t('app.tagline')}
        </span>
      </span>
    </Link>
  )
}
