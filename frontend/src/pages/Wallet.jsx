import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { CreditCard, TrendingUp, TrendingDown, Send, Plus, Eye, EyeOff } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import DepositModal from '../components/DepositModal'
import PaymentModal from '../components/PaymentModal'
import TransactionAnalytics from '../components/TransactionAnalytics'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const Wallet = () => {
  const [balance, setBalance] = useState(0)
  const [showBalance, setShowBalance] = useState(true)
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [cardStats, setCardStats] = useState({
    income: 0,
    expense: 0,
    transfers: 0,
    savings: 0
  })
  const [recentTransactions, setRecentTransactions] = useState([])
  const [cardDetails, setCardDetails] = useState({
    expiryDate: '••/••',
    accountNumber: '•••• •••• •••• ••••',
    cvv: '•••'
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWalletData()
  }, [])

  const fetchWalletData = async () => {
    try {
      const [balanceRes, statsRes, transRes, bankRes] = await Promise.all([
        axios.get('/api/auth/balance'),
        axios.get('/api/analytics/wallet/stats'),
        axios.get('/api/transactions?limit=10'),
        axios.get('/api/auth/bank-details')
      ])
      setBalance(balanceRes.data.balance || 0)
      setCardStats(statsRes.data || { income: 0, expense: 0, transfers: 0, savings: 0 })
      setRecentTransactions(transRes.data.transactions || [])
      
      if (bankRes.data.bankDetails) {
        setCardDetails({
          expiryDate: bankRes.data.bankDetails.expiryDate || '12/35',
          accountNumber: bankRes.data.bankDetails.accountNumber || '•••• •••• •••• ••••',
          cvv: '•••'
        })
      }
    } catch (error) {
      console.error('Error fetching wallet data:', error)
      // Don't use demo data - show empty state instead
      setBalance(0)
      setCardStats({
        income: 0,
        expense: 0,
        transfers: 0,
        savings: 0
      })
      setRecentTransactions([])
    } finally {
      setLoading(false)
    }
  }

  const handleDepositSuccess = (newBalance) => {
    setBalance(newBalance)
    fetchWalletData() // Refresh all data
  }

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'income':
      case 'deposit':
        return '📥'
      case 'expense':
      case 'purchase':
        return '📤'
      case 'transfer':
        return '🔄'
      case 'withdrawal':
        return '💸'
      default:
        return '💳'
    }
  }

  const getTransactionColor = (type) => {
    switch (type) {
      case 'income':
      case 'deposit':
        return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20'
      case 'expense':
      case 'purchase':
        return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20'
      case 'transfer':
      case 'withdrawal':
        return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
      default:
        return 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20'
    }
  }
  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Wallet</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your balance and transactions</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setShowPaymentModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Send className="w-4 h-4" />
              Send Money
            </button>
            <button 
              onClick={() => setShowDepositModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Money
            </button>
          </div>
        </div>

        {/* Main Balance Card */}
        <div className="card bg-gradient-to-br from-primary-600 to-primary-800 dark:from-primary-800 dark:to-primary-900 text-white">
          <div className="flex items-start justify-between mb-12">
            <div>
              <p className="text-primary-100 text-sm mb-2">Total Balance</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-5xl font-bold">
                  {showBalance ? `₹${balance.toLocaleString('en-IN')}` : '••••••'}
                </h2>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  {showBalance ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-primary-100 text-xs mt-2">Available for spending</p>
            </div>
            <div className="text-right">
              <div className="inline-block p-4 bg-white/20 rounded-lg">
                <CreditCard className="w-8 h-8" />
              </div>
              <p className="text-primary-100 text-xs mt-2">Primary Account</p>
            </div>
          </div>

          {/* Card Footer */}
          <div className="flex items-center justify-between pt-6 border-t border-white/20">
            <div>
              <p className="text-primary-100 text-xs mb-1">Card Number</p>
              <p className="text-lg font-semibold">
                {cardDetails.accountNumber ? 
                  `•••• •••• •••• ${cardDetails.accountNumber.slice(-4)}` : 
                  '•••• •••• •••• ••••'}
              </p>
            </div>
            <div>
              <p className="text-primary-100 text-xs mb-1">Valid Thru</p>
              <p className="text-lg font-semibold">{cardDetails.expiryDate}</p>
            </div>
            <div className="text-right">
              <p className="text-primary-100 text-xs mb-1">CVV</p>
              <p className="text-lg font-semibold">•••</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Income</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ₹{cardStats.income.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3 bg-green-200 dark:bg-green-800 rounded-full">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Expenses</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                  ₹{cardStats.expense.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3 bg-red-200 dark:bg-red-800 rounded-full">
                <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Transfers</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  ₹{cardStats.transfers.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3 bg-blue-200 dark:bg-blue-800 rounded-full">
                <Send className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-900/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Savings</p>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  ₹{cardStats.savings.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-3 bg-purple-200 dark:bg-purple-800 rounded-full">
                <CreditCard className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Transactions</h3>
          {recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <CreditCard className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600 dark:text-gray-400 font-medium">No transactions yet</p>
              <p className="text-gray-500 dark:text-gray-500 text-sm mt-1">Your transactions will appear here</p>
              <button 
                onClick={() => setShowDepositModal(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
              >
                Add Balance to Get Started
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTransactions.map((transaction) => (
                <div
                  key={transaction._id || transaction.id}
                  className={`flex items-center justify-between p-4 rounded-lg ${getTransactionColor(transaction.type)}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getTransactionIcon(transaction.type)}</span>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {transaction.description || transaction.merchant?.name || transaction.type || 'Transaction'}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {transaction.date
                          ? transaction.date
                          : new Date(transaction.timestamp || transaction.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <p className={`text-lg font-bold ${transaction.type === 'income' || transaction.type === 'deposit' ? 'text-green-600 dark:text-green-400' :
                    transaction.type === 'expense' || transaction.type === 'purchase' || transaction.type === 'bill' ? 'text-red-600 dark:text-red-400' :
                      'text-blue-600 dark:text-blue-400'
                    }`}>
                    {transaction.type === 'income' || transaction.type === 'deposit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transaction Analytics */}
        <div className="mt-8">
          <TransactionAnalytics />
        </div>

        {/* Deposit Modal */}
        {showDepositModal && (
          <DepositModal
            onClose={() => setShowDepositModal(false)}
            onSuccess={handleDepositSuccess}
          />
        )}

        {/* Payment Modal */}
        {showPaymentModal && (
          <PaymentModal
            onClose={() => setShowPaymentModal(false)}
            onSuccess={() => {
              setShowPaymentModal(false)
              fetchWalletData()
            }}
          />
        )}
      </div>
    </Layout>
  )
}

export default Wallet
