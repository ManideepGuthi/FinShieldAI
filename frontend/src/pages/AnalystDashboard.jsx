import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { 
  ShieldAlert, 
  Users as UsersIcon, 
  Receipt, 
  AlertTriangle, 
  CheckCircle,
  Ban,
  Unlock,
  Eye,
  ArrowRight
} from 'lucide-react'
import { Link } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'

const AnalystDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    blockedUsers: 0,
    flaggedTransactions: 0,
    highRiskUsers: []
  })
  const [recentTransactions, setRecentTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [usersRes, transRes] = await Promise.all([
        axios.get('/api/users?limit=100'),
        axios.get('/api/transactions?status=suspicious&limit=5')
      ])

      const allUsers = usersRes.data.users
      const blocked = allUsers.filter(u => u.security?.lockUntil && new Date(u.security.lockUntil) > new Date())
      
      setStats({
        totalUsers: allUsers.length,
        blockedUsers: blocked.length,
        flaggedTransactions: transRes.data.total,
        highRiskUsers: allUsers.filter(u => u.status === 'suspended').slice(0, 5)
      })
      setRecentTransactions(transRes.data.transactions)
    } catch (error) {
      console.error('Error fetching analyst dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Analyst CommandCenter</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time fraud monitoring and account control</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg border border-emerald-100 dark:border-emerald-800/50">
            <CheckCircle className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">System Secure</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-premium group hover:border-primary/50 transition-all">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <UsersIcon className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalUsers}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Network Nodes</p>
              </div>
            </div>
          </div>
          <div className="card-premium group hover:border-rose-500/50 transition-all border-rose-100 dark:border-rose-900/20">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Ban className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <p className="text-3xl font-bold text-rose-600">{stats.blockedUsers}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Active Lockdowns</p>
              </div>
            </div>
          </div>
          <div className="card-premium group hover:border-amber-500/50 transition-all border-amber-100 dark:border-amber-900/20">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldAlert className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-3xl font-bold text-amber-600">{stats.flaggedTransactions}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Priority Alerts</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Suspicious Transactions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                Recent Suspicious Activity
              </h3>
              <Link to="/transactions" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="card-premium min-h-[400px] p-0 overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTransactions.length > 0 ? recentTransactions.map(txn => (
                  <div key={txn._id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">₹{txn.amount.toLocaleString()}</p>
                        <p className="text-[11px] text-slate-500">{txn.userId?.name} • {txn.merchant?.name || 'Peer Transfer'}</p>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <div className="hidden sm:block">
                        <p className="text-xs font-bold text-amber-600">Risk: {txn.riskScore}%</p>
                        <p className="text-[10px] text-slate-400">{new Date(txn.timestamp).toLocaleTimeString()}</p>
                      </div>
                      <Link to={`/transactions`} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                        <Eye className="w-4 h-4 text-slate-400" />
                      </Link>
                    </div>
                  </div>
                )) : (
                  <div className="flex flex-col items-center justify-center h-[300px] text-slate-400">
                    <CheckCircle className="w-12 h-12 mb-3 opacity-20" />
                    <p className="text-sm">No suspicious transactions detected</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* User Status Management */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-primary" />
                Threat Mitigation
              </h3>
              <Link to="/users" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
                Manage All Users <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="card-premium min-h-[400px] p-6 space-y-6">
              <div className="bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                  <h4 className="text-sm font-bold text-rose-900 dark:text-rose-400">Active Lockdown Protocol</h4>
                </div>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                  Locking a user account will immediately invalidate their current session and prevent any further financial transactions for 24 hours. Actions are logged and reported to the Administrator.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">High Risk Nodes</p>
                {stats.highRiskUsers.length > 0 ? stats.highRiskUsers.map(u => (
                  <div key={u._id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                        {u.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-[10px] text-slate-500">{u.email}</p>
                      </div>
                    </div>
                    <Link to="/users" className="btn-premium py-1 px-3 text-[10px] bg-white border border-slate-200 text-slate-600">
                      Investigate
                    </Link>
                  </div>
                )) : (
                   <div className="p-12 text-center text-slate-400 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
                    <p className="text-sm">No high-risk users flagged</p>
                  </div>
                )}
              </div>

              <div className="pt-4 mt-auto border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-4">
                  <Link to="/users" className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <Ban className="w-6 h-6 text-rose-500 mb-2" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Apply Block</span>
                  </Link>
                  <Link to="/users" className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <Unlock className="w-6 h-6 text-emerald-500 mb-2" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Release Node</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default AnalystDashboard
