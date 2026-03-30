import { useState } from 'react'
import axios from 'axios'
import { X, AlertCircle, CheckCircle, Wallet, CreditCard, Send, Clock } from 'lucide-react'

const DepositModal = ({ onClose, onSuccess }) => {
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [approvalStatus, setApprovalStatus] = useState(null) // 'pending_approval' or 'completed'

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/[^0-9.]/g, '')
    setAmount(value)
    setError('')
  }

  const validateAmount = () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return false
    }

    const depositAmount = parseFloat(amount)
    if (depositAmount < 100) {
      setError('Minimum deposit amount is ₹100')
      return false
    }

    if (depositAmount > 100000) {
      setError('Maximum deposit amount is ₹100,000')
      return false
    }

    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!validateAmount()) {
      return
    }

    setLoading(true)

    try {
      const response = await axios.post('/api/transactions/deposit', {
        amount: parseFloat(amount),
        paymentMethod
      })

      if (response.data.status === 'pending_approval') {
        // AI flagged as suspicious - waiting for admin approval
        setApprovalStatus('pending_approval')
        setSuccess(true)
      } else {
        // Instant approval
        setApprovalStatus('completed')
        setSuccess(true)
        setAmount('')

        // Auto close after 2 seconds
        setTimeout(() => {
          if (typeof onSuccess === 'function') {
            onSuccess(response.data.newBalance)
          }
          onClose()
        }, 2000)
      }
    } catch (err) {
      setLoading(false)
      setError(err.response?.data?.error || 'Failed to process deposit. Please try again.')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all animate-in fade-in duration-300">
      <div className="bg-white dark:bg-gray-900 rounded-[2rem] shadow-2xl max-w-sm w-full overflow-hidden border border-gray-100 dark:border-gray-800">
        
        {/* Header */}
        <div className="relative p-8 pb-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center">
                <Wallet className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Balance</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Top up your wallet</p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="p-2 hover:bg-white/50 dark:hover:bg-gray-800/50 rounded-full transition-colors disabled:opacity-50"
            >
              <X className="w-6 h-6 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-8 pb-8 pt-6">
          {success && approvalStatus === 'pending_approval' ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-6 animate-in zoom-in duration-300">
              <div className="w-20 h-20 bg-amber-50 dark:bg-amber-900/20 rounded-full flex items-center justify-center">
                <Clock className="w-10 h-10 text-amber-500" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Deposit Under Review</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                  ₹{parseFloat(amount).toLocaleString('en-IN')} deposit flagged for verification
                </p>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 rounded-lg mb-4">
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    🔍 Our compliance team is reviewing your deposit based on spending patterns. 
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-2">
                    ⏱️ Expected review time: 24-48 hours. We'll notify you once verified.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          ) : success ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-6 animate-in zoom-in duration-300">
              <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-emerald-500" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Deposit Successful!</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  ₹{parseFloat(amount).toLocaleString('en-IN')} has been added to your wallet
                </p>
              </div>
              <p className="text-xs text-gray-400 italic">Closing in 2 seconds...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Amount Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Deposit Amount
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400 font-semibold text-lg">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={handleAmountChange}
                    placeholder="Enter amount"
                    disabled={loading}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl py-4 pl-8 pr-4 text-right text-2xl font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50 transition-all"
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Min: ₹100 • Max: ₹1,00,000
                </p>
              </div>

              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[500, 1000, 5000, 10000].map((quickAmount) => (
                  <button
                    key={quickAmount}
                    type="button"
                    onClick={() => {
                      setAmount(quickAmount.toString())
                      setError('')
                    }}
                    disabled={loading}
                    className="py-2 px-2 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    ₹{quickAmount.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-3 px-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50 transition-all"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="card">Credit/Debit Card</option>
                  <option value="wallet">Mobile Wallet</option>
                </select>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl border border-red-100 dark:border-red-900/30 animate-in shake duration-300">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              {/* Info Box */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30">
                <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                  🤖 <strong>AI Verification</strong>: Your deposit will be analyzed against your spending patterns. Large or unusual deposits may require admin approval (24-48 hrs).
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !amount}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Add Balance
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default DepositModal
