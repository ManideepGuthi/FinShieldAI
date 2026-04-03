import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  LayoutDashboard,
  Receipt,
  AlertTriangle,
  BarChart3,
  User,
  Users,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Shield,
  Send,
  CreditCard,
  Globe,
  FileText,
  Settings,
  ShieldCheck
} from 'lucide-react'
import LoadingSpinner from './LoadingSpinner'
import PaymentModal from './PaymentModal'
import ChatBot from './ChatBot'
import { useSocket } from '../context/SocketContext'

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const { user, geoData, logout, authLoading, fetchUser } = useAuth()
  const socket = useSocket()
  const { darkMode, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (socket) {
      socket.on('KYC_REVOKED', (data) => {
        alert(`⚠️ ${data.message}`)
        // Refresh user data to update profile UI
        fetchUser()
      })

      return () => {
        socket.off('KYC_REVOKED')
      }
    }
  }, [socket, fetchUser])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['user', 'analyst', 'admin'] },
    { path: '/analyst/dashboard', label: 'Analyst Hub', icon: Shield, roles: ['analyst', 'admin'] },
    { path: '/balance', label: 'Balance', icon: CreditCard, roles: ['user', 'analyst', 'admin'] },
    { path: '/transactions', label: 'Transactions', icon: Receipt, roles: ['user', 'analyst', 'admin'] },
    { path: '/alerts', label: 'Alerts', icon: AlertTriangle, roles: ['user', 'analyst', 'admin'] },
    { path: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['analyst', 'admin'] },
    { path: '/support', label: 'Support', icon: Globe, roles: ['user', 'analyst', 'admin'] },
    { path: '/profile', label: 'Profile', icon: User, roles: ['user', 'analyst', 'admin'] }
  ]

  const adminNavItems = [
    { path: '/users', label: 'User Management', icon: Users, roles: ['admin', 'analyst'] },
    { path: '/admin/kyc', label: 'KYC Verification', icon: ShieldCheck, roles: ['admin', 'dataSecurity'] },
    { path: '/admin/logs', label: 'Audit Logs', icon: FileText, roles: ['admin'] },
    { path: '/admin/settings', label: 'System Settings', icon: Settings, roles: ['admin'] }
  ]

  const filteredNavItems = navItems.filter(item =>
    item.roles.includes(user?.role)
  )

  const filteredAdminItems = adminNavItems.filter(item =>
    item.roles.includes(user?.role)
  )

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">FinShield</span>
          </div>
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        <nav className="p-4 space-y-1 mt-4">
          <p className="px-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Main Menu</p>
          {filteredNavItems.map(item => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${isActive
                  ? 'bg-slate-100 dark:bg-slate-800 text-primary font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                <span className="text-sm">{item.label}</span>
              </Link>
            )
          })}

          {filteredAdminItems.length > 0 && (
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="px-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Administration</p>
              {filteredAdminItems.map(item => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${isActive
                      ? 'bg-slate-100 dark:bg-slate-800 text-primary font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          )}

          {user?.role === 'user' && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 px-4">
              <button
                onClick={() => {
                  setShowPaymentModal(true)
                  setSidebarOpen(false)
                }}
                className="w-full h-10 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
                <span>Quick Transfer</span>
              </button>
            </div>
          )}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors font-medium group"
          >
            <LogOut className="w-5 h-5 group-hover:text-rose-500" />
            <span className="text-sm">Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main content wrapper */}
      <div className="lg:ml-64 flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 flex items-center bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between w-full px-8 lg:px-10">
            <button
              className="lg:hidden p-2 text-slate-600 dark:text-slate-400"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex-1 px-4 hidden md:flex items-center gap-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                <span>Server Online</span>
                <span className="mx-2 text-slate-300 dark:text-slate-700">|</span>
                <span className="flex items-center gap-1.5 normal-case font-medium">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  {geoData.city}, {geoData.country}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={toggleTheme}
                className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                title="Toggle Theme"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <div className="flex items-center gap-3 pl-4 border-l border-slate-200 dark:border-slate-800">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">{user?.name}</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{user?.role}</p>
                </div>
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  <User className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-10 overflow-auto">
          {children}
        </main>
      </div>

      {/* Modal */}
      {showPaymentModal && (
        <PaymentModal
          onClose={() => setShowPaymentModal(false)}
          onSuccess={() => {
            setShowPaymentModal(false)
            window.location.reload()
          }}
        />
      )}
      <ChatBot />
    </div>
  )
}

export default Layout
