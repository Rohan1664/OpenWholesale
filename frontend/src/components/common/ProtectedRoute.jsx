import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLoginModal } from '../../context/LoginModalContext'

const ProtectedRoute = ({ roles }) => {
  const { isAuthenticated, user, isLoading } = useAuth()
  const location = useLocation()
  const { openLogin } = useLoginModal()
  const returnTo = `${location.pathname}${location.search}${location.hash}`

  useEffect(() => {
    if (!isLoading && !isAuthenticated) openLogin({ returnTo })
  }, [isLoading, isAuthenticated, openLogin, returnTo])

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" /></div>
  }

  if (!isAuthenticated) return <Navigate to="/" replace />

  if (roles?.length && !roles.includes(user?.role)) {
    if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />
    if (user?.role === 'delivery') return <Navigate to="/delivery/dashboard" replace />
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
