import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  AlertTriangle,
  RefreshCw,
  Calendar,
  BadgeCheck,
  Users,
  ShieldCheck,
  Clock
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts'
import LoadingSpinner from '../components/LoadingSpinner'



const Analytics = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('week')
  const [analytics, setAnalytics] = useState({
    totalTransactions: 0,
    flaggedTransactions: 0,
    totalAmount: 0,
    avgRiskScore: 0,
    fraudRate: 0,
    detectionRate: 0,
    modelConfidence: 0,
    totalUsers: 0,
    activeUsers: 0,
    pendingKYC: 0,
    alerts: []
  })
  const [trends, setTrends] = useState([])
  const [riskDistribution, setRiskDistribution] = useState([])
  const [transactionTypes, setTransactionTypes] = useState([])
  const [hourlyActivity, setHourlyActivity] = useState([])

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const [summaryRes, trendsRes, riskRes, typesRes, hourlyRes] = await Promise.all([
        axios.get(`/api/analytics/summary?range=${timeRange}`),
        axios.get(`/api/analytics/trends?days=${timeRange === 'month' ? 30 : timeRange === 'week' ? 7 : 1}`),
        axios.get(`/api/analytics/risk-distribution`),
        axios.get(`/api/analytics/transaction-types?days=30`),
        axios.get(`/api/analytics/hourly?days=7`)
      ])

      setAnalytics(summaryRes.data)

      const rawTrends = trendsRes.data.trends || []
      setTrends(rawTrends)
      
      const riskBucketLabels = { 0: 'Very Low (0-20)', 20: 'Low (20-40)', 40: 'Medium (40-60)', 60: 'High (60-80)', 80: 'Critical (80+)' }
      const rawDist = riskRes.data.distribution || []
      const distData = rawDist.map(item => ({
        name: item._id === 'Other' ? 'Other' : (riskBucketLabels[item._id] || `Score ${item._id}`),
        value: item.count,
        color: item._id === 'Other' ? '#6b7280' : item._id >= 80 ? '#ef4444' : item._id >= 40 ? '#f59e0b' : '#22c55e'
      }))
      setRiskDistribution(distData)

      const rawTypes = typesRes.data.types || []
      setTransactionTypes(rawTypes)

      const rawHourly = hourlyRes.data.hourly || []
      setHourlyActivity(rawHourly)

    } catch (error) {
      console.error('Error fetching analytics:', error)
      // Reset to empty arrays if fetch fails
      setTrends([])
      setRiskDistribution([])
      setTransactionTypes([])
      setHourlyActivity([])
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-800 text-white p-3 rounded-lg shadow-lg">
          <p className="font-medium mb-1">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
            <p className="text-gray-600 dark:text-gray-400">Fraud detection insights and trends</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => setTimeRange('day')}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${timeRange === 'day' ? 'bg-primary-600 text-white' : 'text-gray-600 dark:text-gray-400'}`}
              >
                Day
              </button>
              <button
                onClick={() => setTimeRange('week')}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${timeRange === 'week' ? 'bg-primary-600 text-white' : 'text-gray-600 dark:text-gray-400'}`}
              >
                Week
              </button>
              <button
                onClick={() => setTimeRange('month')}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${timeRange === 'month' ? 'bg-primary-600 text-white' : 'text-gray-600 dark:text-gray-400'}`}
              >
                Month
              </button>
            </div>
            <button
              onClick={fetchAnalytics}
              className="btn btn-secondary"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{analytics.totalTransactions.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-primary-600" />
              </div>
            </div>
            {analytics.totalTransactions > 0 && (
              <div className="mt-2 flex items-center text-sm text-success-600">
                <TrendingUp className="w-4 h-4 mr-1" />
                <span>Live Feed Active</span>
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Fraud Detected</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{analytics.flaggedTransactions.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-danger-100 dark:bg-danger-900 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-danger-600" />
              </div>
            </div>
            {analytics.flaggedTransactions > 0 && (
              <div className="mt-2 flex items-center text-sm text-danger-600">
                <TrendingUp className="w-4 h-4 mr-1" />
                <span>Requires Review</span>
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(analytics.totalAmount)}</p>
              </div>
              <div className="w-12 h-12 bg-success-100 dark:bg-success-900 rounded-full flex items-center justify-center">
                <IndianRupee className="w-6 h-6 text-success-600" />
              </div>
            </div>
            {analytics.totalAmount > 0 && (
              <div className="mt-2 flex items-center text-sm text-success-600">
                <TrendingUp className="w-4 h-4 mr-1" />
                <span>Volume Tracked</span>
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Users</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{analytics.totalUsers.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
            {analytics.activeUsers > 0 && (
              <div className="mt-2 flex items-center text-sm text-success-600">
                <ShieldCheck className="w-4 h-4 mr-1" />
                <span>{analytics.activeUsers} Active Accounts</span>
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Detection Accuracy</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{analytics.detectionRate}%</p>
              </div>
              <div className="w-12 h-12 bg-warning-100 dark:bg-warning-900 rounded-full flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-warning-600" />
              </div>
            </div>
            {analytics.pendingKYC > 0 && (
              <div className="mt-2 flex items-center text-sm text-warning-600">
                <Clock className="w-4 h-4 mr-1" />
                <span>{analytics.pendingKYC} KYC Pending</span>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="card flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Fraud Trend */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Fraud vs Safe Transactions
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorSafe" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="_id" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="fraudCount" stroke="#ef4444" fillOpacity={1} fill="url(#colorFraud)" name="Fraud" />
                    <Area type="monotone" dataKey="safeCount" stroke="#22c55e" fillOpacity={1} fill="url(#colorSafe)" name="Safe" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Risk Distribution */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Risk Distribution
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {riskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 mt-4">
                  {riskDistribution.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm text-gray-600 dark:text-gray-400">{item.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Transaction Type Analysis */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Fraud by Transaction Type
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={transactionTypes} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis type="number" stroke="#9CA3AF" />
                    <YAxis dataKey="_id" type="category" stroke="#9CA3AF" width={80} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" fill="#0ea5e9" name="Total Transactions" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="fraudCount" fill="#ef4444" name="Fraud Cases" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Hourly Activity */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Hourly Transaction Activity
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={hourlyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="hour" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} name="Transactions" dot={false} />
                    <Line type="monotone" dataKey="fraudCount" stroke="#ef4444" strokeWidth={2} name="Fraud" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Additional Stats */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Key Performance Indicators
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-3xl font-bold text-primary-600">{analytics.fraudRate}%</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Fraud Rate</p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-3xl font-bold text-success-600">{analytics.avgRiskScore}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Avg Risk Score</p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-3xl font-bold text-warning-600">{analytics.totalTransactions > 0 ? formatCurrency(analytics.totalAmount / analytics.totalTransactions) : formatCurrency(0)}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Avg Transaction</p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-3xl font-bold text-indigo-600">{analytics.modelConfidence}%</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Model Confidence</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}

export default Analytics
