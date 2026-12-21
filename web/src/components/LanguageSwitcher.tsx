import { useTranslation } from 'react-i18next'
import type { AppLanguage } from '../i18n'
import { cn } from '../lib/utils'

const options: { value: AppLanguage; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'bn', label: 'বাংলা' },
]

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? i18n.language) as AppLanguage

  return (
    <div
      className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5"
      role="group"
      aria-label={t('common.language')}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => void i18n.changeLanguage(option.value)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            current === option.value
              ? 'bg-brand-600 text-white'
              : 'text-slate-600 hover:bg-slate-100',
          )}
          aria-pressed={current === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
