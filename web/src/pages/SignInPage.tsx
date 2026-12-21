import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Button } from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import { ErrorState } from '../components/ui/ErrorState'
import { Input } from '../components/ui/Input'
import { Spinner } from '../components/ui/Spinner'
import { authErrorMessage } from '../lib/auth-errors'
import { signInSchema, type SignInValues } from '../lib/validation'

export function SignInPage() {
  const { t } = useTranslation()
  const { status, signIn, signOut, setPreviewRole } = useAuth()
  const location = useLocation()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })

  const from =
    (location.state as { from?: string } | null)?.from ?? '/'

  if (status === 'signedIn') {
    return <Navigate to={from} replace />
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  async function onSubmit(values: SignInValues) {
    setServerError(null)
    try {
      await signIn(values.email, values.password)
    } catch (error) {
      setServerError(authErrorMessage(error, t))
    }
  }

  const accessPending = status === 'noProfile' || status === 'inactive'

  return (
    <div className="min-h-svh bg-slate-50 lg:grid lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-800 p-10 text-brand-50 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
            <svg
              viewBox="0 0 32 32"
              className="h-7 w-7 text-brand-100"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M16 5c.7 1.8 2.5 2.7 3.9 4 1.6 1.5 2.1 3.4 1.5 5.3H10.6c-.6-1.9-.1-3.8 1.5-5.3C13.5 7.7 15.3 6.8 16 5Z"
                fill="currentColor"
              />
              <path
                d="M8.5 15.5h15v2.2h-15zM9.5 19h13v8h-13z"
                fill="currentColor"
                opacity="0.7"
              />
            </svg>
          </span>
          <div>
            <p className="text-lg font-semibold text-white">{t('app.name')}</p>
            <p className="text-sm text-brand-200">{t('app.tagline')}</p>
          </div>
        </div>

        <div className="max-w-sm space-y-3">
          <h1 className="text-3xl font-semibold leading-tight text-white">
            {t('signin.subtitle')}
          </h1>
        </div>

        <p className="text-xs text-brand-300">
          © {new Date().getFullYear()} {t('app.name')}
        </p>
      </div>

      <div className="flex min-h-svh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between lg:hidden">
            <div>
              <p className="text-base font-semibold text-slate-900">
                {t('app.name')}
              </p>
              <p className="text-xs text-slate-500">{t('app.tagline')}</p>
            </div>
            <LanguageSwitcher />
          </div>

          <Card>
            <CardContent className="space-y-6 p-6 sm:p-8">
              <div className="hidden justify-end lg:flex">
                <LanguageSwitcher />
              </div>

              {accessPending ? (
                <div className="space-y-4">
                  <ErrorState
                    title={t('state.pending.title')}
                    description={t('state.pending.description')}
                    retryLabel={t('common.retry')}
                  />
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => void signOut()}
                  >
                    {t('common.signOut')}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <h2 className="text-xl font-semibold text-slate-900">
                      {t('signin.title')}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {t('signin.subtitle')}
                    </p>
                  </div>

                  <form
                    className="space-y-4"
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                  >
                    <Input
                      label={t('signin.email')}
                      type="email"
                      autoComplete="email"
                      placeholder={t('signin.emailPlaceholder')}
                      error={
                        errors.email?.message
                          ? t(errors.email.message)
                          : undefined
                      }
                      {...register('email')}
                    />
                    <Input
                      label={t('signin.password')}
                      type="password"
                      autoComplete="current-password"
                      placeholder={t('signin.passwordPlaceholder')}
                      error={
                        errors.password?.message
                          ? t(errors.password.message)
                          : undefined
                      }
                      {...register('password')}
                    />
                    {serverError ? (
                      <p
                        role="alert"
                        className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                      >
                        {serverError}
                      </p>
                    ) : null}
                    <Button
                      type="submit"
                      className="w-full"
                      loading={isSubmitting}
                    >
                      {isSubmitting
                        ? t('signin.submitting')
                        : t('signin.submit')}
                    </Button>
                  </form>
                </>
              )}
            </CardContent>
          </Card>

          {import.meta.env.DEV ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('signin.preview.title')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewRole('admin')}
                >
                  {t('signin.preview.admin')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewRole('collector')}
                >
                  {t('signin.preview.collector')}
                </Button>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {t('signin.preview.hint')}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
