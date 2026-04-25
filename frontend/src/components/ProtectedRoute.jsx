import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from './LoadingSpinner'

const ProtectedRoute = ({ children, requiredRole, allowPending = false }) => {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) {
    // Redirect to login but save the attempted location
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check for required role
  if (requiredRole && user.role !== requiredRole && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  // Check for account status (only 'active' users can access the platform, unless allowPending is true)
  if (!allowPending && user.status === 'pending_activation' && user.role === 'user') {
    // If user is pending and not an admin/analyst, they should only see the registration status or be redirected to /register
    // However, if they just finished registration, we stay on /register (the component handles the view)
    if (location.pathname !== '/register') {
      return <Navigate to="/register" replace />
    }
  }

  return children
}

export default ProtectedRoute
