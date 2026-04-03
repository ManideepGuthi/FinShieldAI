import { useState, useEffect } from 'react'
import axios from 'axios'
import { IndianRupee, TrendingUp, Activity, Plus } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import DepositModal from './DepositModal'

const SidebarBalance = ({ user }) => {
  const [showDepositModal, setShowDepositModal] = useState(false)
  const EMPTY_CHART_DATA = [
    { date: 'Mon', amount: 0 },
    { date: 'Tue', amount: 0 },
    { date: 'Wed', amount: 0 },
    { date: 'Thu', amount: 0 },
    { date: 'Fri', amount: 0 },
    { date: 'Sat', amount: 0 },
    { date: 'Sun', amount: 0 }
  ]
  const [balance, setBalance] = useState(5000)
  const [transactionHistory, setTransactionHistory] = useState([])
  const [stats, setStats] = useState({
    monthlySpend: 0,
    transactions: 0,
    avgTransaction: 0
  })

  useEffect(() => {
    fetchUserData()
  }, [user?._id])

  const fetchUserData = async () => {
    try {
      const [balanceRes, transRes] = await Promise.all([
        axios.get('/api/auth/balance'),
        axios.get('/api/transactions?limit=7')
      ])
      setBalance(balanceRes.data.balance || 0)
      const txns = transRes.data.transactions || []
      if (txns.length > 0) {
        setTransactionHistory(txns)
        calculateStats(txns)
      } else {
        // No transactions yet — use empty placeholders so chart still renders
        setTransactionHistory(EMPTY_CHART_DATA)
        calculateStats(EMPTY_CHART_DATA)
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
      setBalance(0)
      setTransactionHistory(EMPTY_CHART_DATA)
      calculateStats(EMPTY_CHART_DATA)
    }
  }

  const calculateStats = (transactions) => {
    const total = transactions.reduce((sum, t) => sum + (t.amount || 0), 0)
    setStats({
      monthlySpend: total,
      transactions: transactions.length,
      avgTransaction: transactions.length > 0 ? Math.round(total / transactions.length) : 0
    })
  }

  // Prepare chart data — handle both real DB transactions and demo data
  const chartData = transactionHistory.map(t => ({
    name: t.date
      ? t.date
      : new Date(t.timestamp || t.createdAt).toLocaleDateString('en-US', { weekday: 'short' }),
    amount: t.amount || 0
  }))

  return (
    <div className="card-premium h-fit flex flex-col space-y-6">
      {/* Header */}
      <div>
        <p className="text-label mb-2 uppercase tracking-wider font-semibold">Account Balance</p>
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              ₹{balance.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-emerald-500 font-bold bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-md">+2.5%</span>
          </div>
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl">
            <IndianRupee className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-2 font-medium italic">Available for immediate withdrawal</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-3">
        <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-hover">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Transactions</span>
          </div>
          <span className="font-bold text-slate-900 dark:text-white">{stats.transactions}</span>
        </div>

        <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-hover">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Monthly Spend</span>
          </div>
          <span className="font-bold text-slate-900 dark:text-white">₹{stats.monthlySpend.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Transaction Graph */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-4 uppercase tracking-widest flex items-center gap-2">
          <Activity className="w-3 h-3 text-indigo-500" />
          7-Day Spending
        </h3>
        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                tick={{ fontSize: 10, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dy={10}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
                itemStyle={{ color: '#fff', fontWeight: 600 }}
                formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
              />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="#4f46e5"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 4, fill: '#4f46e5', strokeWidth: 0 }}
                isAnimationActive={true}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-4 mt-auto text-[10px] text-slate-400 font-medium flex items-center justify-between opacity-60">
        <span>SECURITY VERIFIED</span>
        <span>{new Date().toLocaleTimeString()}</span>
      </div>

      {/* Add Balance CTA */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <button
          onClick={() => setShowDepositModal(true)}
          className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all active:scale-95 group"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
          <span>Add Balance</span>
        </button>
      </div>

      {/* Deposit Modal */}
      {showDepositModal && (
        <DepositModal 
          onClose={() => setShowDepositModal(false)}
          onSuccess={(newBalance) => {
            setBalance(newBalance)
            fetchUserData()
          }}
        />
      )}
    </div>
  )
}

export default SidebarBalance
