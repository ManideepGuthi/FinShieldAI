import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Alerts from './pages/Alerts'
import Analytics from './pages/Analytics'
import Profile from './pages/Profile'
import Users from './pages/Users'
import Wallet from './pages/Wallet'
import Balance from './pages/Balance'
import AdminLogs from './pages/AdminLogs'
import AdminSettings from './pages/AdminSettings'
import KYCManagement from './pages/KYCManagement'
import AnalystDashboard from './pages/AnalystDashboard'
import Support from './pages/Support'

import ProtectedRoute from './components/ProtectedRoute'
import { SocketProvider } from './context/SocketContext'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<Navigate to="/login" replace />} />

              {/* User Protected Routes */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/balance" element={<ProtectedRoute><Balance /></ProtectedRoute>} />
              <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
              <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />

              {/* Analyst/Admin Protected Routes */}
              <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute requiredRole="analyst"><Analytics /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute requiredRole="analyst"><Users /></ProtectedRoute>} />
              <Route path="/analyst/dashboard" element={<ProtectedRoute requiredRole="analyst"><AnalystDashboard /></ProtectedRoute>} />

              {/* Admin Only Routes */}
              <Route path="/admin/logs" element={<ProtectedRoute requiredRole="admin"><AdminLogs /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute requiredRole="admin"><AdminSettings /></ProtectedRoute>} />
              <Route path="/admin/kyc" element={<ProtectedRoute requiredRole="admin"><KYCManagement /></ProtectedRoute>} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Router>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
