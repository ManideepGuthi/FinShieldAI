import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Filter,
  Search,
  Eye,
  ThumbsUp,
  ThumbsDown,
  X,
  Shield,
  Bell,
  Info,
  User,
  Activity,
  ArrowRight
} from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import { useSocket } from '../context/SocketContext'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts'

// Helper function to normalize alert data from both API and demo formats
const normalizeAlert = (alert) => {
  // Handle both _id (MongoDB) and id (demo) formats
  const normalizedId = alert._id || alert.id

  // Handle userId - can be string, ObjectId, or populated object
  let userIdObj = alert.userId
  if (typeof alert.userId === 'string') {
    userIdObj = { _id: alert.userId, name: alert.userId, email: '' }
  } else if (alert.userId && typeof alert.userId === 'object' && alert.userId._id) {
    userIdObj = {
      _id: alert.userId._id?.toString() || alert.userId.id?.toString(),
      name: alert.userId.name || alert.userId.email || 'Unknown',
      email: alert.userId.email || ''
    }
  } else {
    userIdObj = { _id: '', name: 'Unknown', email: '' }
  }

  // Handle transactionId - can be string, ObjectId, or populated object
  let transactionId = alert.transactionId
  if (transactionId && typeof transactionId === 'object' && transactionId._id) {
    transactionId = transactionId._id.toString()
  }

  return {
    ...alert,
    _id: normalizedId?.toString(),
    id: normalizedId?.toString(),
    userId: userIdObj,
    transactionId: transactionId,
    // Handle timestamp - can be createdAt (MongoDB) or timestamp (demo)
    timestamp: alert.timestamp || alert.createdAt || new Date().toISOString(),
    // Ensure all fields have defaults
    type: alert.type || 'info',
    severity: alert.severity || 'low',
    status: alert.status || 'pending',
    message: alert.message || '',
    details: alert.details || ''
  }
}

// Helper to get user ID string from various formats
const getUserIdString = (userId) => {
  if (!userId) return ''
  if (typeof userId === 'string') return userId
  if (typeof userId === 'object') {
    if (userId._id) return userId._id.toString()
    if (userId.id) return userId.id.toString()
    return ''
  }
  return ''
}

