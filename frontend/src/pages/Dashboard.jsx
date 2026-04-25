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
  Wallet,
  RefreshCw,
  QrCode,
  Scan,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react'
import {
  AreaChart, Area,
  BarChart, Bar, Legend, Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import { Link } from 'react-router-dom'
import { useSocket } from '../context/SocketContext'
import QRCodeDisplay from '../components/QRCodeDisplay'
import QRScanner from '../components/QRScanner'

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
  const [spendingTrend, setSpendingTrend] = useState([])
  const [chartData, setChartData] = useState([])
  const [isFlipped, setIsFlipped] = useState(false)
  const [showCardModal, setShowCardModal] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [showScannerModal, setShowScannerModal] = useState(false)
  const [transferData, setTransferData] = useState({
    amount: '',
    recipientAccount: '',
    cvv: '',
    transactionPin: '',
    merchant: 'P2P Transfer'
  })
  const [transferStatus, setTransferStatus] = useState({ type: '', message: '' })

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

  useEffect(() => {
    if (socket) {
      socket.on('KYC_STATUS_UPDATED', (data) => {
        // Refresh dashboard data when KYC status changes
        fetchDashboardData()
        // If the user is on this page, they might want to know immediately
        if (data.message) {
          // You could add a toast here if available, but for now we just refresh
          console.log('KYC Status Update:', data.message)
        }
      })

      return () => {
        socket.off('KYC_STATUS_UPDATED')
      }
    }
  }, [socket])

  const fetchDashboardData = async () => {
    if (!user) return;
    try {
      const isAdmin = user.role === 'admin'

      const [transactionsRes, alertsRes, summaryRes, trendsRes, fullHistoryRes] = await Promise.all([
        axios.get('/api/transactions?limit=5').catch(() => ({ data: { transactions: [] } })),
        axios.get('/api/alerts?limit=5').catch(() => ({ data: { alerts: [] } })),
        axios.get('/api/analytics/summary').catch(() => ({ data: {} })),
        axios.get('/api/analytics/trends?days=7').catch(() => ({ data: { trends: [] } })),
        axios.get('/api/transactions?limit=50').catch(() => ({ data: { transactions: [] } }))
      ])

      setRecentTransactions(transactionsRes.data.transactions || [])
      setAlerts(alertsRes.data.alerts || [])

      // Process Trends for Analytics Component
      const fullHistory = fullHistoryRes.data.transactions || [];
      const groupedData = fullHistory.reduce((acc, tx) => {
        const date = new Date(tx.timestamp || tx.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        if (!acc[date]) acc[date] = { date, Credits: 0, Debits: 0 };
        
        let dir = 'debit';
        if (tx.type === 'deposit' || tx.type === 'refund') dir = 'credit';
        else if (tx.type === 'transfer') {
          const recipientId = tx.recipientUserId?._id || tx.recipientUserId;
          if (recipientId === user?._id) dir = 'credit';
        }
        
        if (dir === 'credit') acc[date].Credits += tx.amount;
        else acc[date].Debits += tx.amount;
        
        return acc;
      }, {});
      setChartData(Object.values(groupedData).sort((a,b) => new Date(a.date) - new Date(b.date)));

      // Process Trends
      const rawTrends = trendsRes.data.trends || []
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      const formattedTrends = rawTrends.map(item => ({
        day: dayNames[new Date(item._id).getDay()],
        amount: item.totalAmount
      }))
      setSpendingTrend(formattedTrends.length > 0 ? formattedTrends : [
        { day: 'Mon', amount: 0 }, { day: 'Tue', amount: 0 }, { day: 'Wed', amount: 0 },
        { day: 'Thu', amount: 0 }, { day: 'Fri', amount: 0 }, { day: 'Sat', amount: 0 }, { day: 'Sun', amount: 0 }
      ])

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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  const getTransactionDirection = (tx) => {
    if (!user) return 'debit';
    if (tx.type === 'deposit' || tx.type === 'refund') return 'credit';
    if (tx.type === 'withdrawal' || tx.type === 'purchase' || tx.type === 'bill') return 'debit';
    if (tx.type === 'transfer') {
      const recipientId = tx.recipientUserId?._id || tx.recipientUserId;
      const senderId = tx.userId?._id || tx.userId;
      if (recipientId === user._id) return 'credit';
      if (senderId === user._id) return 'debit';
    }
    return 'debit'; // Fallback
  }

  const handleQRScanSuccess = (decodedText) => {
    // Format: finshield:ACC1234567890[:AMOUNT]
    if (decodedText.startsWith('finshield:')) {
      const parts = decodedText.split(':')
      const acc = parts[1]
      const amt = parts[2] || ''
      
      setTransferData(prev => ({
        ...prev,
        recipientAccount: acc,
        amount: amt
      }))
      
      setShowScannerModal(false)
      // Smooth scroll to transfer form if on mobile
      document.getElementById('transfer-form')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleTransfer = async (e) => {
    e.preventDefault()
    setTransferStatus({ type: 'loading', message: 'Processing secure transfer...' })
    try {
      const response = await axios.post('/api/transactions', {
        ...transferData,
        amount: parseFloat(transferData.amount),
        type: 'transfer'
      })
      setTransferStatus({ type: 'success', message: `Successfully transferred ₹${transferData.amount} to ${transferData.recipientAccount}` })
      setTransferData({ amount: '', recipientAccount: '', cvv: '', transactionPin: '', merchant: 'P2P Transfer' })
      fetchDashboardData()
    } catch (error) {
      setTransferStatus({ type: 'error', message: error.response?.data?.error || 'Transfer failed' })
    }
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
          <div className="card-premium border-amber-200 bg-gradient-to-br from-amber-50 to-white dark:from-amber-900/10 dark:to-slate-900 p-10 text-center animate-in zoom-in-95 duration-500 shadow-xl shadow-amber-500/5">
            <div className="w-24 h-24 bg-amber-100 dark:bg-amber-900/30 rounded-3xl flex items-center justify-center mx-auto mb-8 rotate-3 group-hover:rotate-6 transition-transform">
              <Shield className="w-12 h-12 text-amber-600 animate-pulse" />
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-3 tracking-tight">Identity Verification Pending</h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-lg leading-relaxed font-medium">
              We've received your application. Our compliance team is currently reviewing your documents to ensure the highest security standards.
            </p>
            <div className="mt-10 flex flex-col items-center gap-6">
              <div className="flex items-center gap-3 px-6 py-3 bg-white dark:bg-slate-800 rounded-2xl border border-amber-100 dark:border-amber-800 text-sm font-bold shadow-sm text-amber-700 dark:text-amber-400">
                <Clock className="w-5 h-5 animate-spin-slow" /> 
                Awaiting Administrator Approval
              </div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                Please wait until your verification and request is accepted. 
                <br />Everything will activate automatically.
              </p>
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
                Financial Balance & Analytics
              </h3>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button className="px-3 py-1 text-xs font-bold bg-white dark:bg-slate-700 shadow-sm rounded-md text-slate-900 dark:text-white">Insights</button>
              </div>
            </div>
            <div className="h-[300px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.2} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(val) => `₹${val/1000}k`} />
                  <RechartsTooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', color: '#1f2937' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }}/>
                  <Bar dataKey="Credits" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="Debits" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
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
                  {/* Premium Virtual Card */}
                  <div 
                    className="perspective-1000 w-full h-48 cursor-pointer group"
                    onClick={() => setIsFlipped(!isFlipped)}
                  >
                    <div className={`relative w-full h-full transition-transform duration-700 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                      {/* Front of Card */}
                      <div className="absolute inset-0 w-full h-full rounded-2xl p-6 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 text-white shadow-xl backface-hidden flex flex-col justify-between overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10">
                          <Shield className="w-32 h-32 rotate-12" />
                        </div>
                        <div className="flex justify-between items-start relative z-10">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">FinShield Platinum</span>
                            <div className="flex items-center gap-1 mt-1">
                              <ShieldCheck className="w-4 h-4 text-emerald-300" />
                              <span className="text-xs font-bold uppercase">Dynamic Protection</span>
                            </div>
                          </div>
                          <div className="w-12 h-8 bg-white/20 rounded-md backdrop-blur-md flex items-center justify-center font-bold text-[10px] italic">VISA</div>
                        </div>
                        
                        <div className="relative z-10">
                           <h4 className="text-xl font-mono font-bold tracking-[0.2em] mb-4 text-shadow-premium">
                            {user.bankDetails?.accountNumber?.match(/.{1,4}/g)?.join(' ') || '•••• •••• •••• ••••'}
                          </h4>
                          <div className="flex justify-between items-end">
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Card Holder</p>
                              <p className="text-sm font-bold tracking-tight uppercase">{user.name}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Expires</p>
                              <p className="text-xs font-bold font-mono">{user.bankDetails?.expiryDate || 'MM/YY'}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Back of Card */}
                      <div className="absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 shadow-xl backface-hidden rotate-y-180 overflow-hidden">
                        <div className="w-full h-10 bg-black mt-6"></div>
                        <div className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="flex-1 h-8 bg-slate-300 rounded flex items-center justify-end px-3">
                                    <span className="text-slate-900 font-mono font-bold italic">{user.bankDetails?.cvv || '•••'}</span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">CVV Security Code</span>
                            </div>
                            <div className="mt-8">
                                <p className="text-[8px] text-slate-500 leading-tight">
                                    This card is digitally protected by FinShield AI. Any unauthorized usage will trigger an immediate freeze. Do not share your CVV or Transaction PIN with anyone.
                                </p>
                            </div>
                            <div className="mt-4 flex justify-between items-center opacity-30">
                                <Shield className="w-6 h-6 text-white" />
                                <span className="text-xs font-bold text-white italic">PLATINUM</span>
                            </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <button 
                        onClick={() => setShowQRModal(true)}
                        className="flex items-center justify-center gap-2 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 rounded-xl text-xs font-bold transition-all border border-emerald-100 dark:border-emerald-800"
                    >
                        <QrCode className="w-3.5 h-3.5" /> My QR
                    </button>
                    <button 
                        onClick={() => setShowScannerModal(true)}
                        className="flex items-center justify-center gap-2 py-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-all border border-indigo-100 dark:border-indigo-800"
                    >
                        <Scan className="w-3.5 h-3.5" /> Scan to Pay
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => setShowCardModal(true)}
                        className="flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl text-xs font-bold transition-all"
                    >
                        <Activity className="w-3.5 h-3.5" /> Full Details
                    </button>
                    <button 
                        onClick={() => setIsFlipped(!isFlipped)}
                        className="flex items-center justify-center gap-2 py-2.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-bold transition-all"
                    >
                        <RefreshCw className="w-3.5 h-3.5" /> Flip Card
                    </button>
                  </div>
                  
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Guard Factors</p>
                    {securityData.factors.slice(0, 2).map((factor, i) => (
                      <div key={i} className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${factor.status === 'complete' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                          <span className="text-slate-600 dark:text-slate-400 font-medium">{factor.name}</span>
                        </div>
                        <span className="text-emerald-600 font-bold">Safe</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                <Link 
                  to={user.role === 'admin' ? '/admin/logs' : '/transactions'}
                  className="w-full btn-primary text-sm flex items-center justify-center gap-2 py-3"
                >
                  {user.role === 'admin' ? 'View Platform Logs' : 'View Account Statement'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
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
              {recentTransactions.length > 0 ? recentTransactions.map((tx, i) => {
                const direction = getTransactionDirection(tx);
                const isCredit = direction === 'credit';
                return (
                <div key={tx._id || tx.id || i} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isCredit ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400'}`}>
                      {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white capitalize">{tx.type} {(tx.id || tx._id) ? `#${(tx.id || tx._id)?.toString().slice(-4)}` : ''}</p>
                      <p className="text-xs text-slate-500">{new Date(tx.timestamp || tx.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                      {isCredit ? '+' : '-'} {formatCurrency(tx.amount)}
                    </p>
                    <span className={`inline-block w-2 h-2 rounded-full mt-1 ${tx.status === 'safe' ? 'bg-emerald-500' : tx.status === 'suspicious' ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                  </div>
                </div>
              )}) : (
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
        {/* Card Details Modal */}
        {showCardModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
                <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-200 dark:border-slate-800">
                    <div className="p-8">
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">FinShield Card Details</h3>
                                <p className="text-slate-500 font-medium">Virtual Security Token for {user.name}</p>
                            </div>
                            <button onClick={() => setShowCardModal(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors">✕</button>
                        </div>

                        <div className="perspective-1000 w-full h-64 mb-8">
                            <div className={`relative w-full h-full transition-transform duration-700 preserve-3d cursor-pointer ${isFlipped ? 'rotate-y-180' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
                                <div className="absolute inset-0 w-full h-full rounded-2xl p-8 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 text-white backface-hidden flex flex-col justify-between">
                                    <h4 className="text-2xl font-mono font-bold tracking-[0.25em]">{user.bankDetails?.accountNumber?.match(/.{1,4}/g)?.join(' ') || '•••• •••• •••• ••••'}</h4>
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className="text-xs uppercase opacity-70">Card Holder</p>
                                            <p className="text-lg font-bold">{user.name}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs uppercase opacity-70">Expiry</p>
                                            <p className="text-lg font-bold">{user.bankDetails?.expiryDate || 'MM/YY'}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute inset-0 w-full h-full rounded-2xl bg-slate-900 backface-hidden rotate-y-180 p-8">
                                    <div className="w-full h-12 bg-black -mx-8 absolute top-8"></div>
                                    <div className="mt-20 flex justify-between items-center bg-slate-100 rounded px-4 py-2">
                                        <span className="text-slate-400 font-mono italic">Signature not required</span>
                                        <span className="text-slate-900 font-mono font-extrabold text-xl italic">{user.bankDetails?.cvv || '•••'}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-8 italic text-center">ELECTRONIC USE ONLY - PROTECTED BY FINSHIELD AI</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                                <p className="text-xs font-bold text-slate-500 uppercase mb-1">Status</p>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                    <span className="text-sm font-bold text-emerald-600">Digitally Verified & Active</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsFlipped(!isFlipped)}
                                className="w-full btn-primary flex items-center justify-center gap-2"
                            >
                                <RefreshCw className="w-4 h-4" /> Flip to {isFlipped ? 'Front' : 'Back (CVV)'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* P2P Transfer Section */}
        {user.role === 'user' && (
            <div className="card-premium h-full bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Secure P2P Transfer</h3>
                        <p className="text-sm text-slate-500">Send money instantly using recipient's account number</p>
                    </div>
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl">
                        <Send className="w-6 h-6 text-indigo-600" />
                    </div>
                </div>

                <form id="transfer-form" onSubmit={handleTransfer} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Recipient Account #</label>
                            <input
                                type="text"
                                className="input-standard focus:ring-primary/40 font-mono"
                                placeholder="ACC1234567890"
                                required
                                value={transferData.recipientAccount}
                                onChange={(e) => setTransferData({ ...transferData, recipientAccount: e.target.value.toUpperCase() })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Amount (INR)</label>
                            <div className="relative">
                                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="number"
                                    className="input-standard pl-10 focus:ring-emerald-500/20"
                                    placeholder="0.00"
                                    required
                                    value={transferData.amount}
                                    onChange={(e) => setTransferData({ ...transferData, amount: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Card CVV</label>
                            <input
                                type="password"
                                maxLength={3}
                                className="input-standard focus:ring-rose-500/20 text-center tracking-[0.3em] font-mono"
                                placeholder="•••"
                                required
                                value={transferData.cvv}
                                onChange={(e) => setTransferData({ ...transferData, cvv: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Transaction PIN</label>
                            <input
                                type="password"
                                maxLength={4}
                                className="input-standard focus:ring-primary/40 text-center tracking-[0.3em] font-mono"
                                placeholder="••••"
                                required
                                value={transferData.transactionPin}
                                onChange={(e) => setTransferData({ ...transferData, transactionPin: e.target.value })}
                            />
                        </div>
                    </div>

                    {transferStatus.message && (
                        <div className={`p-4 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2 ${
                            transferStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 
                            transferStatus.type === 'error' ? 'bg-rose-50 text-rose-800' : 'bg-blue-50 text-blue-800'
                        }`}>
                            <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                            <p className="text-sm font-bold">{transferStatus.message}</p>
                        </div>
                    )}

                    <button 
                        type="submit" 
                        disabled={transferStatus.type === 'loading'}
                        className="btn-primary w-full md:w-auto px-12 h-14 text-base flex items-center justify-center gap-3 shadow-indigo-500/20 shadow-xl"
                    >
                        {transferStatus.type === 'loading' ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Shield className="w-5 h-5" />}
                        Execute Secure Transfer
                    </button>
                </form>
            </div>
        )}

        {/* QR Display Modal */}
        {showQRModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
                <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-200 dark:border-slate-800">
                    <QRCodeDisplay 
                        user={user} 
                        onClose={() => setShowQRModal(false)} 
                    />
                </div>
            </div>
        )}

        {/* QR Scanner Modal */}
        {showScannerModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
                <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-200 dark:border-slate-800">
                    <QRScanner 
                        onScanSuccess={handleQRScanSuccess} 
                        onClose={() => setShowScannerModal(false)} 
                    />
                </div>
            </div>
        )}
      </div>
    </Layout>
  )
}

export default Dashboard
