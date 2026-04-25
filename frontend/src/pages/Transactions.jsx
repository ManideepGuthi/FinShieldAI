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
  X,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react'
import ReceiptModal from '../components/ReceiptModal'
import LoadingSpinner from '../components/LoadingSpinner'

const Transactions = () => {
  const { isAnalyst, user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedTransaction, setSelectedTransaction] = useState(null)
  const [activeTab, setActiveTab] = useState('all') // 'all', 'credits', 'debits'

  useEffect(() => {
    fetchTransactions()
  }, [currentPage, statusFilter])

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`/api/transactions?page=${currentPage}&limit=10&status=${statusFilter}`)
      setTransactions(response.data.transactions || [])
      setTotalPages(response.data.totalPages || 1)
    } catch (error) {
      console.error('Error fetching transactions:', error)
      setTransactions([])
      setTotalPages(1)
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
    return 'debit';
  }

  const baseFiltered = transactions.filter(t =>
    t.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.userId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.userId?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )
  
  const filteredTransactions = baseFiltered.filter(t => {
    if (activeTab === 'all') return true;
    const dir = getTransactionDirection(t);
    if (activeTab === 'credits' && dir === 'credit') return true;
    if (activeTab === 'debits' && dir === 'debit') return true;
    return false;
  })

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

        {/* Detail Tabs */}
        <div className="flex bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-1 mb-4 overflow-x-auto">
          {['all', 'credits', 'debits'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-4 py-3 text-sm font-bold uppercase tracking-widest rounded-lg whitespace-nowrap transition-all ${
                activeTab === tab
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All Transactions' : tab === 'credits' ? 'Credits (In)' : 'Debits (Out)'}
            </button>
          ))}
        </div>

        {/* Transactions Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-6">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                <Clock className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">No Transactions Found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                {activeTab === 'credits'
                  ? 'You have not received any money yet.'
                  : activeTab === 'debits'
                  ? 'You have not sent any money yet.'
                  : 'Your transaction history will appear here once you start making transactions.'}
              </p>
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
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {filteredTransactions.map((transaction, index) => {
                    const dir = getTransactionDirection(transaction)
                    return (
                    <tr key={transaction._id || transaction.id || `txn-${index}`} className="hover:bg-blue-50/30 dark:hover:bg-gray-700/50 transition-colors cursor-pointer">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${dir === 'credit' ? 'bg-green-100 dark:bg-green-900/40' : 'bg-red-100 dark:bg-red-900/40'}`}>
                            {dir === 'credit'
                              ? <ArrowDownLeft className="w-4 h-4 text-green-600 dark:text-green-400" />
                              : <ArrowUpRight className="w-4 h-4 text-red-500 dark:text-red-400" />
                            }
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white text-sm">{(transaction._id || transaction.id || '').toString().slice(-8).toUpperCase()}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                              {transaction.type}
                              {transaction.type === 'transfer' && dir === 'credit' && transaction.userId?.name ? ` from ${transaction.userId.name}` : ''}
                              {transaction.type === 'transfer' && dir === 'debit' && transaction.recipientUserId?.name ? ` to ${transaction.recipientUserId.name}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className={`font-bold text-base ${dir === 'credit' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                          {dir === 'credit' ? '+' : '-'} {formatCurrency(transaction.amount)}
                        </p>
                        <p className={`text-xs font-medium mt-0.5 ${dir === 'credit' ? 'text-green-500' : 'text-red-400'}`}>
                          {dir === 'credit' ? 'Money In' : 'Money Out'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(transaction.status)}`}>
                          {transaction.status === 'safe' && <Shield className="w-3 h-3 mr-1" />}
                          {(transaction.status === 'suspicious' || transaction.status === 'fraud') && <AlertTriangle className="w-3 h-3 mr-1" />}
                          <span className="capitalize">{transaction.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${getRiskColor(transaction.riskScore)}`} style={{ width: `${transaction.riskScore}%` }} />
                          </div>
                          <span className={`font-semibold text-sm ${getRiskTextColor(transaction.riskScore)}`}>{transaction.riskScore}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                          <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm">{formatLocation(transaction.location)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                          <Clock className="w-4 h-4 flex-shrink-0" />
                          <span className="text-sm">{formatDate(transaction.timestamp || transaction.createdAt)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => setSelectedTransaction(transaction)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors text-sm font-medium"
                          title="View Receipt"
                        >
                          <Eye className="w-4 h-4" />
                          Receipt
                        </button>
                      </td>
                    </tr>
                  )})}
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

        {/* Receipt Modal */}
        {selectedTransaction && (
          <ReceiptModal 
            transaction={selectedTransaction} 
            onClose={() => setSelectedTransaction(null)} 
          />
        )}
      </div>
    </Layout>
  )
}

export default Transactions
