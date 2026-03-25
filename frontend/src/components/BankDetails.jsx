import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Shield, AlertCircle, CheckCircle, Edit2, Save, X } from 'lucide-react'
import LoadingSpinner from './LoadingSpinner'

const BankDetails = () => {
  const { user } = useAuth()
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: '',
    accountNumber: '',
    accountType: 'savings',
    bankName: '',
    bankCode: '',
    ifscCode: '',
    swiftCode: '',
    routingNumber: '',
    branchName: '',
    branchCode: '',
    balance: 0,
    currency: 'INR',
    isVerified: false,
    isPrimary: true
  })
  const [kycDetails, setKycDetails] = useState({
    panNumber: '',
    aadharNumber: '',
    passportNumber: '',
    governmentIdType: 'passport',
    governmentIdNumber: '',
    idVerificationStatus: 'pending'
  })
  const [accountLimits, setAccountLimits] = useState({
    dailyWithdrawalLimit: 100000,
    dailyTransferLimit: 500000,
    monthlyLimit: 5000000,
    currentDailyUsage: 0,
    currentMonthlyUsage: 0
  })
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [profile, setProfile] = useState({
    phone: '',
    address: '',
    city: '',
    country: '',
    dateOfBirth: '',
    gender: ''
  })
  const [activeTab, setActiveTab] = useState('personal') // personal, bank, kyc, limits
  const [message, setMessage] = useState({ type: '', text: '' })
  const [currentPassword, setCurrentPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    fetchBankDetails()
  }, [])

  const fetchBankDetails = async () => {
    setLoading(true)
    try {
      const response = await axios.get('/api/auth/bank-details')
      setBankDetails(response.data.bankDetails || bankDetails)
      setKycDetails(response.data.kycDetails || kycDetails)
      setAccountLimits(response.data.accountLimits || accountLimits)

      // Also fetch personal profile if available
      if (user?.profile) {
        setProfile(user.profile)
      }
    } catch (error) {
      console.error('Error fetching bank details:', error)
      // Demo data
    } finally {
      setLoading(false)
    }
  }

  const handleSaveBankDetails = async () => {
    setLoading(true)
    try {
      await axios.put('/api/auth/bank-details', {
        bankDetails,
        kycDetails,
        accountLimits,
        currentPassword
      })
      setMessage({ type: 'success', text: 'Bank details saved successfully!' })
      setEditing(false)
      setCurrentPassword('')
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to save bank details' })
    } finally {
      setLoading(false)
    }
  }

  const calculateUsagePercentage = (used, limit) => {
    return Math.round((used / limit) * 100)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Bank Details</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your bank accounts and limits</p>
          </div>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-300 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleSaveBankDetails}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-success-600 text-white rounded-lg hover:bg-success-700 transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          </div>
        )}
      </div>

      {/* Message */}
      {message.text && (
        <div className={`p-4 rounded-lg flex items-center gap-2 ${message.type === 'success'
          ? 'bg-success-100 dark:bg-success-900/20 text-success-700 dark:text-success-300'
          : 'bg-danger-100 dark:bg-danger-900/20 text-danger-700 dark:text-danger-300'
          }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <p>{message.text}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {['personal', 'bank', 'kyc', 'limits'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-medium border-b-2 transition-colors capitalize whitespace-nowrap ${activeTab === tab
              ? 'text-primary-600 dark:text-primary-400 border-primary-600 dark:border-primary-400'
              : 'text-gray-600 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-gray-300'
              }`}
          >
            {tab === 'kyc' ? 'KYC Verification' : tab + ' Info'}
          </button>
        ))}
      </div>

      {/* Personal Info Tab */}
      {activeTab === 'personal' && (
        <div className="card space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Mobile Number</label>
              <input type="text" value={profile.phone} disabled className="input bg-gray-50 dark:bg-gray-800" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date of Birth</label>
              <input type="text" value={profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : 'Not Set'} disabled className="input bg-gray-50 dark:bg-gray-800" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Gender</label>
              <input type="text" value={profile.gender || 'Not Set'} disabled className="input bg-gray-50 dark:bg-gray-800" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">City</label>
              <input type="text" value={profile.city || 'Not Set'} disabled className="input bg-gray-50 dark:bg-gray-800" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Address</label>
              <textarea value={profile.address || 'Not Set'} disabled className="input bg-gray-50 dark:bg-gray-800 h-20 resize-none opacity-80" />
            </div>
          </div>
          <div className="p-4 bg-primary-50 dark:bg-primary-900/10 rounded-xl border border-primary-100 dark:border-primary-800/30 flex items-start gap-4">
            <Shield className="w-5 h-5 text-primary mt-0.5" />
            <p className="text-sm text-primary-700 dark:text-primary-400 font-medium">Personal identity information is used for regulatory verification and cannot be changed without admin approval.</p>
          </div>
        </div>
      )}

      {/* Bank Details Tab */}
      {activeTab === 'bank' && (
        <div className="card space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Account Holder Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Account Holder Name *
              </label>
              <input
                type="text"
                value={bankDetails.accountHolderName}
                onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="John Doe"
              />
            </div>

            {/* Account Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Account Number *
              </label>
              <input
                type="text"
                value={bankDetails.accountNumber}
                onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="1234567890"
              />
            </div>

            {/* Bank Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bank Name *
              </label>
              <input
                type="text"
                value={bankDetails.bankName}
                onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="State Bank of India"
              />
            </div>

            {/* Account Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Account Type
              </label>
              <select
                value={bankDetails.accountType}
                onChange={(e) => setBankDetails({ ...bankDetails, accountType: e.target.value })}
                disabled={!editing}
                className="input"
              >
                <option value="savings">Savings</option>
                <option value="checking">Checking</option>
                <option value="business">Business</option>
                <option value="investment">Investment</option>
              </select>
            </div>

            {/* Branch Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Branch Name
              </label>
              <input
                type="text"
                value={bankDetails.branchName}
                onChange={(e) => setBankDetails({ ...bankDetails, branchName: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="New York Branch"
              />
            </div>

            {/* IFSC Code */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                IFSC Code
              </label>
              <input
                type="text"
                value={bankDetails.ifscCode}
                onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="SBIN0001234"
              />
            </div>

            {/* SWIFT Code */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                SWIFT Code
              </label>
              <input
                type="text"
                value={bankDetails.swiftCode}
                onChange={(e) => setBankDetails({ ...bankDetails, swiftCode: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="SBININBB123"
              />
            </div>

            {/* Routing Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Routing Number
              </label>
              <input
                type="text"
                value={bankDetails.routingNumber}
                onChange={(e) => setBankDetails({ ...bankDetails, routingNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="021000021"
              />
            </div>

            {/* Bank Code */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bank Code
              </label>
              <input
                type="text"
                value={bankDetails.bankCode}
                onChange={(e) => setBankDetails({ ...bankDetails, bankCode: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="0001"
              />
            </div>

            {/* Balance */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Current Balance
              </label>
              <div className="input bg-gray-50 dark:bg-gray-900 flex items-center">
                <span className="text-gray-500 dark:text-gray-400 mr-2">{bankDetails.currency}</span>
                <span className="text-lg font-semibold text-gray-900 dark:text-white">
                  {bankDetails.balance.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Currency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Currency
              </label>
              <select
                value={bankDetails.currency}
                onChange={(e) => setBankDetails({ ...bankDetails, currency: e.target.value })}
                disabled={!editing}
                className="input"
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          {/* Verification Status */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
                  Bank Account Verification
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${bankDetails.isVerified
                ? 'bg-success-100 dark:bg-success-900/20 text-success-700 dark:text-success-300'
                : 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300'
                }`}>
                {bankDetails.isVerified ? '✓ Verified' : '⏳ Pending'}
              </span>
            </div>
            {bankDetails.isVerified && (
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                Verified on {new Date(bankDetails.verificationDate).toLocaleDateString()}
              </p>
            )}
          </div>

          {/* Password Confirmation */}
          {editing && (
            <div className="mt-6 p-4 bg-primary-50 dark:bg-primary-900/10 border border-primary-100 dark:border-primary-800/20 rounded-xl space-y-4 animate-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-primary uppercase">Security Authorization</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Please enter your account password to authorize changes to your financial and regulatory details.
              </p>
              <div className="relative max-w-md">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter account password"
                  className="input pr-10 border-primary/30 focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.88 9.88L4.62 4.62" /><path d="M7.73 7.73c-2.15 1.5-3.09 4.27-3.09 4.27s3 7 8 7c.92 0 1.76-.14 2.5-.4" /><path d="M11.25 11.25l.04.04" /><path d="M13.73 13.73c-.4.36-.91.56-1.48.56-1.1 0-2-.9-2-2 0-.57.2-1.08.56-1.48" /><path d="M15.5 15.5c3.48-1.9 4.5-4.5 4.5-4.5s-3-7-8-7c-1.55 0-2.8.43-3.83 1.11" /><path d="M14.52 14.52A2.99 2.99 0 0 1 12 15c-1.66 0-3-1.34-3-3 0-.83.34-1.58.88-2.12" /><path d="M2 2l20 20" /></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* KYC Details Tab */}
      {activeTab === 'kyc' && (
        <div className="card space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* PAN Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                PAN Number
              </label>
              <input
                type="text"
                value={kycDetails.panNumber}
                onChange={(e) => setKycDetails({ ...kycDetails, panNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="ABCDE1234F"
              />
            </div>

            {/* Aadhar Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Aadhar Number
              </label>
              <input
                type="text"
                value={kycDetails.aadharNumber}
                onChange={(e) => setKycDetails({ ...kycDetails, aadharNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="1234 5678 9012"
              />
            </div>

            {/* Passport Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Passport Number
              </label>
              <input
                type="text"
                value={kycDetails.passportNumber}
                onChange={(e) => setKycDetails({ ...kycDetails, passportNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="A12345678"
              />
            </div>

            {/* Government ID Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Government ID Type
              </label>
              <select
                value={kycDetails.governmentIdType}
                onChange={(e) => setKycDetails({ ...kycDetails, governmentIdType: e.target.value })}
                disabled={!editing}
                className="input"
              >
                <option value="passport">Passport</option>
                <option value="drivingLicense">Driving License</option>
                <option value="voterCard">Voter ID</option>
                <option value="aadhar">Aadhar</option>
              </select>
            </div>

            {/* Government ID Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Government ID Number
              </label>
              <input
                type="text"
                value={kycDetails.governmentIdNumber}
                onChange={(e) => setKycDetails({ ...kycDetails, governmentIdNumber: e.target.value })}
                disabled={!editing}
                className="input"
                placeholder="ID Number"
              />
            </div>
          </div>

          {/* KYC Verification Status */}
          <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <p className="text-sm font-medium text-purple-900 dark:text-purple-200">
                  KYC Verification Status
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${kycDetails.idVerificationStatus === 'verified' ? 'bg-success-100 dark:bg-success-900/20 text-success-700 dark:text-success-300' :
                kycDetails.idVerificationStatus === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300' :
                  'bg-danger-100 dark:bg-danger-900/20 text-danger-700 dark:text-danger-300'
                }`}>
                {kycDetails.idVerificationStatus}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Account Limits Tab */}
      {activeTab === 'limits' && (
        <div className="card space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Daily Withdrawal Limit */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Daily Withdrawal Limit
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  value={accountLimits.dailyWithdrawalLimit}
                  onChange={(e) => setAccountLimits({ ...accountLimits, dailyWithdrawalLimit: parseInt(e.target.value) })}
                  disabled={!editing}
                  className="input"
                  placeholder="10000"
                />
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full transition-all"
                    style={{ width: `${calculateUsagePercentage(accountLimits.currentDailyUsage, accountLimits.dailyWithdrawalLimit)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Used: ₹{accountLimits.currentDailyUsage.toLocaleString('en-IN')} / ₹{accountLimits.dailyWithdrawalLimit.toLocaleString('en-IN')}
                  ({calculateUsagePercentage(accountLimits.currentDailyUsage, accountLimits.dailyWithdrawalLimit)}%)
                </p>
              </div>
            </div>

            {/* Daily Transfer Limit */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Daily Transfer Limit
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  value={accountLimits.dailyTransferLimit}
                  onChange={(e) => setAccountLimits({ ...accountLimits, dailyTransferLimit: parseInt(e.target.value) })}
                  disabled={!editing}
                  className="input"
                  placeholder="50000"
                />
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-warning-600 h-2 rounded-full transition-all"
                    style={{ width: `${calculateUsagePercentage(accountLimits.currentDailyUsage, accountLimits.dailyTransferLimit)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Used: ₹{accountLimits.currentDailyUsage.toLocaleString('en-IN')} / ₹{accountLimits.dailyTransferLimit.toLocaleString('en-IN')}
                  ({calculateUsagePercentage(accountLimits.currentDailyUsage, accountLimits.dailyTransferLimit)}%)
                </p>
              </div>
            </div>

            {/* Monthly Limit */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Monthly Limit
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  value={accountLimits.monthlyLimit}
                  onChange={(e) => setAccountLimits({ ...accountLimits, monthlyLimit: parseInt(e.target.value) })}
                  disabled={!editing}
                  className="input"
                  placeholder="500000"
                />
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-success-600 h-2 rounded-full transition-all"
                    style={{ width: `${calculateUsagePercentage(accountLimits.currentMonthlyUsage, accountLimits.monthlyLimit)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Used: ₹{accountLimits.currentMonthlyUsage.toLocaleString('en-IN')} / ₹{accountLimits.monthlyLimit.toLocaleString('en-IN')}
                  ({calculateUsagePercentage(accountLimits.currentMonthlyUsage, accountLimits.monthlyLimit)}%)
                </p>
              </div>
            </div>
          </div>

          {/* Limit Warning */}
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900 dark:text-yellow-200">Daily Limit Approaching</p>
                <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                  You have used {calculateUsagePercentage(accountLimits.currentDailyUsage, accountLimits.dailyWithdrawalLimit)}% of your daily withdrawal limit.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BankDetails
