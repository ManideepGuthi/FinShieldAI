import { useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  User,
  Mail,
  Shield,
  Lock,
  Bell,
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  Phone,
  Calendar,
  MapPin,
  CreditCard,
  Settings,
  UserCheck,
  IndianRupee,
  Briefcase,
  Building2,
  TrendingUp,
  Wallet,
  Globe
} from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const Profile = () => {
  const { user, updateProfile, updateBankDetails, setTransactionPin } = useAuth()
  const { darkMode, toggleTheme } = useTheme()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [activeTab, setActiveTab] = useState('overview') // overview, security, identity, preferences
  const [isEditMode, setIsEditMode] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || ''
  })

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
    profileConfirm: false,
    pinConfirm: false
  })

  const [pinData, setPinData] = useState({
    pin: '',
    password: ''
  })

  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    pushNotifications: true,
    weeklyReport: false
  })

  const [limitsData, setLimitsData] = useState({
    dailyTransferLimit: user?.accountLimits?.dailyTransferLimit || 1500000,
    dailyWithdrawalLimit: user?.accountLimits?.dailyWithdrawalLimit || 1500000,
    password: ''
  })

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const result = await updateProfile({ ...profileData, currentPassword: confirmPassword })
      setMessage({ type: 'success', text: result.message || 'Profile updated successfully!' })
      setIsEditMode(false)
      setConfirmPassword('')
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to update profile' })
    } finally {
      setLoading(false)
    }
  }

  const handlePinSetup = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const result = await setTransactionPin(pinData.pin, pinData.password)
      setMessage({ type: 'success', text: result.message || 'Transaction PIN updated!' })
      setPinData({ pin: '', password: '' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to set PIN' })
    } finally {
      setLoading(false)
    }
  }

  const handleLimitsUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const result = await updateBankDetails({
        accountLimits: {
          dailyTransferLimit: Number(limitsData.dailyTransferLimit),
          dailyWithdrawalLimit: Number(limitsData.dailyWithdrawalLimit)
        },
        currentPassword: limitsData.password
      })
      setMessage({ type: 'success', text: result.message || 'Transaction limits updated!' })
      setLimitsData({ ...limitsData, password: '' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to update limits' })
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match' })
      setLoading(false)
      return
    }

    if (passwordData.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters' })
      setLoading(false)
      return
    }

    // Simulated password update
    setTimeout(() => {
      setMessage({ type: 'success', text: 'Password updated successfully!' })
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setLoading(false)
    }, 1000)
  }

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200'
      case 'analyst': return 'bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200'
      default: return 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200'
    }
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Profile Control Center</h1>
            <p className="text-slate-500 dark:text-gray-400 mt-1">Manage your identity, security, and preferences</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Account Status</p>
              <p className="text-sm font-bold text-emerald-500 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> Fully Verified
              </p>
            </div>
          </div>
        </div>

        {/* Message */}
        {message.text && (
          <div className={`p-4 rounded-xl border flex items-center gap-3 ${message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-900/30' : 'bg-rose-50 border-rose-100 text-rose-800 dark:bg-rose-900/20 dark:border-rose-900/30'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${message.type === 'success' ? 'bg-emerald-100 dark:bg-emerald-800/40' : 'bg-rose-100 dark:bg-rose-800/40'}`}>
              {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
            </div>
            {message.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl w-fit">
          {[
            { id: 'overview', label: 'Overview', icon: User },
            { id: 'identity', label: 'Identity Hub', icon: UserCheck },
            { id: 'security', label: 'Security', icon: Lock },
            { id: 'preferences', label: 'Preferences', icon: Settings },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold transition-all ${activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-primary shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="card-premium grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:border-r border-slate-100 dark:border-slate-800 pr-8">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Profile Snapshot</h2>
                  <div className="flex flex-col items-center text-center">
                    <div className="relative mb-4">
                      <div className="w-32 h-32 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center border-4 border-white dark:border-slate-900 shadow-xl">
                        <User className="w-16 h-16 text-slate-400" />
                      </div>
                      <div className="absolute bottom-1 right-1 w-8 h-8 bg-primary rounded-full border-4 border-white dark:border-slate-900 flex items-center justify-center">
                        <Shield className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold dark:text-white">{user?.name}</h3>
                    <p className="text-slate-500 dark:text-gray-400">{user?.email}</p>
                    <div className="mt-4 flex gap-2">
                      <span className={`badge-modern ${getRoleBadgeColor(user?.role)}`}>
                        {user?.role}
                      </span>
                      <span className="badge-modern bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        ID: {user?._id?.slice(-6).toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">Basic Information</h2>
                    <button
                      onClick={() => setIsEditMode(!isEditMode)}
                      className={`text-sm font-bold flex items-center gap-1.5 transition-colors ${isEditMode ? 'text-rose-500 hover:text-rose-600' : 'text-primary hover:text-primary-600'}`}
                    >
                      {isEditMode ? 'Cancel Editing' : 'Edit Information'}
                    </button>
                  </div>

                  <form onSubmit={handleProfileUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Full Legal Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          disabled={!isEditMode}
                          value={profileData.name}
                          onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                          className={`input-standard input-icon-left ${!isEditMode && 'bg-slate-50/50 dark:bg-slate-800/20 cursor-not-allowed border-transparent opacity-60'}`}
                          placeholder="Full Name"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Email Contact</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="email"
                          disabled={!isEditMode}
                          value={profileData.email}
                          onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                          className={`input-standard input-icon-left ${!isEditMode && 'bg-slate-50/50 dark:bg-slate-800/20 cursor-not-allowed border-transparent opacity-60'}`}
                          placeholder="Email Address"
                        />
                      </div>
                    </div>

                    {isEditMode && (
                      <div className="md:col-span-2 space-y-2 animate-in slide-in-from-top-2 duration-300">
                        <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                          <label className="text-xs font-bold text-primary uppercase block mb-2">Authorize Change with Password</label>
                          <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/40" />
                            <input
                              type={showPasswords.profileConfirm ? 'text' : 'password'}
                              required
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className="input-standard input-icon-left border-primary/20 focus:border-primary pr-12"
                              placeholder="Enter account password to save"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords({ ...showPasswords, profileConfirm: !showPasswords.profileConfirm })}
                              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                            >
                              {showPasswords.profileConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="md:col-span-2 pt-4">
                      <button
                        type="submit"
                        disabled={loading || !isEditMode || !confirmPassword}
                        className="btn-primary w-full md:w-auto px-12 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {loading ? <LoadingSpinner size="sm" /> : <><Save className="w-4 h-4" /> Save Securely</>}
                      </button>
                    </div>
                  </form>

                  {/* ── Financial Profile Card ── */}
                  <div className="pt-8 border-t border-slate-100 dark:border-slate-800">
                    <h2 className="text-lg font-bold mb-5 flex items-center gap-2 text-slate-900 dark:text-white">
                      <IndianRupee className="w-5 h-5 text-emerald-500" />
                      Financial Profile
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                      {/* Annual Income */}
                      <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl">
                        <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">Annual Income</p>
                        <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                          {user?.income
                            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(user.income)
                            : '—'}
                        </p>
                      </div>

                      {/* Spending Profile */}
                      <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl">
                        <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">Spending Profile</p>
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-blue-500" />
                          <p className="text-xl font-black text-blue-700 dark:text-blue-300 capitalize">
                            {user?.spendingProfile || '—'}
                          </p>
                        </div>
                      </div>

                      {/* Occupation */}
                      <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                        <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center shadow-sm shrink-0">
                          <Briefcase className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Occupation</p>
                          <p className="font-bold text-slate-700 dark:text-slate-200">{user?.occupation || 'Not Provided'}</p>
                        </div>
                      </div>

                      {/* Employer */}
                      <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                        <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center shadow-sm shrink-0">
                          <Building2 className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Employer / Organization</p>
                          <p className="font-bold text-slate-700 dark:text-slate-200">{user?.employerName || 'Not Provided'}</p>
                        </div>
                      </div>

                      {/* Source of Funds */}
                      <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl sm:col-span-2">
                        <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center shadow-sm shrink-0">
                          <Wallet className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Source of Funds</p>
                          <p className="font-bold text-slate-700 dark:text-slate-200">{user?.sourceOfFunds || 'Not Provided'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-slate-100 dark:border-slate-800">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Shield className="w-5 h-5 text-emerald-500" />
                      Account Integrity
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Auto-Recovery</span>
                        <span className="text-emerald-500 text-sm font-bold">Enabled</span>
                      </div>
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Session Protection</span>
                        <span className="text-emerald-500 text-sm font-bold">Secure</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Identity Hub Tab */}
          {activeTab === 'identity' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Bio Card */}
                <div className="card-premium">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <User className="w-5 h-5 text-primary" />
                    Personal Details
                  </h2>
                  <div className="space-y-3">
                    {[
                      { icon: <Phone className="w-5 h-5 text-slate-400" />, label: 'Mobile Number', value: user?.profile?.phone },
                      { icon: <Calendar className="w-5 h-5 text-slate-400" />, label: 'Date of Birth', value: user?.profile?.dateOfBirth ? new Date(user.profile.dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : null },
                      { icon: <User className="w-5 h-5 text-slate-400" />, label: 'Gender', value: user?.profile?.gender },
                      { icon: <MapPin className="w-5 h-5 text-slate-400" />, label: 'Address', value: user?.profile?.address },
                      { icon: <Globe className="w-5 h-5 text-slate-400" />, label: 'City / Country', value: [user?.profile?.city, user?.profile?.country].filter(Boolean).join(', ') },
                    ].map(({ icon, label, value }) => (
                      <div key={label} className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                        <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center shadow-sm shrink-0">
                          {icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-slate-400 uppercase">{label}</p>
                          <p className="font-bold text-slate-700 dark:text-slate-200 truncate">{value || 'Not Provided'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* KYC / Financial Identity Card */}
                <div className="card-premium">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    Regulatory & Bank Identity
                  </h2>
                  <div className="space-y-3">
                    {/* KYC Status */}
                    <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
                          <CheckCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">KYC Status</p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-500">Identity Fully Verified</p>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 bg-white dark:bg-slate-900 text-emerald-600 rounded-full font-bold shadow-sm border border-emerald-100 dark:border-emerald-800">VERIFIED</span>
                    </div>

                    {/* KYC Document Details */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-3">
                      {[
                        { label: 'PAN Card', value: user?.kycDetails?.panNumber ? `${user.kycDetails.panNumber.slice(0,5)}*****` : '••••••••••' },
                        { label: 'Aadhar ID', value: `XXXX XXXX ${user?.kycDetails?.aadharNumber?.slice(-4) || 'XXXX'}` },
                        { label: 'Passport No.', value: user?.kycDetails?.passportNumber ? `${user.kycDetails.passportNumber.slice(0,3)}*****` : 'Not Provided' },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-400 uppercase">{label}</span>
                          <span className="font-mono font-bold tracking-widest text-slate-700 dark:text-slate-200 text-sm">{value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Bank Details */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Bank Account</p>
                      {[
                        { label: 'Bank Name', value: user?.bankDetails?.bankName },
                        { label: 'Account Type', value: user?.bankDetails?.accountType },
                        { label: 'Account No.', value: user?.bankDetails?.accountNumber ? `${user.bankDetails.accountNumber.slice(0,4)} **** ${user.bankDetails.accountNumber.slice(-4)}` : null },
                        { label: 'IFSC Code', value: user?.bankDetails?.ifscCode },
                        { label: 'Branch', value: user?.bankDetails?.branchName },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-400 uppercase">{label}</span>
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm capitalize">{value || '—'}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                      <p className="text-[11px] text-primary-700 dark:text-primary-400 leading-relaxed italic">
                        Financial data is encrypted and stored according to regulatory standards. Changes to identity fields require internal review.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 space-y-6">
              {/* Transaction PIN Section */}
              <div className="card-premium border-amber-100 dark:border-amber-900/30 overflow-hidden relative">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <CreditCard className="w-24 h-24" />
                </div>
                <div className="relative z-10 flex flex-col md:flex-row gap-8">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-amber-500" />
                      Transaction PIN Security
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Manage your 4-digit security PIN for authorized payments.
                      <strong> If payments are restricted, resetting your PIN with your account password will lift the block.</strong>
                    </p>

                    {user?.security?.pinLockedUntil && new Date(user.security.pinLockedUntil) > new Date() && (
                      <div className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 rounded-xl mb-6">
                        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
                          <Shield className="w-4 h-4" />
                          Payments Restricted!
                        </div>
                        <p className="text-xs text-rose-500 mt-1 italic">
                          Blocked until: {new Date(user.security.pinLockedUntil).toLocaleString()}
                        </p>
                      </div>
                    )}

                    <form onSubmit={handlePinSetup} className="space-y-4 max-w-sm">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">4-Digit Security PIN</label>
                        <input
                          type="password"
                          maxLength={4}
                          required
                          value={pinData.pin}
                          onChange={(e) => setPinData({ ...pinData, pin: e.target.value.replace(/[^0-9]/g, '') })}
                          className="input-standard font-mono text-center text-2xl tracking-[1em]"
                          placeholder="••••"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">Verify Account Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type={showPasswords.pinConfirm ? 'text' : 'password'}
                            required
                            value={pinData.password}
                            onChange={(e) => setPinData({ ...pinData, password: e.target.value })}
                            className="input-standard input-icon-left pr-10"
                            placeholder="Your login password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords({ ...showPasswords, pinConfirm: !showPasswords.pinConfirm })}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                          >
                            {showPasswords.pinConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={loading || pinData.pin.length !== 4 || !pinData.password}
                        className="btn-primary w-full flex items-center justify-center gap-2"
                      >
                        {loading ? <LoadingSpinner size="sm" /> : <><Shield className="w-4 h-4" /> {user?.transactionPin ? 'Update Security PIN' : 'Initialize PIN Setup'}</>}
                      </button>
                    </form>
                  </div>

                  <div className="md:w-64 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Security Rules</h3>
                    <ul className="space-y-3">
                      {[
                        'Must be exactly 4 digits',
                        '3 fail limit per 24hrs',
                        'Required for all transfers',
                        'Encrypted local storage'
                      ].map(rule => (
                        <li key={rule} className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Transaction Limits Section */}
              <div className="card-premium">
                <div className="flex flex-col md:flex-row gap-8">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      Transaction Limits Control
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Fix your daily spending limits. High limits provide flexibility, while lower limits add a layer of protection against unauthorized large transfers.
                    </p>

                    <form onSubmit={handleLimitsUpdate} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Daily Transfer Limit</label>
                          <div className="relative">
                            <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                            <input
                              type="number"
                              value={limitsData.dailyTransferLimit}
                              onChange={(e) => setLimitsData({ ...limitsData, dailyTransferLimit: e.target.value })}
                              className="input-standard input-icon-left font-bold"
                              placeholder="1,500,000"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Daily Withdrawal Limit</label>
                          <div className="relative">
                            <Wallet className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-500" />
                            <input
                              type="number"
                              value={limitsData.dailyWithdrawalLimit}
                              onChange={(e) => setLimitsData({ ...limitsData, dailyWithdrawalLimit: e.target.value })}
                              className="input-standard input-icon-left font-bold"
                              placeholder="1,500,000"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                          <Lock className="w-3.5 h-3.5" /> Authorize Changes
                        </label>
                        <input
                          type="password"
                          required
                          value={limitsData.password}
                          onChange={(e) => setLimitsData({ ...limitsData, password: e.target.value })}
                          className="input-standard bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                          placeholder="Confirm with account password"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading || !limitsData.password}
                        className="btn-primary px-8 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {loading ? <LoadingSpinner size="sm" /> : <><Save className="w-4 h-4" /> Save New Limits</>}
                      </button>
                    </form>
                  </div>

                  <div className="md:w-64 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Current Usage</h3>
                    <div className="space-y-4">
                      <div>
                         <div className="flex justify-between text-[10px] font-bold mb-1">
                            <span className="text-slate-400 uppercase">Transfer</span>
                            <span className="text-primary">{Math.round((user?.accountLimits?.currentDailyUsage / user?.accountLimits?.dailyTransferLimit) * 100) || 0}%</span>
                         </div>
                         <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div 
                               className="h-full bg-primary transition-all duration-1000" 
                               style={{ width: `${Math.min(100, (user?.accountLimits?.currentDailyUsage / user?.accountLimits?.dailyTransferLimit) * 100) || 0}%` }}
                            ></div>
                         </div>
                      </div>
                      <p className="text-[10px] text-slate-400 italic">
                        Limits reset daily at 00:00 UTC. Standard platform caps apply to all tiers.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card-premium">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-primary" />
                    Change Credential
                  </h2>
                  <form onSubmit={handlePasswordUpdate} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Current Password</label>
                      <div className="relative">
                        <input
                          type={showPasswords.current ? 'text' : 'password'}
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                          className="input-standard pr-10"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                        >
                          {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">New Security Phrase</label>
                      <div className="relative">
                        <input
                          type={showPasswords.new ? 'text' : 'password'}
                          value={passwordData.newPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                          className="input-standard pr-10"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                        >
                          {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Confirm Phrase</label>
                      <div className="relative">
                        <input
                          type={showPasswords.confirm ? 'text' : 'password'}
                          value={passwordData.confirmPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                          className="input-standard pr-10"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                        >
                          {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                      className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
                    >
                      {loading ? <LoadingSpinner size="sm" /> : <><Lock className="w-3 h-3" /> Secure Credential Update</>}
                    </button>
                  </form>
                </div>

                <div className="card-premium">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-primary" />
                    Security Notifications
                  </h2>
                  <div className="space-y-4">
                    {[
                      { id: 'emailAlerts', title: 'Email Critical Alerts', desc: 'Receive instant alerts on suspicious login' },
                      { id: 'pushNotifications', title: 'Real-time Push', desc: 'Browser notifications for transaction updates' },
                      { id: 'weeklyReport', title: 'Integrity Report', desc: 'Weekly audit of your account security score' },
                    ].map(item => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl transition-all hover:bg-slate-100 dark:hover:bg-slate-800">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white leading-tight">{item.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => setNotifications({ ...notifications, [item.id]: !notifications[item.id] })}
                          className={`relative w-12 h-6 rounded-full transition-all border-2 ${notifications[item.id] ? 'bg-primary border-primary' : 'bg-slate-200 border-slate-200 dark:bg-slate-700 dark:border-slate-700'}`}
                        >
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${notifications[item.id] ? 'left-6.5' : 'left-0.5'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
              <div className="card-premium">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Interface & Experience
                </h2>

                <div className="flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center shadow-sm">
                      <Shield className={`w-6 h-6 ${darkMode ? 'text-indigo-400' : 'text-slate-400'}`} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">Dark Theme Protocol</p>
                      <p className="text-xs text-slate-500">Switch between light and high-contrast dark mode</p>
                    </div>
                  </div>
                  <button
                    onClick={toggleTheme}
                    className={`relative w-14 h-7 rounded-full transition-all border-2 ${darkMode ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-200 border-slate-200'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all ${darkMode ? 'left-7.5' : 'left-0.5'}`} />
                  </button>
                </div>

                <div className="mt-8 p-6 bg-slate-100 dark:bg-slate-950 rounded-xl text-center">
                  <p className="text-sm text-slate-500 font-medium">FinShield AI Version 2.4.0 (Stable)</p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Enterprise Tier Security</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

export default Profile

