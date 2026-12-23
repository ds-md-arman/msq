import { useState } from 'react'
import { Lightbulb, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

function readDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/** A short, dismissible tip. Once closed it stays closed on this device. */
export function HintCard({ id, text }: { id: string; text: string }) {
  const { t } = useTranslation()
  const key = `msq-hint:${id}`
  const [hidden, setHidden] = useState(() => readDismissed(key))
  if (hidden) return null

  function dismiss() {
    try {
      localStorage.setItem(key, '1')
    } catch {
      // storage unavailable: hide for this visit only
    }
    setHidden(true)
  }

  return (
    <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="flex-1">{text}</p>
      <button
        type="button"
        onClick={dismiss}
        className="-m-1 inline-flex h-9 shrink-0 items-center rounded-lg px-2 font-medium hover:bg-amber-100"
        aria-label={t('hint.dismiss')}
      >
        <span className="hidden sm:inline">{t('hint.dismiss')}</span>
        <X className="h-4 w-4 sm:hidden" aria-hidden="true" />
      </button>
    </div>
  )
}
