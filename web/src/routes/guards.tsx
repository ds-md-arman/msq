import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { Spinner } from '../components/ui/Spinner'
import type { Role } from '../types/roles'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (status !== 'signedIn') {
    return (
      <Navigate to="/signin" replace state={{ from: location.pathname }} />
    )
  }

  return <>{children}</>
}

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[]
  children: ReactNode
}) {
  const { role } = useAuth()

  if (!role || !roles.includes(role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
