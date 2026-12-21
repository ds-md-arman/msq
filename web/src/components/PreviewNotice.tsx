import { useTranslation } from 'react-i18next'
import { useIsPreview } from '../auth/auth-context'
import { Alert } from './ui/Alert'

export function PreviewNotice() {
  const { t } = useTranslation()
  const isPreview = useIsPreview()

  if (!isPreview) return null

  return (
    <Alert tone="info" className="space-y-1">
      <p className="font-medium">{t('state.preview.title')}</p>
      <p>{t('state.preview.description')}</p>
    </Alert>
  )
}
