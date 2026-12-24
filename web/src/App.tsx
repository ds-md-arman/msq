import { useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { AppLockGate } from './components/AppLock'
import { AppShell } from './components/layout/AppShell'
import { AreasPage } from './pages/AreasPage'
import { CollectionsPage } from './pages/CollectionsPage'
import { ContributionTypesPage } from './pages/ContributionTypesPage'
import { DashboardPage } from './pages/DashboardPage'
import { DuesPage } from './pages/DuesPage'
import { UnpaidPage } from './pages/UnpaidPage'
import { FamiliesPage } from './pages/FamiliesPage'
import { HousesPage } from './pages/HousesPage'
import { FinancePage } from './pages/FinancePage'
import { NoticesPage } from './pages/NoticesPage'
import { FundsPage } from './pages/FundsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { SignInPage } from './pages/SignInPage'
import { UsersPage } from './pages/UsersPage'
import { initNative } from './lib/native'
import { RequireAuth, RequireRole } from './routes/guards'

function NativeBridge() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const pathRef = useRef(pathname)

  useEffect(() => {
    pathRef.current = pathname
  }, [pathname])

  useEffect(() => initNative(navigate, () => pathRef.current), [navigate])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NativeBridge />
        <Routes>
          <Route path="/signin" element={<SignInPage />} />

          <Route
            element={
              <RequireAuth>
                <AppLockGate>
                  <AppShell />
                </AppLockGate>
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route
              path="areas"
              element={
                <RequireRole roles={['admin']}>
                  <AreasPage />
                </RequireRole>
              }
            />
            <Route path="houses" element={<HousesPage />} />
            <Route path="families" element={<FamiliesPage />} />
            <Route path="dues" element={<DuesPage />} />
            <Route path="unpaid" element={<UnpaidPage />} />
            <Route path="notices" element={<NoticesPage />} />
            <Route path="funds" element={<FundsPage />} />
            <Route
              path="contribution-types"
              element={
                <RequireRole roles={['admin']}>
                  <ContributionTypesPage />
                </RequireRole>
              }
            />
            <Route
              path="users"
              element={
                <RequireRole roles={['admin']}>
                  <UsersPage />
                </RequireRole>
              }
            />
            <Route path="collections" element={<CollectionsPage />} />
            <Route
              path="finance"
              element={
                <RequireRole roles={['admin']}>
                  <FinancePage />
                </RequireRole>
              }
            />
            <Route
              path="reports"
              element={
                <RequireRole roles={['admin', 'collector']}>
                  <ReportsPage />
                </RequireRole>
              }
            />
            <Route
              path="settings"
              element={
                <RequireRole roles={['admin']}>
                  <SettingsPage />
                </RequireRole>
              }
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
