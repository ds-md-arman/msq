import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

interface ModulePlaceholderPageProps {
  titleKey: string
  subtitleKey: string
}

export function ModulePlaceholderPage({
  titleKey,
  subtitleKey,
}: ModulePlaceholderPageProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <PageHeader title={t(titleKey)} subtitle={t(subtitleKey)} />
      <Card>
        <EmptyState
          title={t('common.comingSoon')}
          description={t('state.empty.description')}
          action={
            <Link
              to="/"
              className="inline-flex h-9 items-center rounded-lg bg-white px-3 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50"
            >
              {t('notfound.action')}
            </Link>
          }
        />
      </Card>
    </div>
  )
}
