import { useState, useEffect } from 'react'
import axios from 'axios'
import { TrendingUp, IndianRupee, Shield, AlertTriangle, Activity } from 'lucide-react'
import {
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

const EMPTY_TIMELINE = []
const EMPTY_CATEGORIES = []

const formatDateKey = (dateStr) => {
  if (!dateStr) return ''
  if (String(dateStr).length <= 4) return dateStr
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

const TransactionAnalytics = () => {
  const [timeRange, setTimeRange] = useState('week')
  const [analyticsData, setAnalyticsData] = useState(EMPTY_TIMELINE)
  const [categoryData, setCategoryData] = useState(EMPTY_CATEGORIES)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAnalytics() }, [timeRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`/api/analytics/transactions?range=${timeRange}`)
      const timeline = res.data.timeline || []
      const byCategory = res.data.byCategory || []
      setAnalyticsData(timeline)
      setCategoryData(byCategory)
    } catch {
      setAnalyticsData(EMPTY_TIMELINE)
      setCategoryData(EMPTY_CATEGORIES)
    } finally {
      setLoading(false)
    }
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-2xl border border-slate-800">
        <p className="font-bold text-xs uppercase tracking-wider mb-2 text-slate-400">{formatDateKey(label)}</p>
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-4 mt-1">
            <span className="text-xs font-medium" style={{ color: entry.color }}>{entry.name}</span>
            <span className="text-xs font-bold">
              {entry.name === 'Volume' || entry.value > 500
                ? `₹${entry.value.toLocaleString('en-IN')}`
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    )
  }

  const totalSafe = analyticsData.reduce((s, d) => s + (d.safe || 0), 0)
  const totalFraud = analyticsData.reduce((s, d) => s + (d.fraud || 0), 0)
  const totalBoth = totalSafe + totalFraud
  const integrityRate = totalBoth > 0 ? Math.round((totalSafe / totalBoth) * 100) : 100
  const maxCatVal = categoryData.length > 0 ? Math.max(...categoryData.map(c => c.value || 0)) : 1

  return (
    <div className="space-y-6 lg:space-y-8">

      {/* Header */}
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

      {/* Spending Velocity Area Chart */}
      <div className="card-premium">
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Spending Velocity</h4>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${loading
              ? 'text-slate-400 bg-slate-100 dark:bg-slate-800'
              : 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
            }`}>
            {loading ? 'Loading…' : 'Live Data'}
          </span>
        </div>
        <div className="h-[300px] w-full relative">
          {analyticsData.length === 0 && !loading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-[1px] rounded-xl">
              <Activity className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No activity in this period</p>
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analyticsData.length > 0 ? analyticsData : [{date: 'No Data', amount: 0}]} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fontWeight: 500 }}
                tickFormatter={formatDateKey}
                dy={10}
              />
              <YAxis
                stroke="#94a3b8"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fontWeight: 500 }}
                tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`}
                width={52}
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

      {/* Activity Distribution + Spending Segments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">

        <div className="card-premium">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Activity Distribution</h4>
          <div className="h-[250px] w-full relative">
            {analyticsData.length === 0 && !loading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-[1px] rounded-xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">No Data Points</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsData.length > 0 ? analyticsData : []} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fontWeight: 500 }}
                  tickFormatter={formatDateKey}
                  dy={10}
                />
                <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 500 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '11px', fontWeight: 600 }} />
                <Bar dataKey="safe" fill="#10b981" name="Verified" radius={[4, 4, 0, 0]} barSize={18} />
                <Bar dataKey="fraud" fill="#ef4444" name="Flagged" radius={[4, 4, 0, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-premium">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Spending Segments</h4>
          <div className="space-y-4">
            {categoryData.map((category, index) => {
              const COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-rose-500']
              const pct = maxCatVal > 0 ? Math.round(((category.value || 0) / maxCatVal) * 100) : 0
              return (
                <div key={index} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${COLORS[index % COLORS.length]}`} />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {category.name || category._id || 'Other'}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      ₹{(category.value || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${COLORS[index % COLORS.length]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[
          { label: 'Total Volume', value: `₹${analyticsData.reduce((s, d) => s + (d.amount || 0), 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'Verified', value: totalSafe, icon: Shield, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Threats Stopped', value: totalFraud, icon: AlertTriangle, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-900/20' },
          { label: 'Integrity Rate', value: `${integrityRate}%`, icon: Activity, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' }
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
