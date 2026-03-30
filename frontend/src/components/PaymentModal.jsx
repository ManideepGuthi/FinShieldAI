import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  X,
  AlertCircle,
  CheckCircle,
  CreditCard,
  ArrowRight,
  Lock,
  ShieldCheck,
  ShoppingBag,
  RefreshCw,
  Wallet,
  Globe,
  Smartphone,
  IndianRupee,
  Info
} from 'lucide-react'
import LoadingSpinner from './LoadingSpinner'
import ReceiptModal from './ReceiptModal'

const PaymentModal = ({ onClose, onSuccess }) => {
  const { user, geoData } = useAuth()
  const [step, setStep] = useState(1) // 1: Details, 2: Confirm, 2.5: PIN, 3: Processing, 4: Success
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('transfer')
  const [merchant, setMerchant] = useState('')
  const [location, setLocation] = useState(`${geoData.city}, ${geoData.country}`)
  const [device, setDevice] = useState(geoData.ip)
  const [accountNumber, setAccountNumber] = useState('')
  const [transactionPin, setTransactionPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [resultTransaction, setResultTransaction] = useState(null)
  
  // Limit tracking
  const [currentLimits, setCurrentLimits] = useState({
    dailyTransferRemaining: 0,
    dailyWithdrawalRemaining: 0,
    monthlyRemaining: 0
  })
  const [recipientInfo, setRecipientInfo] = useState(null)
  const [showReceiptModal, setShowReceiptModal] = useState(false)

  // Fetch account limits on component mount
  useEffect(() => {
    const fetchLimits = async () => {
      try {
        const response = await axios.get('/api/transactions/limits/current')
        
        // Backend returns { limits: { dailyWithdrawal: { remaining }, dailyTransfer: { remaining }, ... } }
        // Transform to frontend format
        const limitsData = response.data.limits || response.data
        
        if (limitsData) {
          setCurrentLimits({
            dailyTransferRemaining: limitsData.dailyTransfer?.remaining || 50000,
            dailyWithdrawalRemaining: limitsData.dailyWithdrawal?.remaining || 10000,
            monthlyRemaining: limitsData.monthly?.remaining || 500000
          })
        }
      } catch (err) {
        console.error('Failed to fetch limits:', err)
        // Fallback to default limits on error
        setCurrentLimits({
          dailyTransferRemaining: 50000,
          dailyWithdrawalRemaining: 10000,
          monthlyRemaining: 500000
        })
      }
    }
    fetchLimits()
  }, [])

  // Validate recipient account on blur
  const handleAccountNumberBlur = async () => {
    if (!accountNumber.trim() || accountNumber.length < 8) {
      setRecipientInfo(null)
      return
    }

    try {
      const response = await axios.get(`/api/transactions/recipient/${accountNumber}`)
      
      // Backend returns { recipient: { ... } }, extract the recipient object
      const recipientData = response.data.recipient || response.data
      
      if (recipientData) {
        setRecipientInfo(recipientData)
        setMerchant(recipientData.name)
        setError('')
      }
    } catch (err) {
      // Gracefully handle errors
      if (err.response?.status === 404) {
        setError('Recipient account not found')
      } else if (err.response?.status === 400) {
        setError('Cannot transfer to your own account')
      } else {
        setError('Unable to verify recipient account')
      }
      setRecipientInfo(null)
    }
  }

  const handleNext = async (e) => {
    e.preventDefault()
    
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }
    if (!merchant.trim()) {
      setError('Please enter a merchant or recipient name')
      return
    }
    if (!accountNumber.trim()) {
      setError('Recipient account number is required')
      return
    }

    // Check if user is restricted from payments
    if (user?.security?.pinLockedUntil && new Date(user.security.pinLockedUntil) > new Date()) {
      setError(`Payments restricted until ${new Date(user.security.pinLockedUntil).toLocaleString()}`)
      return
    }

    // Check account status
    if (user?.status !== 'active') {
      setError(`Account is ${user?.status}. Please complete verification first.`)
      return
    }

    // Check limits
    const txAmount = parseFloat(amount)
    if (currentLimits) {
      if (type === 'withdrawal' && txAmount > currentLimits.dailyWithdrawalRemaining) {
        setError(`Daily withdrawal limit exceeded. Remaining: ₹${currentLimits.dailyWithdrawalRemaining.toLocaleString('en-IN')}`)
        return
      }
      if (type === 'transfer' && txAmount > currentLimits.dailyTransferRemaining) {
        setError(`Daily transfer limit exceeded. Remaining: ₹${currentLimits.dailyTransferRemaining.toLocaleString('en-IN')}`)
        return
      }
    }

    // Validate recipient
    if (!recipientInfo && type === 'transfer') {
      setError('Please verify the recipient account first')
      return
    }

    setError('')
    setStep(2)
  }

  const handleBack = () => {
    setStep(1)
  }

  const handleConfirm = () => {
    // If user hasn't set a PIN, we should ideally prompt them or show error
    if (!user?.pinSet) {
      setError('Transaction PIN not set. Please set it in your profile first.')
      return
    }
    setStep(2.5)
  }

  const handleSubmit = async () => {
    if (transactionPin.length !== 4) {
      setError('Please enter your 4-digit PIN')
      return
    }

    setLoading(true)
    setError('')
    setStep(4)

    try {
      const response = await axios.post('/api/transactions', {
        amount: parseFloat(amount),
        type,
        merchant,
        recipientName: merchant,
        recipientAccount: accountNumber,
        recipientUserId: recipientInfo?.userId,
        transactionPin,
        location: `${geoData.city}${geoData.coords ? ` (${geoData.coords.lat.toFixed(2)}, ${geoData.coords.lon.toFixed(2)})` : ''}`,
        device: geoData.ip
      })

      const transaction = response.data.transaction
      setResultTransaction(transaction)

      // Mark transaction as complete and show success
      await markTransactionComplete(transaction)
    } catch (err) {
      setStep(2)
      const errorMsg = err.response?.data?.error || 'Failed to process payment'
      
      // Handle rich error details
      if (err.response?.data?.pinLocked) {
        setError(`Account locked. Remaining: ${err.response.data.remaining}`)
      } else if (err.response?.data?.limitExceeded) {
        setError(`Limit exceeded. Remaining: ₹${err.response.data.remaining}`)
      } else {
        setError(errorMsg)
      }
      setLoading(false)
    }
  }

  const markTransactionComplete = async (transaction) => {
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000))
    setStep(4)
    setSuccess(true)
    
    // Redirect after 2.5 seconds
    setTimeout(() => {
      if (typeof onSuccess === 'function') {
        onSuccess()
      }
    }, 2500)
  }

  const getStepIcon = (t) => {
    switch (t) {
      case 'transfer': return <RefreshCw className="w-5 h-5 text-blue-500" />
      case 'purchase': return <ShoppingBag className="w-5 h-5 text-purple-500" />
      case 'withdrawal': return <ArrowRight className="w-5 h-5 text-orange-500" />
      case 'deposit': return <Wallet className="w-5 h-5 text-emerald-500" />
      default: return <CreditCard className="w-5 h-5 text-gray-500" />
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all animate-in fade-in duration-300">
      <div className="bg-white dark:bg-gray-900 rounded-[2rem] shadow-2xl max-w-lg w-full overflow-hidden border border-gray-100 dark:border-gray-800">

        {/* Header */}
        <div className="relative p-8 pb-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {step === 4 && success ? 'Payment Successful' : step === 3 ? 'Processing...' : step === 2.5 ? 'Enter PIN' : 'Make Payment'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {step === 1 ? 'Enter payment details' : step === 2 ? 'Review and confirm' : step === 2.5 ? 'Verify your transaction' : 'Securing your transaction...'}
              </p>
            </div>
            {!loading && (
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-400" />
              </button>
            )}
          </div>

          {/* Progress Indicator */}
          <div className="flex gap-2 mt-6">
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 1 ? 'bg-primary-500' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 2 ? 'bg-primary-500' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 3 ? 'bg-primary-500' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= 4 ? 'bg-primary-500' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
          </div>
        </div>

        {/* Body */}
        <div className="px-8 pb-8 pt-2">
          {step === 4 ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-6">
              {success ? (
                <div className="animate-in zoom-in duration-500 flex flex-col items-center">
                  <div className="w-24 h-24 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle className="w-12 h-12 text-green-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">₹{parseFloat(amount).toLocaleString('en-IN')}</h3>
                  <p className="text-gray-500">Sent to {merchant}</p>

                  <div className="mt-8 grid grid-cols-2 gap-4 w-full max-w-sm">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-wider">Status</p>
                      <p className="text-sm font-semibold text-green-600 capitalize">{resultTransaction?.paymentStatus || 'completed'}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-wider">Risk Score</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{resultTransaction?.riskScore || 0}%</p>
                    </div>
                  </div>

                  {/* Receipt Button */}
                  <button
                    onClick={() => setShowReceiptModal(true)}
                    className="mt-6 px-6 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                  >
                    📋 View Receipt
                  </button>

                  <p className="mt-8 text-xs text-gray-400 italic">Redirecting to dashboard...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-6">
                  <div className="relative">
                    <div className="w-20 h-20 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin"></div>
                    <ShieldCheck className="w-8 h-8 text-primary-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-medium text-gray-900 dark:text-white">Shield AI Analyzing</p>
                    <p className="text-sm text-gray-500">Verifying transaction security patterns...</p>
                  </div>
                </div>
              )}
            </div>
          ) : step === 3 ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-6">
              <div className="flex flex-col items-center space-y-6">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin"></div>
                  <ShieldCheck className="w-8 h-8 text-primary-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <div className="text-center">
                  <p className="text-lg font-medium text-gray-900 dark:text-white">Processing Payment</p>
                  <p className="text-sm text-gray-500">Please wait while we secure your transaction...</p>
                </div>
              </div>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleNext} className="space-y-6">
              {/* Card Preview */}
              <div className="relative h-44 w-full bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 rounded-2xl p-6 text-white shadow-xl mb-8 overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-400/20 rounded-full -ml-16 -mb-16 blur-2xl"></div>

                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-md">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <span className="font-bold tracking-tight">FinShield AI Card</span>
                    </div>
                    <div className="flex -space-x-3">
                      <div className="w-10 h-10 rounded-full bg-red-400/80 backdrop-blur-sm"></div>
                      <div className="w-10 h-10 rounded-full bg-yellow-400/60 backdrop-blur-sm"></div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase font-bold opacity-60 mb-2 tracking-[0.2em]">Transaction Preview</p>
                    <div className="flex items-end justify-between">
                      <h4 className="text-2xl font-bold tracking-wider">₹{amount ? parseFloat(amount).toLocaleString('en-IN') : '0.00'}</h4>
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-bold opacity-60 mb-1">Merchant</p>
                        <p className="text-sm font-semibold truncate max-w-[150px]">{merchant || '---'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl border border-red-100 dark:border-red-900/30">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-1">
                  <label className="block text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-2 tracking-wider">Amount (₹)</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full pl-9 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white font-medium"
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>
                <div className="col-span-1">
                  <label className="block text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-2 tracking-wider">Category</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2">
                      {getStepIcon(type)}
                    </div>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white font-medium appearance-none"
                    >
                      <option value="transfer">Transfer</option>
                      <option value="purchase">Purchase</option>
                      <option value="withdrawal">Withdrawal</option>
                      <option value="bill">Bill Pay</option>
                      <option value="deposit">Deposit</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-2 tracking-wider">Merchant / Recipient</label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full pl-9 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white font-medium"
                    placeholder="e.g. Amazon, John Doe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-2 tracking-wider">Account Number (Required)</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    onBlur={handleAccountNumberBlur}
                    className="w-full pl-9 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white font-medium"
                    placeholder="e.g. 1234567890"
                    required
                  />
                </div>
                {recipientInfo && (
                  <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/50 rounded-lg text-sm text-green-700 dark:text-green-400">
                    ✓ Recipient verified: {recipientInfo.name}
                  </div>
                )}
              </div>

              {/* Limits Display */}
              {currentLimits.dailyTransferRemaining > 0 || currentLimits.dailyWithdrawalRemaining > 0 ? (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-900/50">
                  <div className="flex items-start gap-3 mb-3">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-1 flex-shrink-0" />
                    <div className="text-sm text-blue-700 dark:text-blue-400">
                      <p className="font-semibold mb-2">Daily Limits</p>
                      <div className="space-y-1 text-xs">
                        <p>Transfer: ₹{currentLimits.dailyTransferRemaining?.toLocaleString('en-IN') || '0'} remaining</p>
                        <p>Withdrawal: ₹{currentLimits.dailyWithdrawalRemaining?.toLocaleString('en-IN') || '0'} remaining</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-all font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-3 py-4 bg-primary-600 text-white rounded-2xl font-bold hover:bg-primary-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary-500/20 active:scale-95"
                >
                  Confirm Details
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </form>
          ) : step === 2 ? (
            <div className="space-y-6">
              <div className="p-6 bg-primary-50 dark:bg-primary-900/10 rounded-2xl border border-primary-100 dark:border-primary-800/50">
                <div className="flex items-start justify-between mb-8">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-primary-600 dark:text-primary-400 tracking-widest mb-1">Confirm Transaction</p>
                    <h3 className="text-3xl font-black text-gray-900 dark:text-white">₹{parseFloat(amount).toLocaleString('en-IN')}</h3>
                  </div>
                  <div className="p-3 bg-primary-600 rounded-xl">
                    {getStepIcon(type)}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm py-2 border-b border-primary-100/50 dark:border-primary-800/30">
                    <div className="flex items-center gap-2 text-gray-500">
                      <ShoppingBag className="w-4 h-4" />
                      <span>Merchant</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white">{merchant}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2 border-b border-primary-100/50 dark:border-primary-800/30">
                    <div className="flex items-center gap-2 text-gray-500">
                      <Globe className="w-4 h-4" />
                      <span>Location</span>
                    </div>
                    <span className="font-medium text-gray-600 dark:text-gray-300">{geoData.city}, {geoData.country}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2">
                    <div className="flex items-center gap-2 text-gray-500">
                      <Smartphone className="w-4 h-4" />
                      <span>Device IP</span>
                    </div>
                    <span className="font-medium text-gray-600 dark:text-gray-300">{geoData.ip}</span>
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl border border-red-100 dark:border-red-900/30 animate-in slide-in-from-top-1">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-100 dark:border-amber-800/30">
                <Lock className="w-5 h-5 text-amber-500" />
                <p className="text-xs text-amber-700 dark:text-amber-400 leading-tight">
                  This transaction is secured by end-to-end encryption and real-time AI fraud monitoring.
                </p>
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  onClick={handleBack}
                  disabled={loading}
                  className="flex-1 py-4 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-100 dark:hover:bg-gray-700 transition-all disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={loading}
                  className="flex-3 py-4 bg-primary-600 text-white rounded-2xl font-bold hover:bg-primary-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary-500/20 active:scale-95 disabled:opacity-50"
                >
                  <ShieldCheck className="w-5 h-5" />
                  Continue to PIN
                </button>
              </div>
            </div>
          ) : step === 2.5 ? (
            <div className="space-y-8 py-4 px-2 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary-50 dark:bg-primary-900/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Authorized PIN Required</h3>
                <p className="text-sm text-gray-500 mt-1">Enter your 4-digit security PIN to authorize ₹{parseFloat(amount).toLocaleString('en-IN')}</p>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl border border-red-100 dark:border-red-900/30 animate-in shake duration-300">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              <div className="max-w-xs mx-auto">
                <input
                  type="password"
                  maxLength={4}
                  autoFocus
                  value={transactionPin}
                  onChange={(e) => setTransactionPin(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-2xl py-5 text-center text-4xl font-mono tracking-[1em] focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white shadow-inner"
                  placeholder="••••"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 py-4 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-100"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={transactionPin.length !== 4 || loading}
                  className="flex-2 py-4 bg-primary-600 text-white rounded-2xl font-bold hover:bg-primary-700 shadow-lg shadow-primary-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  Authorize Payment
                  <ShieldCheck className="w-5 h-5" />
                </button>
              </div>

              <p className="text-center text-[10px] text-gray-400 uppercase font-black tracking-widest">
                Secure Authorization Protocol v2.1
              </p>
            </div>
          ) : null}
        </div>

        {/* Receipt Modal Overlay */}
        {showReceiptModal && resultTransaction && (
          <ReceiptModal
            transaction={resultTransaction}
            recipient={recipientInfo}
            onClose={() => setShowReceiptModal(false)}
            onEmail={() => axios.post(`/api/transactions/${resultTransaction.id}/receipt/send`)}
          />
        )}
      </div>
    </div>
  )
}

export default PaymentModal

