import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import axios from 'axios'
import {
  Shield,
  AlertTriangle,
  IndianRupee,
  Clock,
  Send,
  Activity,
  CreditCard,
  ArrowRight,
  ChevronRight,
  Globe,
  ShieldCheck,
  TrendingUp,
  Wallet
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import { Link } from 'react-router-dom'
import { useSocket } from '../context/SocketContext'

const Dashboard = () => {
  const { user } = useAuth()
  const socket = useSocket()
  const [recentTransactions, setRecentTransactions] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    balance: 0,
    monthlySpending: 0,
    activeAlerts: 0,
    securityScore: 92,
    platformVolume: 0,
    activeUsers: 0,
    totalTransactions: 0,
    kycPending: 0
  })
  const [securityData, setSecurityData] = useState({ score: 0, factors: [] })

  useEffect(() => {
    fetchDashboardData()
  }, [user])

  useEffect(() => {
    if (socket) {
      socket.on('new-transaction', (transaction) => {
        setRecentTransactions(prev => [transaction, ...prev].slice(0, 5))
        if (user?.role === 'user') {
          setStats(prev => ({ ...prev, balance: prev.balance - transaction.amount }))
        } else {
          setStats(prev => ({ ...prev, platformVolume: prev.platformVolume + transaction.amount }))
        }
      })

      socket.on('new-alert', ({ alert }) => {
        setAlerts(prev => [alert, ...prev].slice(0, 5))
        setStats(prev => ({ ...prev, activeAlerts: prev.activeAlerts + 1 }))
      })

      return () => {
        socket.off('new-transaction')
        socket.off('new-alert')
      }
    }
  }, [socket, user?.role])

  const fetchDashboardData = async () => {
    if (!user) return;
    try {
      const isAdmin = user.role === 'admin'

      const [transactionsRes, alertsRes, summaryRes] = await Promise.all([
        axios.get('/api/transactions?limit=5').catch(() => ({ data: { transactions: [] } })),
        axios.get('/api/alerts?limit=5').catch(() => ({ data: { alerts: [] } })),
        axios.get('/api/analytics/summary').catch(() => ({ data: {} }))
      ])

      setRecentTransactions(transactionsRes.data.transactions || [])
      setAlerts(alertsRes.data.alerts || [])

      if (isAdmin) {
        const [systemStatsRes, kycRes] = await Promise.all([
          axios.get('/api/system/stats').catch(() => ({ data: {} })),
          axios.get('/api/system/kyc/pending').catch(() => ({ data: [] }))
        ])
        const systemData = systemStatsRes.data

        setStats(prev => ({
          ...prev,
          platformVolume: systemData.transactionSummary?.totalValue || 0,
          totalTransactions: systemData.transactionSummary?.count || 0,
          activeAlerts: systemData.alertSummary?.pending || 0,
          activeUsers: systemData.userDistribution?.reduce((acc, r) => acc + r.count, 0) || 0,
          kycPending: kycRes.data.length || 0,
          securityScore: 98
        }))
      } else {
        const balanceRes = await axios.get('/api/auth/balance').catch(() => ({ data: { balance: 0 } }))
        setStats(prev => ({
          ...prev,
          balance: balanceRes.data.balance || 0,
          monthlySpending: summaryRes.data.totalAmount || 0,
          activeAlerts: (summaryRes.data.alerts || []).reduce((acc, a) => a._id === 'pending' ? a.count : acc, 0),
        }))
      }

      // Fetch Security Score (always)
      const securityRes = await axios.get('/api/users/me/security-score').catch(() => ({ data: { score: 0, factors: [] } }))
      setSecurityData(securityRes.data)
    } catch (error) {
      console.error('Dashboard Fetch error:', error)
    } finally {
      setLoading(false)
    }
  }

  const weeklyTrendData = [
    { day: 'Mon', amount: 4500 },
    { day: 'Tue', amount: 5200 },
    { day: 'Wed', amount: 3800 },
    { day: 'Thu', amount: 6500 },
    { day: 'Fri', amount: 4800 },
    { day: 'Sat', amount: 3000 },
    { day: 'Sun', amount: 2500 }
  ]

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  if (!user) return (
    <Layout>
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8 animate-fadeIn">
        {user?.status === 'pending_activation' && (
          <div className="card-premium border-primary/20 bg-primary/5 p-8 text-center animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-10 h-10 text-primary animate-pulse" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Account Pending Activation</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto text-lg leading-relaxed">
              Your identity verification is currently being processed by our compliance team. 
              <strong> Your requested balance</strong> will be provisioned once your KYC is approved!
            </p>
            <div className="mt-8 flex items-center justify-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-bold shadow-sm">
                <Clock className="w-4 h-4 text-primary" /> Verification in Progress
              </div>
            </div>
          </div>
        )}

        {user?.status !== 'pending_activation' && (
          <>
            {/* Welcome Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">Dashboard Overview</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Monitor your financial security and interactions.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-semibold border border-emerald-100 dark:border-emerald-800">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Protection Active</span>
                </div>
              </div>
            </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {user.role === 'admin' ? (
            <>
              {[
                { label: 'Platform Volume', value: formatCurrency(stats.platformVolume), icon: IndianRupee, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
                { label: 'Total Transactions', value: stats.totalTransactions, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                { label: 'System Alerts', value: stats.activeAlerts, icon: AlertTriangle, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-900/20' },
                { label: 'KYC Queue', value: stats.kycPending, icon: ShieldCheck, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' }
              ].map((stat, i) => (
                <div key={i} className="card-premium flex items-center justify-between">
                  <div>
                    <p className="text-label mb-1">{stat.label}</p>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</h3>
                  </div>
                  <div className={`p-3 rounded-lg ${stat.bg}`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {[
                { label: 'Total Balance', value: formatCurrency(stats.balance), icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
                { label: 'Weekly Spend', value: formatCurrency(stats.monthlySpending), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                { label: 'Active Alerts', value: stats.activeAlerts, icon: AlertTriangle, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-900/20' },
                { label: 'Security Score', value: `${securityData.score}%`, icon: Shield, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' }
              ].map((stat, i) => (
                <div key={i} className="card-premium flex items-center justify-between">
                  <div>
                    <p className="text-label mb-1">{stat.label}</p>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</h3>
                  </div>
                  <div className={`p-3 rounded-lg ${stat.bg}`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Spending Chart */}
          <div className="lg:col-span-2 card-premium">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-500" />
                Spending Velocity
              </h3>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button className="px-3 py-1 text-xs font-bold bg-white dark:bg-slate-700 shadow-sm rounded-md text-slate-900 dark:text-white">7D</button>
                <button className="px-3 py-1 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">30D</button>
              </div>
            </div>
            <div className="h-[300px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="#4f46e5"
                    fillOpacity={0.05}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Security Wall */}
          <div className="card-premium flex flex-col h-full bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" />
                {user.role === 'admin' ? 'Platform Status' : 'Virtual Bank Details'}
              </h3>
            </div>
            <div className="space-y-4 flex-1">
              {user.role === 'admin' ? (
                <>
                  {[
                    { label: 'Total Active Users', status: stats.activeUsers || 'Loading...', color: 'text-emerald-500' },
                    { label: 'Last Security Scan', status: '2m ago', color: 'text-slate-500' },
                    { label: 'Active Analysts', status: '4', color: 'text-slate-900 dark:text-white font-bold' },
                    { label: 'Traffic Guard', status: 'Active', color: 'text-indigo-500' }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0 dark:border-slate-800">
                      <span className="text-sm font-medium text-slate-500">{item.label}</span>
                      <span className={`text-sm font-semibold ${item.color}`}>{item.status}</span>
                    </div>
                  ))}
                </>
              ) : (
                <div className="space-y-6">
                  <div className="p-4 bg-primary/5 rounded-2xl border border-primary/20 relative overflow-hidden group">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">Account Number</p>
                    <h4 className="text-xl font-mono font-bold text-slate-900 dark:text-white tracking-[0.2em]">
                      {user.bankDetails?.accountNumber?.replace(/(\d{4})/g, '$1 ').trim() || '•••• •••• ••••'}
                    </h4>
                    <div className="mt-4 flex justify-between items-end">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bank Partner</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{user.bankDetails?.bankName || 'FinShield Partner'}</p>
                      </div>
                      <Shield className="w-6 h-6 text-primary opacity-20" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Security Factors</p>
                    {securityData.factors.slice(0, 3).map((factor, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${factor.status === 'complete' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                          <span className="text-slate-600 dark:text-slate-400 font-medium">{factor.name}</span>
                        </div>
                        <span className={factor.status === 'complete' ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                          {factor.status === 'complete' ? `+${factor.impact}` : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                <button className="w-full btn-primary text-sm flex items-center justify-center gap-2 py-3">
                  {user.role === 'admin' ? 'View Platform Logs' : 'View Account Statement'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Lists Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Recent Activity */}
          <div className="card-premium">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-900 dark:text-white transition-colors">Recent Transactions</h3>
              <Link to="/transactions" className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
                View All <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-1">
              {recentTransactions.length > 0 ? recentTransactions.map((tx, i) => (
                <div key={tx.id || i} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-slate-500" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{tx.description || `Transfer #${tx.id?.slice(0, 4) || '0000'}`}</p>
                      <p className="text-xs text-slate-500">{new Date(tx.timestamp).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(tx.amount)}</p>
                    <span className={`inline-block w-2 h-2 rounded-full mt-1 ${tx.status === 'safe' ? 'bg-emerald-500' : tx.status === 'suspicious' ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-slate-500 text-center py-8">No recent activity.</p>
              )}
            </div>
          </div>

          {/* Security Alerts */}
          <div className="card-premium">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-900 dark:text-white transition-colors">Latest Threats</h3>
              <Link to="/alerts" className="text-xs font-bold text-rose-500 hover:underline">Manage Security</Link>
            </div>
            <div className="space-y-3">
              {user.role === 'admin' && stats.kycPending > 0 && (
                <Link to="/admin/kyc" className="p-4 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 flex items-start gap-3 hover:bg-amber-100 transition-colors">
                  <ShieldCheck className="w-5 h-5 text-amber-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200 leading-tight">Identity Verifications Pending</p>
                    <p className="text-[11px] text-amber-700 mt-1 uppercase font-semibold">{stats.kycPending} users waiting for review</p>
                  </div>
                </Link>
              )}
              {alerts.length > 0 ? alerts.map((alert, i) => (
                <div key={alert.id || i} className={`p-4 rounded-lg border flex items-start gap-3 ${alert.type === 'fraud' ? 'bg-rose-50 border-rose-100 dark:bg-rose-900/10 dark:border-rose-800' : 'bg-amber-50 border-amber-100 dark:bg-amber-900/10 dark:border-amber-800'}`}>
                  <AlertTriangle className={`w-5 h-5 mt-0.5 ${alert.type === 'fraud' ? 'text-rose-500' : 'text-amber-500'}`} />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{alert.message}</p>
                    <p className="text-[11px] text-slate-500 mt-1 uppercase font-semibold">Today at {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <ShieldCheck className="w-12 h-12 mb-2 opacity-20" />
                  <p className="text-sm font-medium">Your account is fully protected.</p>
                </div>
              )}
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </Layout>
  )
}

export default Dashboard
