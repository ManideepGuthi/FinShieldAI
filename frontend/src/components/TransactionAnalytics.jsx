import { useState, useEffect } from 'react'
import axios from 'axios'
import { TrendingUp, IndianRupee, Shield, AlertTriangle, Activity } from 'lucide-react'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'

const TransactionAnalytics = () => {
  const [timeRange, setTimeRange] = useState('week')
  const [analyticsData, setAnalyticsData] = useState([])
  const [categoryData, setCategoryData] = useState([])

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`/api/analytics/transactions?range=${timeRange}`)
      setAnalyticsData(response.data.timeline)
      setCategoryData(response.data.byCategory)
    } catch (error) {
      console.error('Error fetching analytics:', error)
      // Demo data
      const demoTimeline = [
        { date: 'Mon', amount: 2500, count: 12, safe: 11, fraud: 1 },
        { date: 'Tue', amount: 3200, count: 15, safe: 14, fraud: 1 },
        { date: 'Wed', amount: 1800, count: 8, safe: 8, fraud: 0 },
        { date: 'Thu', amount: 4100, count: 18, safe: 17, fraud: 1 },
        { date: 'Fri', amount: 2900, count: 14, safe: 13, fraud: 1 },
        { date: 'Sat', amount: 1500, count: 7, safe: 7, fraud: 0 },
        { date: 'Sun', amount: 1200, count: 5, safe: 5, fraud: 0 }
      ]
      setAnalyticsData(demoTimeline)
      setCategoryData([
        { name: 'Transfer', value: 8500, transactions: 32 },
        { name: 'Purchase', value: 5200, transactions: 28 },
        { name: 'Withdrawal', value: 3800, transactions: 16 },
        { name: 'Bill Pay', value: 2100, transactions: 9 },
        { name: 'Deposit', value: 1600, transactions: 5 }
      ])
    }
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-2xl border border-slate-800">
          <p className="font-bold text-xs uppercase tracking-wider mb-2 text-slate-400">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-4 mt-1">
              <span className="text-xs font-medium" style={{ color: entry.color }}>{entry.name}</span>
              <span className="text-xs font-bold">
                {entry.name.includes('₹') || entry.value > 100
                  ? `₹${entry.value.toLocaleString('en-IN')}`
                  : entry.value}
              </span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header with Time Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Transaction Analytics</h3>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit">
          {['week', 'month', 'year'].map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === range
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                }`}
            >
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Spending Trend Chart */}
      <div className="card-premium">
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Spending Velocity</h4>
          <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full uppercase">Real-time Data</span>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analyticsData}>
              <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
                style={{ fontSize: '11px', fontWeight: 500 }}
                dy={10}
              />
              <YAxis
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
                style={{ fontSize: '11px', fontWeight: 500 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#6366f1"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorAmount)"
                name="Volume"
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transaction Count & Safety */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Transaction Count Chart */}
        <div className="card-premium">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Activity Distribution</h4>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  axisLine={false}
                  tickLine={false}
                  style={{ fontSize: '11px', fontWeight: 500 }}
                  dy={10}
                />
                <YAxis
                  stroke="#94a3b8"
                  axisLine={false}
                  tickLine={false}
                  style={{ fontSize: '11px', fontWeight: 500 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '11px', fontWeight: 600 }} />
                <Bar dataKey="safe" fill="#10b981" name="Verified" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="fraud" fill="#ef4444" name="Flagged" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="card-premium">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Spending Segments</h4>
          <div className="space-y-4">
            {categoryData.map((category, index) => {
              const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-rose-500']
              const maxVal = Math.max(...categoryData.map(c => c.value))
              const percentage = (category.value / maxVal) * 100

              return (
                <div key={index} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${colors[index % colors.length]}`}></div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{category.name}</span>
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                      ₹{category.value.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${colors[index % colors.length]}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[
          { label: 'Total Volume', value: `₹${analyticsData.reduce((sum, d) => sum + (d.amount || 0), 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'Verified', value: analyticsData.reduce((sum, d) => sum + (d.safe || 0), 0), icon: Shield, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Threats Stopped', value: analyticsData.reduce((sum, d) => sum + (d.fraud || 0), 0), icon: AlertTriangle, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-900/20' },
          { label: 'Integrity Rate', value: `${analyticsData.length > 0 ? Math.round((analyticsData.reduce((sum, d) => sum + (d.safe || 0), 0) / analyticsData.reduce((sum, d) => sum + ((d.safe || 0) + (d.fraud || 0)), 0)) * 100) : 0}%`, icon: Activity, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' }
        ].map((stat, i) => (
          <div key={i} className="card-premium flex items-center justify-between group hover:scale-[1.02] transition-transform duration-300">
            <div>
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{stat.value}</h3>
            </div>
            <div className={`p-2.5 rounded-xl ${stat.bg}`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TransactionAnalytics
