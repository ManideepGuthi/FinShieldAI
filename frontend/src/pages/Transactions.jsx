import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Shield,
  DollarSign,
  MapPin,
  Smartphone,
  User,
  X
} from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const Transactions = () => {
  const { isAnalyst } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedTransaction, setSelectedTransaction] = useState(null)

  useEffect(() => {
    fetchTransactions()
  }, [currentPage, statusFilter])

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`/api/transactions?page=${currentPage}&limit=10&status=${statusFilter}`)
      setTransactions(response.data.transactions)
      setTotalPages(response.data.totalPages)
    } catch (error) {
      console.error('Error fetching transactions:', error)
      // Demo data
      setTransactions([
        { id: 'TXN001', userId: { name: 'Demo User' }, amount: 25000, type: 'transfer', status: 'safe', riskScore: 5, location: 'Mumbai, IN', device: 'iPhone 15', timestamp: '2024-01-15T10:30:00Z', reasons: [] },
        { id: 'TXN002', userId: { name: 'Demo User' }, amount: 150000, type: 'withdrawal', status: 'fraud', riskScore: 92, location: { city: 'Unknown', country: '', ip: '192.168.1.1' }, device: 'Unknown', timestamp: '2024-01-15T09:45:00Z', reasons: ['Unusual amount', 'New location', 'Device mismatch'] },
        { id: 'TXN003', userId: { name: 'Demo User' }, amount: 7500, type: 'purchase', status: 'safe', riskScore: 2, location: 'Delhi, IN', device: 'iPhone 15', timestamp: '2024-01-15T08:15:00Z', reasons: [] },
        { id: 'TXN004', userId: { name: 'Demo User' }, amount: 50000, type: 'transfer', status: 'suspicious', riskScore: 65, location: { city: 'Lagos', country: 'NG', ip: '10.0.0.1' }, device: 'Android', timestamp: '2024-01-15T07:00:00Z', reasons: ['Unusual location'] },
        { id: 'TXN005', userId: { name: 'Demo User' }, amount: 12000, type: 'bill', status: 'safe', riskScore: 8, location: 'Mumbai, IN', device: 'iPhone 15', timestamp: '2024-01-14T22:30:00Z', reasons: [] }
      ])
      setTotalPages(3)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'safe': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200'
      case 'suspicious': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200'
      case 'fraud': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRiskColor = (score) => {
    if (score < 30) return 'bg-green-500'
    if (score < 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getRiskTextColor = (score) => {
    if (score < 30) return 'text-green-600 dark:text-green-400'
    if (score < 60) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-red-600 dark:text-red-400'
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  const formatLocation = (location) => {
    if (!location) return '---'
    if (typeof location === 'string') return location
    if (typeof location === 'object') {
      const { city, country, ip } = location
      const parts = []
      if (city) parts.push(city)
      if (country) parts.push(country)
      return parts.length > 0 ? parts.join(', ') : (ip || '---')
    }
    return '---'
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

  const filteredTransactions = transactions.filter(t =>
    t.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.userId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.userId?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Transactions</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">View and manage all transaction records</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchTransactions}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by transaction ID or user..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
            <div className="flex items-center gap-3">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="safe">Safe</option>
                <option value="suspicious">Suspicious</option>
                <option value="fraud">Fraud</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Safe</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {transactions.filter(t => t.status === 'safe').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Suspicious</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {transactions.filter(t => t.status === 'suspicious').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Fraud</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {transactions.filter(t => t.status === 'fraud').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <DollarSign className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {transactions.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Transaction</th>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Amount</th>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Risk Score</th>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Location</th>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Date & Time</th>
                    {isAnalyst && <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {filteredTransactions.map((transaction, index) => (
                    <tr key={transaction._id || transaction.id || `txn-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${transaction.type === 'transfer' ? 'bg-blue-100 dark:bg-blue-900' : transaction.type === 'withdrawal' ? 'bg-orange-100 dark:bg-orange-900' : 'bg-green-100 dark:bg-green-900'}`}>
                            <DollarSign className={`w-4 h-4 ${transaction.type === 'transfer' ? 'text-blue-600' : transaction.type === 'withdrawal' ? 'text-orange-600' : 'text-green-600'} dark:text-blue-400 dark:text-orange-400 dark:text-green-400`} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{transaction.id}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">{transaction.type}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(transaction.amount)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(transaction.status)}`}>
                          {transaction.status === 'safe' && <Shield className="w-3 h-3 mr-1" />}
                          {transaction.status === 'suspicious' && <AlertTriangle className="w-3 h-3 mr-1" />}
                          {transaction.status === 'fraud' && <AlertTriangle className="w-3 h-3 mr-1" />}
                          <span className="capitalize">{transaction.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${getRiskColor(transaction.riskScore)}`}
                              style={{ width: `${transaction.riskScore}%` }}
                            />
                          </div>
                          <span className={`font-semibold text-sm ${getRiskTextColor(transaction.riskScore)}`}>
                            {transaction.riskScore}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span>{formatLocation(transaction.location)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{formatDate(transaction.timestamp)}</span>
                        </div>
                      </td>
                      {isAnalyst && (
                        <td className="px-6 py-4">
                          <button
                            onClick={() => setSelectedTransaction(transaction)}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                            title="View Details"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-gray-300"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-gray-600 dark:text-gray-300"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Transaction Detail Modal */}
        {selectedTransaction && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Transaction Details</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{selectedTransaction.id}</p>
                </div>
                <button
                  onClick={() => setSelectedTransaction(null)}
                  className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                {/* Status & Risk Section */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Status</p>
                    <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold border ${getStatusColor(selectedTransaction.status)}`}>
                      {selectedTransaction.status === 'safe' && <Shield className="w-4 h-4 mr-2" />}
                      {selectedTransaction.status !== 'safe' && <AlertTriangle className="w-4 h-4 mr-2" />}
                      <span className="capitalize">{selectedTransaction.status}</span>
                    </span>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Risk Score</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-3 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getRiskColor(selectedTransaction.riskScore)}`}
                          style={{ width: `${selectedTransaction.riskScore}%` }}
                        />
                      </div>
                      <span className={`text-xl font-bold ${getRiskTextColor(selectedTransaction.riskScore)}`}>
                        {selectedTransaction.riskScore}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Transaction Info */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <DollarSign className="w-4 h-4" />
                      <span className="text-sm">Amount</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(selectedTransaction.amount)}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <User className="w-4 h-4" />
                      <span className="text-sm">Type</span>
                    </div>
                    <p className="text-xl font-semibold text-gray-900 dark:text-white capitalize">{selectedTransaction.type}</p>
                  </div>
                </div>

                {/* Location & Device */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">Location</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatLocation(selectedTransaction.location)}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                      <Smartphone className="w-4 h-4" />
                      <span className="text-sm">Device</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">{selectedTransaction.device || '---'}</p>
                  </div>
                </div>

                {/* Timestamp */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-6">
                  <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm">Date & Time</span>
                  </div>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatDate(selectedTransaction.timestamp)}</p>
                </div>

                {/* Fraud Indicators */}
                {selectedTransaction.reasons && selectedTransaction.reasons.length > 0 && (
                  <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 text-red-600 dark:text-red-400 mb-3">
                      <AlertTriangle className="w-5 h-5" />
                      <span className="font-semibold">Fraud Indicators</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedTransaction.reasons.map((reason, index) => (
                        <span key={index} className="px-3 py-1.5 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-lg text-sm font-medium">
                          {reason}
                        </span>
                      ))}
                    </div>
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

export default Transactions
