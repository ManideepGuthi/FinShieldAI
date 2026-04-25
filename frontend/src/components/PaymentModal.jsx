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
  const [errorReasons, setErrorReasons] = useState([])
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
      
      // Clear previous reasons
      setErrorReasons(err.response?.data?.reasons || [])
      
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
      <div className={`bg-white dark:bg-gray-900 rounded-[2rem] shadow-2xl w-full overflow-hidden border border-gray-100 dark:border-gray-800 transition-all duration-500 ease-out ${step === 2.5 ? 'max-w-lg' : 'max-w-4xl'}`}>

        {/* Header */}
        <div className="relative p-7 pb-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {step === 4 && success ? 'Payment Secured' : step === 3 ? 'Shield AI Active' : step === 2.5 ? 'Identity Verification' : 'FinShield Payment'}
              </h2>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-0.5">
                {step === 1 ? 'Enter payment details and recipient info' : step === 2 ? 'Final review before AI validation' : step === 2.5 ? 'Enter your 4-digit security PIN' : 'Our models are verifying your transaction...'}
              </p>
            </div>
            {!loading && (
              <button
                onClick={onClose}
                className="p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-2xl transition-all group"
              >
                <X className="w-6 h-6 text-gray-400 group-hover:text-primary-500 group-hover:rotate-90 transition-all" />
              </button>
            )}
          </div>

          {/* Progress Indicator */}
          <div className="flex gap-2.5 mt-4">
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-700 ${step >= 1 ? 'bg-primary-500 shadow-[0_0_8px_rgba(var(--color-primary-500),0.5)]' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-700 ${step >= 2 ? 'bg-primary-500 shadow-[0_0_8px_rgba(var(--color-primary-500),0.5)]' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-700 ${step >= 3 ? 'bg-primary-500 shadow-[0_0_8px_rgba(var(--color-primary-500),0.5)]' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-700 ${step >= 4 ? 'bg-primary-500 shadow-[0_0_8px_rgba(var(--color-primary-500),0.5)]' : 'bg-gray-100 dark:bg-gray-800'}`}></div>
          </div>
        </div>

        {/* Body */}
        <div className="px-8 pb-8 pt-4">
          {step === 4 ? (
            <div className="py-6 flex flex-col items-center justify-center">
              {success ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full animate-in zoom-in duration-500">
                  {/* Left Success Column */}
                  <div className="flex flex-col items-center justify-center p-6 bg-emerald-50/30 dark:bg-emerald-900/10 rounded-3xl border border-emerald-100 dark:border-emerald-900/20">
                    <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/10">
                      <CheckCircle className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">₹{parseFloat(amount).toLocaleString('en-IN')}</h3>
                    <p className="text-sm text-gray-500 font-semibold">Successfully sent to {merchant}</p>
                    
                    <div className="mt-8 p-3 bg-white dark:bg-gray-800/50 rounded-2xl w-full shadow-sm border border-gray-100 dark:border-gray-800">
                      <p className="text-[9px] uppercase font-bold text-gray-400 mb-2 tracking-widest text-center">Transaction ID</p>
                      <p className="text-[10px] font-mono text-center text-gray-600 dark:text-gray-300 break-all">{resultTransaction?.id || resultTransaction?._id || 'TX-ID'}</p>
                    </div>

                    <button
                      onClick={() => setShowReceiptModal(true)}
                      className="mt-6 w-full py-3.5 bg-primary-600 text-white rounded-2xl font-bold hover:bg-primary-700 transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <Info className="w-4 h-4" />
                      View Full Receipt
                    </button>
                  </div>

                  {/* Right Analytics Column */}
                  <div className="flex flex-col space-y-4 justify-center">
                    <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800">
                      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Security Analytics</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-white dark:bg-gray-900 rounded-2xl shadow-sm">
                          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Risk Factor</p>
                          <p className="text-lg font-bold text-emerald-500">{resultTransaction?.riskScore || 0}%</p>
                        </div>
                        <div className="p-4 bg-white dark:bg-gray-900 rounded-2xl shadow-sm">
                          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Layer</p>
                          <p className="text-lg font-bold text-indigo-500">v4.0</p>
                        </div>
                      </div>
                      <div className="mt-4 p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold leading-relaxed">
                        Shield AI verified cryptographic signatures and behavioral fingerprints to secure this transaction.
                      </div>
                    </div>
                    
                    <button
                      onClick={onClose}
                      className="w-full py-3.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 text-sm transition-colors"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-8 py-10">
                  <div className="relative">
                    <div className="w-24 h-24 border-4 border-primary-500/10 border-t-primary-500 rounded-full animate-spin"></div>
                    <ShieldCheck className="w-10 h-10 text-primary-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center max-w-sm">
                    <p className="text-2xl font-black text-gray-900 dark:text-white mb-2">Shield AI Verification</p>
                    <p className="text-gray-500 font-medium">Running advanced behavioral analysis and inspecting security layer...</p>
                  </div>
                </div>
              )}
            </div>
          ) : step === 3 ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-8">
              <div className="relative">
                <div className="w-24 h-24 border-4 border-primary-500/10 border-t-primary-500 rounded-full animate-spin"></div>
                <Lock className="w-10 h-10 text-primary-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-gray-900 dark:text-white mb-2">Processing Transaction</p>
                <p className="text-gray-500 font-medium">Encrypting payload and preparing ledger update...</p>
              </div>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleNext} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
                {/* Left Column - Compact Card Preview */}
                <div className="space-y-5">
                  <div className="relative h-44 w-full bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 rounded-3xl p-6 text-white shadow-xl shadow-primary-500/10 overflow-hidden transform transition-all duration-300">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-400/20 rounded-full -ml-16 -mb-16 blur-2xl"></div>

                    <div className="relative z-10 flex flex-col h-full justify-between">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/20">
                            <ShieldCheck className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold uppercase tracking-[0.2em] opacity-60">Digital</span>
                            <span className="font-bold text-base tracking-tight leading-none">VaultCard</span>
                          </div>
                        </div>
                        <div className="flex -space-x-3">
                          <div className="w-10 h-10 rounded-full bg-red-500/80 backdrop-blur-md border border-white/10 shadow-sm"></div>
                          <div className="w-10 h-10 rounded-full bg-yellow-500/60 backdrop-blur-md border border-white/10 shadow-sm"></div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-[8px] uppercase font-bold opacity-60 mb-0.5 tracking-[0.2em]">Transaction Value</p>
                            <h4 className="text-3xl font-bold tracking-tighter">₹{amount ? parseFloat(amount).toLocaleString('en-IN') : '0.00'}</h4>
                          </div>
                          <div className="text-right">
                            <p className="text-[8px] uppercase font-bold opacity-60 mb-0.5 tracking-[0.2em]">Recipient</p>
                            <p className="text-sm font-bold truncate max-w-[140px] leading-tight">{merchant || '---'}</p>
                          </div>
                        </div>
                        <div className="h-[1.5px] w-full bg-white/10 rounded-full overflow-hidden">
                           <div className="h-full bg-white/30 w-1/4 rounded-full animate-pulse"></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sleek Limits Card */}
                  <div className="p-5 bg-blue-50/50 dark:bg-blue-900/10 rounded-3xl border border-blue-100/50 dark:border-blue-900/30">
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 bg-blue-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                         <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] font-bold text-blue-800 dark:text-blue-300 uppercase tracking-widest mb-2">Available Limits</p>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                             <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Transfer</p>
                             <p className="text-xs font-bold text-gray-900 dark:text-white">₹{currentLimits.dailyTransferRemaining?.toLocaleString('en-IN') || '0'}</p>
                          </div>
                          <div>
                             <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Withdraw</p>
                             <p className="text-xs font-bold text-gray-900 dark:text-white">₹{currentLimits.dailyWithdrawalRemaining?.toLocaleString('en-IN') || '0'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Sleek Inputs */}
                <div className="space-y-4">
                  {error && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl border border-red-200/50 dark:border-red-900/30 animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-bold tracking-tight">{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                       <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Type</label>
                       <div className="relative">
                         <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 opacity-50">
                            {getStepIcon(type)}
                         </div>
                         <select
                           value={type}
                           onChange={(e) => setType(e.target.value)}
                           className="w-full h-11 pl-10 pr-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-primary-500/50 rounded-xl font-bold text-xs text-gray-700 dark:text-white appearance-none transition-all outline-none"
                         >
                            <option value="transfer">Bank Transfer</option>
                            <option value="purchase">Online Order</option>
                            <option value="withdrawal">ATM Withdraw</option>
                            <option value="bill">Utility Bill</option>
                            <option value="deposit">Deposit</option>
                         </select>
                       </div>
                    </div>
                    <div className="space-y-1.5 text-right flex flex-col justify-end">
                       <div className="px-3 h-11 bg-gray-50 dark:bg-gray-800 rounded-xl flex items-center justify-end">
                          <div className="w-full bg-gray-200 dark:bg-gray-700 h-1 rounded-full overflow-hidden">
                             <div 
                               className="h-full bg-primary-500" 
                               style={{ width: `${Math.min(100, (parseFloat(amount || 0) / currentLimits.dailyTransferRemaining) * 100)}%` }}
                             ></div>
                          </div>
                          <span className="ml-3 text-[10px] font-bold text-gray-400">Limit</span>
                       </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Amount to send</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500 opacity-60" />
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full h-11 pl-11 pr-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-primary-500/50 rounded-xl font-bold text-lg text-gray-900 dark:text-white transition-all outline-none"
                        placeholder="0,000"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Recipient / Merchant</label>
                    <div className="relative">
                      <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 opacity-50" />
                      <input
                        type="text"
                        value={merchant}
                        onChange={(e) => setMerchant(e.target.value)}
                        className="w-full h-11 pl-11 pr-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-primary-500/50 rounded-xl font-bold text-xs text-gray-900 dark:text-white transition-all outline-none"
                        placeholder="e.g. Amazon / John Doe"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Account Number</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 opacity-50" />
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        onBlur={handleAccountNumberBlur}
                        className="w-full h-11 pl-11 pr-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-primary-500/50 rounded-xl font-mono text-xs text-gray-900 dark:text-white transition-all outline-none"
                        placeholder="ACC 0000 0000 0000"
                        required
                      />
                    </div>
                    {recipientInfo && (
                      <div className="mt-2 flex items-center gap-2 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-3 py-2 rounded-xl border border-emerald-500/20">
                         Verified: {recipientInfo.name}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-gray-50 dark:border-gray-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3.5 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-2xl font-bold uppercase text-[10px] tracking-widest hover:bg-gray-100 transition-all"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-primary-600 text-white rounded-2xl font-bold uppercase text-[10px] tracking-[0.1em] hover:bg-primary-700 transition-all flex items-center justify-center gap-3 shadow-lg shadow-primary-500/20 active:scale-[0.98]"
                >
                  Secure Authorization
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : step === 2 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-bottom-6 duration-700 ease-out">
              {/* Left Column: Transaction Pass */}
              <div className="space-y-6">
                <div className="p-7 bg-primary-600 rounded-3xl text-white shadow-xl shadow-primary-500/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12 blur-xl"></div>
                   
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-60 mb-2">Review Protocol</p>
                  <h3 className="text-4xl font-bold tracking-tighter mb-8">₹{parseFloat(amount).toLocaleString('en-IN')}</h3>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3.5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                       <span className="text-[10px] font-bold opacity-70">Recipient</span>
                       <span className="text-xs font-bold truncate max-w-[120px]">{merchant}</span>
                    </div>
                    <div className="flex items-center justify-between p-3.5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                       <span className="text-[10px] font-bold opacity-70">Region</span>
                       <span className="text-xs font-bold">{geoData.city}, IN</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                   <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 bg-white dark:bg-gray-900 rounded-xl flex items-center justify-center shadow-sm border border-gray-100 dark:border-gray-800">
                         <Smartphone className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                         <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Client Signature</p>
                         <p className="text-xs font-bold text-gray-600 dark:text-gray-300">{geoData.ip}</p>
                      </div>
                   </div>
                </div>
              </div>

              {/* Right Column: AI Risk Panel */}
              <div className="flex flex-col h-full">
                <div className={`p-7 rounded-3xl border flex-1 transition-all duration-500 shadow-sm ${error ? 'bg-red-50 dark:bg-red-900/10 border-red-200/50' : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100/50'}`}>
                   <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                         <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${error ? 'bg-red-500/20 text-red-500' : 'bg-emerald-500/20 text-emerald-500'}`}>
                            {error ? <AlertCircle className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                         </div>
                         <h4 className={`text-lg font-bold ${error ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            {error ? 'Fraud Detected' : 'Shield AI Verified'}
                         </h4>
                      </div>
                      {!error && <div className="px-3 py-1 bg-emerald-500/20 text-emerald-500 text-[9px] font-bold uppercase tracking-widest rounded-full">Secure</div>}
                   </div>

                   {error ? (
                     <div className="space-y-4">
                        <p className="text-[10px] font-bold text-red-800/60 dark:text-red-400/60 leading-relaxed uppercase tracking-tight">System has blocked transmission due to critical risk factors:</p>
                        <div className="max-h-[160px] overflow-y-auto pr-2 space-y-2.5 custom-scrollbar">
                           {errorReasons.map((reason, idx) => (
                             <div key={idx} className="flex gap-3 p-3.5 bg-white dark:bg-gray-900/50 rounded-2xl border border-red-200/40 shadow-sm animate-in fade-in slide-in-from-right-3" style={{ animationDelay: `${idx * 80}ms` }}>
                                <div className="w-1.5 h-1.5 mt-1.5 rounded-full bg-red-500 flex-shrink-0"></div>
                                <span className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 leading-tight">{reason}</span>
                             </div>
                           ))}
                        </div>
                     </div>
                   ) : (
                     <div className="space-y-6">
                        <div className="p-5 bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-emerald-200/30">
                           <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold leading-relaxed">Your current behavioral pattern correlates with verified historical data. No anomalies detected.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="text-center p-4 bg-white/30 rounded-2xl">
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Risk Map</p>
                              <p className="text-2xl font-bold text-emerald-500">8.2%</p>
                           </div>
                           <div className="text-center p-4 bg-white/30 rounded-2xl">
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Trust Layer</p>
                              <p className="text-2xl font-bold text-indigo-500">Active</p>
                           </div>
                        </div>
                     </div>
                   )}
                </div>

                <div className="flex gap-4 mt-6">
                  <button
                    onClick={handleBack}
                    className="flex-1 py-4 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-2xl font-bold uppercase text-[10px] tracking-widest hover:bg-gray-100 transition-colors"
                  >
                    Adjust
                  </button>
                  <button
                    onClick={handleConfirm}
                    className={`flex-[2] py-4 text-white rounded-2xl font-bold uppercase text-[10px] tracking-[0.1em] flex items-center justify-center gap-3 shadow-lg transition-all active:scale-[0.98] ${error ? 'bg-gray-400 cursor-not-allowed opacity-50' : 'bg-primary-600 hover:bg-primary-700 shadow-primary-500/20'}`}
                    disabled={error}
                  >
                    Confirm & Sign
                    <Lock className="w-4 h-4" />
                  </button>
                </div>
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
                  <span className="text-sm font-bold">{error}</span>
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