const Alerts = () => {
  const { isAnalyst, user } = useAuth()
  const socket = useSocket()
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [userResponse, setUserResponse] = useState(null)

  useEffect(() => {
    fetchAlerts()
  }, [typeFilter])

  useEffect(() => {
    if (socket) {
      socket.on('new-alert', ({ alert }) => {
        setAlerts(prev => [normalizeAlert(alert), ...prev])
      })

      socket.on('alert-updated', (updatedAlert) => {
        setAlerts(prev => prev.map(a => a._id === updatedAlert._id ? normalizeAlert(updatedAlert) : a))
        if (selectedAlert && selectedAlert._id === updatedAlert._id) {
          setSelectedAlert(normalizeAlert(updatedAlert))
        }
      })

      return () => {
        socket.off('new-alert')
        socket.off('alert-updated')
      }
    }
  }, [socket, selectedAlert])

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`/api/alerts?type=${typeFilter}`)
      setAlerts((response.data.alerts || []).map(normalizeAlert))
    } catch (error) {
      console.error('Error fetching alerts:', error)
      // Demo data
      setAlerts([
        {
          id: 'ALT001',
          type: 'fraud',
          severity: 'high',
          message: 'Suspicious transaction of $25,000 detected',
          transactionId: 'TXN006',
          userId: 'USR004',
          status: 'pending',
          timestamp: '2024-01-15T14:30:00Z',
          details: 'Transaction from Nigeria with unknown device'
        },
        {
          id: 'ALT002',
          type: 'warning',
          severity: 'medium',
          message: 'Unusual spending pattern detected',
          transactionId: 'TXN004',
          userId: 'USR003',
          status: 'investigating',
          timestamp: '2024-01-15T12:00:00Z',
          details: 'User made multiple high-value transactions in different locations'
        },
        {
          id: 'ALT003',
          type: 'fraud',
          severity: 'high',
          message: 'Multiple failed login attempts',
          transactionId: null,
          userId: 'USR005',
          status: 'resolved',
          timestamp: '2024-01-15T10:00:00Z',
          details: 'Account temporarily locked due to suspicious activity'
        },
        {
          id: 'ALT004',
          type: 'warning',
          severity: 'low',
          message: 'New device detected for user',
          transactionId: null,
          userId: 'USR001',
          status: 'pending',
          timestamp: '2024-01-14T20:00:00Z',
          details: 'User logged in from a new Android device'
        },
        {
          id: 'ALT005',
          type: 'info',
          severity: 'low',
          message: 'Account settings changed',
          transactionId: null,
          userId: 'USR002',
          status: 'resolved',
          timestamp: '2024-01-14T15:00:00Z',
          details: 'User changed their email address'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (alertId, newStatus, resolution = null) => {
    try {
      const response = await axios.put(`/api/alerts/${alertId}`, {
        status: newStatus,
        resolution: resolution
      })
      const updatedAlert = normalizeAlert(response.data.alert)
      setAlerts(prev => prev.map(a => a._id === alertId ? updatedAlert : a))
      if (selectedAlert && selectedAlert._id === alertId) {
        setSelectedAlert(updatedAlert)
      }
    } catch (error) {
      console.error('Error updating alert:', error)
    }
  }

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200'
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200'
      case 'low': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'fraud': return <XCircle className="w-5 h-5" />
      case 'warning': return <AlertTriangle className="w-5 h-5" />
      case 'info': return <Info className="w-5 h-5" />
      default: return <AlertTriangle className="w-5 h-5" />
    }
  }

  const getTypeColor = (type) => {
    switch (type) {
      case 'fraud': return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900'
      case 'warning': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900'
      case 'info': return 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200'
      case 'investigating': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200'
      case 'resolved': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />
      case 'investigating': return <Activity className="w-4 h-4" />
      case 'resolved': return <CheckCircle className="w-4 h-4" />
      default: return <Clock className="w-4 h-4" />
    }
  }

  const formatDate = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatUserId = (userId) => {
    if (!userId) return '---'
    if (typeof userId === 'string') return userId
    if (typeof userId === 'object') {
      return userId.name || userId.email || userId._id || '---'
    }
    return '---'
  }

  const filteredAlerts = alerts.filter(alert =>
    alert.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
    alert.userId.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    alert.userId.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Fraud Alerts</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Monitor and manage security alerts</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchAlerts}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-100 dark:bg-red-900 rounded-lg">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Fraud Alerts</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {alerts.filter(a => a.type === 'fraud' && a.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Warnings</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {alerts.filter(a => a.type === 'warning' && a.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Investigating</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {alerts.filter(a => a.status === 'investigating').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-100 dark:bg-green-900 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Resolved</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {alerts.filter(a => a.status === 'resolved').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search alerts by message or user..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
            <div className="flex items-center gap-3">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white"
              >
                <option value="all">All Types</option>
                <option value="fraud">Fraud</option>
                <option value="warning">Warning</option>
                <option value="info">Info</option>
              </select>
            </div>
          </div>
        </div>

        {/* Alerts List */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-12 shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-12 shadow-sm border border-gray-200 dark:border-gray-700 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-900 dark:text-white">No alerts found</p>
              <p className="text-gray-500 dark:text-gray-400 mt-1">You're all caught up!</p>
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedAlert(alert)}
              >
                <div className="flex items-start gap-4">
                  {/* Type Icon */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getTypeColor(alert.type)}`}>
                    {getTypeIcon(alert.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${getSeverityColor(alert.severity)} capitalize`}>
                            {alert.severity}
                          </span>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${getStatusColor(alert.status)} capitalize`}>
                            {getStatusIcon(alert.status)}
                            <span className="capitalize">{alert.status}</span>
                          </span>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${alert.type === 'fraud' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : alert.type === 'warning' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'}`}>
                            {alert.type}
                          </span>
                        </div>
                        <p className="font-semibold text-gray-900 dark:text-white text-lg">{alert.message}</p>
                        <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
                          <span className="flex items-center gap-1.5 flex-shrink-0">
                            <User className="w-4 h-4" />
                            <span className="truncate max-w-[150px]">{alert.userId.name}</span>
                          </span>
                          {alert.transactionId && (
                            <span className="flex items-center gap-1.5">
                              <Activity className="w-4 h-4" />
                              {alert.transactionId}
                            </span>
                          )}
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            {formatDate(alert.timestamp)}
                          </span>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedAlert(alert)
                          }}
                          className="p-2.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        {isAnalyst && alert.status === 'pending' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleStatusUpdate(alert.id, 'investigating')
                            }}
                            className="px-3 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          >
                            Investigate
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Alert Detail Modal */}
        {selectedAlert && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Alert Details</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{selectedAlert.id}</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedAlert(null)
                    setUserResponse(null)
                  }}
                  className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                {/* Status Row */}
                <div className="flex items-center gap-2 mb-6 flex-wrap">
                  <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold border ${getSeverityColor(selectedAlert.severity)} capitalize`}>
                    {selectedAlert.severity} severity
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border ${getStatusColor(selectedAlert.status)} capitalize`}>
                    {getStatusIcon(selectedAlert.status)}
                    <span className="capitalize">{selectedAlert.status}</span>
                  </span>
                </div>

                {/* Message */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Message</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{selectedAlert.message}</p>
                </div>

                {/* Details */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Details</p>
                  <p className="text-gray-900 dark:text-white">{selectedAlert.details}</p>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <User className="w-4 h-4" />
                      <span className="text-sm">User</span>
                    </div>
                    <p className="font-semibold text-gray-900 dark:text-white truncate" title={selectedAlert.userId.email}>
                      {selectedAlert.userId.name}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <Activity className="w-4 h-4" />
                      <span className="text-sm">Transaction</span>
                    </div>
                    <p className="font-semibold text-gray-900 dark:text-white">{selectedAlert.transactionId || '---'}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 col-span-2">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">Date & Time</span>
                    </div>
                    <p className="font-semibold text-gray-900 dark:text-white">{formatDate(selectedAlert.timestamp)}</p>
                  </div>
                </div>

                {/* AI Risk Analysis Chart */}
                {selectedAlert.featureRisk && (
                  <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-indigo-500" />
                        AI Risk Factor Breakdown
                    </h3>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                                data={Object.entries(selectedAlert.featureRisk).map(([name, value]) => ({ 
                                    name: name.charAt(0).toUpperCase() + name.slice(1), 
                                    value 
                                }))}
                                layout="vertical"
                                margin={{ left: -20, right: 20 }}
                            >
                                <XAxis type="number" domain={[0, 100]} hide />
                                <YAxis 
                                    dataKey="name" 
                                    type="category" 
                                    width={80} 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 10, fill: '#64748b' }}
                                />
                                <Tooltip 
                                    cursor={{ fill: 'transparent' }}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            return (
                                                <div className="bg-white dark:bg-gray-800 p-2 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm text-xs font-bold">
                                                    {payload[0].value}% Risk Impact
                                                </div>
                                            )
                                        }
                                        return null
                                    }}
                                />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={12}>
                                    {Object.entries(selectedAlert.featureRisk).map((entry, index) => (
                                        <Cell 
                                            key={`cell-${index}`} 
                                            fill={entry[1] > 70 ? '#f43f5e' : entry[1] > 40 ? '#f59e0b' : '#6366f1'} 
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* User Verification Section */}
                {user?.role === 'user' && selectedAlert.userId._id === user._id && !userResponse && selectedAlert.status === 'pending' && (
                  <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                    <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 mb-2">
                      <AlertTriangle className="w-5 h-5" />
                      <span className="font-semibold">Action Required</span>
                    </div>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-4">
                      Was this transaction authorized by you? Your response helps us improve fraud detection and protect your account.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                {isAnalyst && selectedAlert.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        handleStatusUpdate(selectedAlert.id, 'investigating')
                        setSelectedAlert(null)
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      <Activity className="w-4 h-4" />
                      Start Investigation
                    </button>
                    <button
                      onClick={() => {
                        handleStatusUpdate(selectedAlert.id, 'resolved')
                        setSelectedAlert(null)
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Resolve
                    </button>
                  </div>
                )}

                {/* User Verification Actions */}
                {user?.role === 'user' && selectedAlert.userId._id === user._id && !userResponse && selectedAlert.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setUserResponse('confirmed')
                        handleStatusUpdate(selectedAlert._id, 'resolved', {
                          action: 'User confirmed transaction',
                          notes: 'Verified via alerts page by user'
                        })
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                    >
                      <ThumbsUp className="w-4 h-4" />
                      Yes, it was me
                    </button>
                    <button
                      onClick={() => {
                        setUserResponse('fraud')
                        handleStatusUpdate(selectedAlert._id, 'investigating', {
                          action: 'User reported fraud',
                          notes: 'Reported via alerts page by user'
                        })
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                    >
                      <ThumbsDown className="w-4 h-4" />
                      No, report fraud
                    </button>
                  </div>
                )}

                {/* Response Confirmation */}
                {userResponse && (
                  <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                    {userResponse === 'confirmed' ? (
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <div>
                          <p className="font-semibold text-green-700 dark:text-green-300">Thank you!</p>
                          <p className="text-sm text-green-600 dark:text-green-400">Your confirmation helps us improve security.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Shield className="w-5 h-5 text-red-600 dark:text-red-400" />
                        <div>
                          <p className="font-semibold text-red-700 dark:text-red-300">Fraud reported</p>
                          <p className="text-sm text-red-600 dark:text-red-400">We're investigating this transaction.</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default Alerts
