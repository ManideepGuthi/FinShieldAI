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

import { SocketProvider } from './context/SocketContext'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<Login />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/balance" element={<Balance />} />
              <Route path="/wallet" element={<Wallet />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/users" element={<Users />} />
              <Route path="/admin/logs" element={<AdminLogs />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
              <Route path="/admin/kyc" element={<KYCManagement />} />
              <Route path="/analyst/dashboard" element={<AnalystDashboard />} />
              <Route path="/support" element={<Support />} />
            </Routes>
          </Router>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
