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
  Cell,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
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
      setAlerts([])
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

  const handleReverse = async (alert) => {
    if (!window.confirm('Are you sure you want to REVERSE this transaction and SUSPEND the user account? This action cannot be undone.')) {
      return
    }

    try {
      const response = await axios.post(`/api/transactions/${alert.transactionId}/reverse`, {
        suspendUser: true
      })
      
      if (response.data.transaction) {
        // Mark alert as resolved after successful reversal
        await handleStatusUpdate(alert._id, 'resolved', {
          action: 'Reversal & Suspension',
          notes: 'Transaction reversed and user account suspended due to confirmed fraud.'
        })
        alert('Transaction reversed and account suspended successfully.')
      }
    } catch (error) {
      console.error('Error reversing transaction:', error)
      alert(error.response?.data?.error || 'Failed to reverse transaction')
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

  const filteredAlerts = alerts.filter(alert => {
    const msg = (alert.message || '').toLowerCase()
    const name = (alert.userId?.name || '').toLowerCase()
    const email = (alert.userId?.email || '').toLowerCase()
    const term = searchTerm.toLowerCase()
    return msg.includes(term) || name.includes(term) || email.includes(term)
  })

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
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div style={{display:'flex',flexDirection:'row',maxWidth:860,width:'100%',maxHeight:'90vh',background:'linear-gradient(145deg,#0f172a,#1a2236)',border:'1px solid rgba(99,102,241,0.22)',borderRadius:24,boxShadow:'0 40px 100px rgba(0,0,0,0.7)',overflow:'hidden',animation:'alertIn 0.35s cubic-bezier(0.34,1.4,0.64,1)'}}>
              <style>{`@keyframes alertIn{from{transform:scale(0.88) translateY(20px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}`}</style>

              {/* LEFT HERO PANEL */}
              <div style={{width:250,flexShrink:0,background:selectedAlert.type==='fraud'?'linear-gradient(160deg,#7f1d1d,#dc2626 60%,#b91c1c)':selectedAlert.type==='warning'?'linear-gradient(160deg,#78350f,#d97706 60%,#b45309)':'linear-gradient(160deg,#1e3a5f,#3b82f6 60%,#2563eb)',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'28px 22px 24px',position:'relative',overflow:'hidden'}}>
                <div style={{position:'absolute',top:-40,right:-40,width:130,height:130,borderRadius:'50%',background:'rgba(255,255,255,0.07)'}}/>
                <div style={{position:'absolute',bottom:-30,left:-30,width:90,height:90,borderRadius:'50%',background:'rgba(255,255,255,0.05)'}}/>
                <div style={{position:'relative'}}>
                  <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:18}}>
                    <Shield size={14} color="rgba(255,255,255,0.75)"/>
                    <span style={{fontSize:10,color:'rgba(255,255,255,0.7)',letterSpacing:2.5,fontWeight:700,textTransform:'uppercase'}}>FinShield AI</span>
                  </div>
                  <h2 style={{margin:'0 0 6px',fontSize:20,fontWeight:800,color:'#fff',lineHeight:1.2}}>Alert<br/>Details</h2>
                  <p style={{margin:0,fontSize:11,color:'rgba(255,255,255,0.55)'}}>{formatDate(selectedAlert.timestamp)}</p>
                </div>
                <div style={{position:'relative',textAlign:'center',padding:'16px 0'}}>
                  <div style={{width:64,height:64,borderRadius:'50%',background:'rgba(255,255,255,0.15)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 12px'}}>
                    {selectedAlert.type==='fraud'?<XCircle size={32} color="#fff"/>:selectedAlert.type==='warning'?<AlertTriangle size={32} color="#fff"/>:<Info size={32} color="#fff"/>}
                  </div>
                  <p style={{margin:'0 0 4px',fontSize:18,fontWeight:800,color:'#fff',textTransform:'capitalize'}}>{selectedAlert.type}</p>
                  <span style={{display:'inline-block',fontSize:11,fontWeight:700,textTransform:'uppercase',background:'rgba(255,255,255,0.18)',color:'#fff',borderRadius:999,padding:'3px 12px',letterSpacing:1}}>{selectedAlert.severity} severity</span>
                </div>
                <div style={{position:'relative'}}>
                  <div style={{background:'rgba(0,0,0,0.2)',borderRadius:10,padding:'10px 14px',marginBottom:8}}>
                    <p style={{margin:'0 0 2px',fontSize:10,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:1}}>Status</p>
                    <div style={{display:'flex',alignItems:'center',gap:6,color:'#fff'}}>{getStatusIcon(selectedAlert.status)}<p style={{margin:0,fontSize:14,fontWeight:700,color:'#fff',textTransform:'capitalize'}}>{selectedAlert.status}</p></div>
                  </div>
                  <div style={{background:'rgba(0,0,0,0.2)',borderRadius:10,padding:'10px 14px'}}>
                    <p style={{margin:'0 0 2px',fontSize:10,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:1}}>User</p>
                    <p style={{margin:0,fontSize:14,fontWeight:700,color:'#fff'}}>{selectedAlert.userId?.name||'—'}</p>
                  </div>
                </div>
              </div>

              {/* RIGHT DETAIL PANEL */}
              <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0}}>
                {/* Top bar */}
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'18px 22px 0'}}>
                  <div>
                    <p style={{margin:0,fontSize:10,color:'#475569',fontWeight:700,letterSpacing:1.5,textTransform:'uppercase'}}>Alert Information</p>
                    <p style={{margin:'2px 0 0',fontSize:11,color:'#64748b',fontFamily:'monospace'}}>{(selectedAlert._id||selectedAlert.id||'').toString().slice(-16)}</p>
                  </div>
                  <button onClick={()=>{setSelectedAlert(null);setUserResponse(null)}}
                    style={{background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'50%',width:34,height:34,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b',transition:'all 0.2s'}}
                    onMouseOver={e=>{e.currentTarget.style.background='rgba(255,255,255,0.12)';e.currentTarget.style.color='#fff'}}
                    onMouseOut={e=>{e.currentTarget.style.background='rgba(255,255,255,0.06)';e.currentTarget.style.color='#64748b'}}
                  ><X size={16}/></button>
                </div>

                {/* Scrollable body */}
                <div style={{flex:1,overflowY:'auto',padding:'14px 22px 0'}}>
                  <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:12,padding:'12px 16px',marginBottom:10}}>
                    <p style={{margin:'0 0 4px',fontSize:10,color:'#64748b',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>Message</p>
                    <p style={{margin:0,fontSize:15,fontWeight:700,color:'#e2e8f0',lineHeight:1.4}}>{selectedAlert.message}</p>
                  </div>
                  <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:12,padding:'12px 16px',marginBottom:10}}>
                    <p style={{margin:'0 0 4px',fontSize:10,color:'#64748b',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>Details</p>
                    <p style={{margin:0,fontSize:13,color:'#94a3b8',lineHeight:1.5}}>{selectedAlert.details||'—'}</p>
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
                    {[{icon:<Activity size={13} color="#818cf8"/>,label:'Transaction ID',value:selectedAlert.transactionId?selectedAlert.transactionId.toString().slice(-12):'---',mono:true},{icon:<Clock size={13} color="#818cf8"/>,label:'Date & Time',value:formatDate(selectedAlert.timestamp)}].map((r,i)=>(
                      <div key={i} style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.06)',borderRadius:10,padding:'10px 14px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>{r.icon}<span style={{fontSize:10,color:'#64748b',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>{r.label}</span></div>
                        <p style={{margin:0,fontSize:12,fontWeight:700,color:'#e2e8f0',fontFamily:r.mono?'monospace':'inherit',wordBreak:'break-all'}}>{r.value}</p>
                      </div>
                    ))}
                  </div>

                  {selectedAlert.featureRisk && (
                    <div style={{background:'rgba(99,102,241,0.07)',border:'1px solid rgba(99,102,241,0.18)',borderRadius:12,padding:'16px 12px',marginBottom:10,position:'relative'}}>
                      <p style={{margin:'0 0 10px',fontSize:11,color:'#818cf8',fontWeight:700,display:'flex',alignItems:'center',gap:6}}><Shield size={13}/> AI Risk Radar Breakdown</p>
                      
                      <div style={{height:220,width:'100%',display:'flex',justifyContent:'center',minWidth:0}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={Object.entries(selectedAlert.featureRisk).map(([name,value])=>({subject:name.charAt(0).toUpperCase()+name.slice(1),A:value,fullMark:100}))}>
                            <PolarGrid stroke="rgba(148,163,184,0.2)" />
                            <PolarAngleAxis dataKey="subject" tick={{fill:'#94a3b8',fontSize:10,fontWeight:600}} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                            <Radar
                              name="Risk Level"
                              dataKey="A"
                              stroke={selectedAlert.severity === 'high' ? '#f43f5e' : '#6366f1'}
                              fill={selectedAlert.severity === 'high' ? '#f43f5e' : '#6366f1'}
                              fillOpacity={0.5}
                            />
                            <Tooltip content={({active,payload})=>active&&payload?.length?<div style={{background:'#0f172a',border:'1px solid rgba(99,102,241,0.3)',borderRadius:8,padding:'6px 12px',fontSize:12,fontWeight:700,color:'#fff',boxShadow:'0 10px 20px rgba(0,0,0,0.4)'}}>{payload[0].payload.subject}: {payload[0].value}% Risk</div>:null}/>
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                      
                      {/* Contextual Insights */}
                      <div style={{marginTop:12,paddingTop:12,borderTop:'1px solid rgba(255,255,255,0.05)',display:'flex',flexDirection:'column',gap:8}}>
                        {Object.entries(selectedAlert.featureRisk || {}).filter(([_,v])=>v > 65).map(([k,v],i)=>(
                           <div key={i} style={{display:'flex',alignItems:'start',gap:8,background:'rgba(244,63,94,0.1)',padding:'8px 10px',borderRadius:8,borderLeft:'3px solid #f43f5e'}}>
                             <AlertTriangle size={14} color="#f43f5e" style={{marginTop:2}}/>
                             <div>
                               <p style={{margin:0,fontSize:11,fontWeight:800,color:'#fca5a5',textTransform:'uppercase'}}>{k} Anomaly</p>
                               <p style={{margin:0,fontSize:11,color:'#94a3b8'}}>Highly suspicious {k} pattern detected ({v}% variation from baseline).</p>
                             </div>
                           </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {user?.role==='user'&&selectedAlert.userId._id===user._id&&!userResponse&&selectedAlert.status==='pending'&&(
                    <div style={{background:'rgba(245,158,11,0.1)',border:'1px solid rgba(245,158,11,0.3)',borderRadius:12,padding:'12px 16px',marginBottom:10}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}><AlertTriangle size={15} color="#f59e0b"/><span style={{fontSize:13,fontWeight:700,color:'#fbbf24'}}>Action Required</span></div>
                      <p style={{margin:0,fontSize:12,color:'#fcd34d',lineHeight:1.5}}>Was this transaction authorized by you? Your response helps us improve fraud detection and protect your account.</p>
                    </div>
                  )}

                  {userResponse&&(
                    <div style={{background:userResponse==='confirmed'?'rgba(16,185,129,0.1)':'rgba(239,68,68,0.1)',border:`1px solid ${userResponse==='confirmed'?'rgba(16,185,129,0.3)':'rgba(239,68,68,0.3)'}`,borderRadius:12,padding:'12px 16px',marginBottom:10}}>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        {userResponse==='confirmed'?<><CheckCircle size={18} color="#34d399"/><div><p style={{margin:0,fontSize:13,fontWeight:700,color:'#34d399'}}>Thank you!</p><p style={{margin:0,fontSize:11,color:'#6ee7b7'}}>Your confirmation helps us improve security.</p></div></>:<><Shield size={18} color="#f87171"/><div><p style={{margin:0,fontSize:13,fontWeight:700,color:'#f87171'}}>Fraud reported</p><p style={{margin:0,fontSize:11,color:'#fca5a5'}}>We're investigating this transaction.</p></div></>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div style={{padding:'12px 22px',borderTop:'1px solid rgba(255,255,255,0.05)',display:'flex',gap:10}}>
                  {isAnalyst&&selectedAlert.status==='pending'&&(<>
                    <button onClick={()=>{handleStatusUpdate(selectedAlert.id,'investigating');setSelectedAlert(null)}}
                      style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(59,130,246,0.35)',background:'rgba(59,130,246,0.1)',color:'#60a5fa',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(59,130,246,0.2)'} onMouseOut={e=>e.currentTarget.style.background='rgba(59,130,246,0.1)'}
                    ><Activity size={15}/> Investigate</button>
                    <button onClick={()=>{handleStatusUpdate(selectedAlert.id,'resolved');setSelectedAlert(null)}}
                      style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(16,185,129,0.35)',background:'rgba(16,185,129,0.1)',color:'#34d399',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(16,185,129,0.2)'} onMouseOut={e=>e.currentTarget.style.background='rgba(16,185,129,0.1)'}
                    ><CheckCircle size={15}/> Resolve</button>
                    {user?.role === 'admin' && selectedAlert.transactionId && selectedAlert.status !== 'resolved' && (
                      <button onClick={() => {handleReverse(selectedAlert); setSelectedAlert(null)}}
                        style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(239,68,68,0.35)',background:'rgba(239,68,68,0.1)',color:'#f87171',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
                        onMouseOver={e=>e.currentTarget.style.background='rgba(239,68,68,0.2)'} onMouseOut={e=>e.currentTarget.style.background='rgba(239,68,68,0.1)'}
                      ><RefreshCw size={15}/> Reverse & Freeze</button>
                    )}
                  </>)}
                  {user?.role==='user'&&selectedAlert.userId._id===user._id&&!userResponse&&selectedAlert.status==='pending'&&(<>
                    <button onClick={()=>{setUserResponse('confirmed');handleStatusUpdate(selectedAlert._id,'dismissed',{action:'User confirmed transaction',notes:'Verified via alerts page by user'})}}
                      style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(16,185,129,0.35)',background:'rgba(16,185,129,0.1)',color:'#34d399',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(16,185,129,0.2)'} onMouseOut={e=>e.currentTarget.style.background='rgba(16,185,129,0.1)'}
                    ><ThumbsUp size={15}/> Yes, it was me</button>
                    <button onClick={()=>{setUserResponse('fraud');handleStatusUpdate(selectedAlert._id,'investigating',{action:'User reported fraud',notes:'Reported via alerts page by user'})}}
                      style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(239,68,68,0.35)',background:'rgba(239,68,68,0.1)',color:'#f87171',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(239,68,68,0.2)'} onMouseOut={e=>e.currentTarget.style.background='rgba(239,68,68,0.1)'}
                    ><ThumbsDown size={15}/> No, report fraud</button>
                  </>)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default Alerts
