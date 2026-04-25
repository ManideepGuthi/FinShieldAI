import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Shield,
  Eye,
  EyeOff,
  ShieldCheck,
  User,
  Lock,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  FileCheck
} from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import CameraCapture from '../components/CameraCapture'
import VerificationStatus from '../components/VerificationStatus'

const Register = () => {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    dob: '',
    gender: '',
    address: '',
    city: '',
    panNumber: '',
    aadharNumber: '',
    idPhoto: '',
    income: '',
    spendingProfile: 'medium',
    initialBalance: '',
    occupation: 'Private Sector',
    employerName: '',
    sourceOfFunds: 'Salary',
    accountType: 'savings'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [isVerified, setIsVerified] = useState(false)

  const { register } = useAuth()
  const navigate = useNavigate()

  const nextStep = () => {
    if (step === 1) {
      if (!formData.name || !formData.email || !formData.password) {
        setError('Please fill in all account details')
        return
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match')
        return
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters')
        return
      }
    }
    if (step === 3) {
      if (!formData.panNumber || !formData.aadharNumber || !formData.idPhoto) {
        setError('Please complete identity verification')
        return
      }
    }
    setError('')
    setStep(prev => prev + 1)
  }

  const prevStep = () => setStep(prev => prev - 1)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Final KYC validation
    const panRegex = /[A-Z]{5}[0-9]{4}[A-Z]{1}/
    if (formData.panNumber && !panRegex.test(formData.panNumber.toUpperCase())) {
      setError('Invalid PAN Number format (Expected: ABCDE1234F)')
      return
    }

    const aadharRegex = /^[0-9]{12}$/
    if (formData.aadharNumber && !aadharRegex.test(formData.aadharNumber)) {
      setError('Invalid Aadhar Number (Expected: 12 digits)')
      return
    }

    if (!formData.income || formData.income <= 0) {
        setError('Annual income is mandatory')
        return
    }

    if (!formData.initialBalance || formData.initialBalance < 1000) {
        setError('Minimum initial deposit of ₹1,000 is required')
        return
    }

    setLoading(true)

    try {
      const userData = await register(formData)
      if (userData.status === 'active') {
        navigate('/dashboard')
      } else {
        setIsVerified(true)
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 font-sans selection:bg-primary/30">
      <div className="w-full max-w-xl animate-fadeIn">
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <span className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">FinShield</span>
          </div>
          <p className="text-slate-500 mt-2 font-medium">Enterprise-Grade Financial Protection</p>
        </div>

        {/* Progress Stepper */}
        <div className="mb-8 px-4">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-slate-200 dark:bg-slate-800 -z-10"></div>
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-primary transition-all duration-500 -z-10"
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            ></div>

            {[
              { s: 1, label: 'Account', icon: User },
              { s: 2, label: 'Personal', icon: MapPin },
              { s: 3, label: 'KYC', icon: FileCheck },
              { s: 4, label: 'Profile', icon: Shield }
            ].map((item) => (
              <div key={item.s} className="flex flex-col items-center gap-2 bg-slate-50 dark:bg-slate-950 px-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${step >= item.s ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                  }`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${step >= item.s ? 'text-primary' : 'text-slate-400'}`}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Register Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-8 lg:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50"></div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {step === 1 ? 'Create Account' : step === 2 ? 'Personal Information' : step === 3 ? 'Identity Verification' : 'Financial Profile'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {step === 4 ? 'Tell us about your expected usage for better protection.' : 'Please provide accurate details for financial security compliance.'}
            </p>
          </div>
          
          {isVerified ? (
            <VerificationStatus type="registration" />
          ) : (
            <>
              {error && (
                <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-semibold flex items-start gap-3 animate-shake">
                  <div className="mt-0.5"><Shield className="w-4 h-4" /></div>
                  <span>{error}</span>
                </div>
              )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 && (
              <div className="space-y-4 animate-slideInRight">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Full Identity Name</label>
                    <div className="relative group">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="input-standard input-icon-left h-12"
                        placeholder="Johnathan Doe"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Secure Email Address</label>
                    <div className="relative group">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="input-standard input-icon-left h-12"
                        placeholder="john@finshield.com"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Password</label>
                    <div className="relative group">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="input-standard input-icon-left input-icon-right h-12"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Confirm</label>
                    <div className="relative group">
                      <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="password"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className="input-standard input-icon-left h-12"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 animate-slideInRight">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number</label>
                    <div className="relative group">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="input-standard input-icon-left h-12"
                        placeholder="+91 00000 00000"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Date of Birth</label>
                    <div className="relative group">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="date"
                        value={formData.dob}
                        onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                        className="input-standard input-icon-left h-12"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Gender</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Male', 'Female', 'Other'].map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g })}
                        className={`h-12 rounded-xl border-2 font-bold text-sm transition-all ${formData.gender === g ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-200'
                          }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Residential Address</label>
                  <div className="relative group">
                    <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="input-standard input-icon-left py-3 h-24 resize-none"
                      placeholder="Street, Area, Building..."
                      required
                    ></textarea>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6 animate-slideInRight">
                <div className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 p-4 rounded-xl flex items-start gap-4">
                  <ShieldCheck className="w-6 h-6 text-emerald-500 mt-1" />
                  <div>
                    <h4 className="font-bold text-emerald-800 dark:text-emerald-400 text-sm">Regulatory Compliance</h4>
                    <p className="text-[12px] text-emerald-600 dark:text-emerald-500/80 leading-relaxed font-medium">As a financial protection platform, we require your tax identity and national identification for secure transactions.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tax Identification (PAN)</label>
                    <div className="relative group">
                      <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="text"
                        value={formData.panNumber}
                        onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
                        className="input-standard input-icon-left h-12 uppercase"
                        placeholder="ABCDE1234F"
                        required
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium ml-1">Format: 5 Letters, 4 Digits, 1 Letter</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Aadhar Number</label>
                    <div className="relative group">
                      <FileCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="text"
                        maxLength={12}
                        value={formData.aadharNumber}
                        onChange={(e) => setFormData({ ...formData, aadharNumber: e.target.value.replace(/\D/g, '') })}
                        className="input-standard input-icon-left h-12"
                        placeholder="12-Digit Identity Number"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">On-Spot Identity Photo</label>
                    <CameraCapture onCapture={(img) => setFormData({ ...formData, idPhoto: img })} />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6 animate-slideInRight">
                <div className="bg-primary/5 border border-primary/10 p-4 rounded-xl flex items-start gap-4">
                  <Shield className="w-6 h-6 text-primary mt-1" />
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">Behavioral AI Profiling</h4>
                    <p className="text-[12px] text-slate-500 leading-relaxed font-medium">This information helps our AI distinguish between your normal habits and potential fraud.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Annual Income (INR) <span className="text-rose-500">*</span></label>
                    <div className="relative group">
                      <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="number"
                        value={formData.income}
                        onChange={(e) => setFormData({ ...formData, income: e.target.value })}
                        className="input-standard pl-10 h-12"
                        placeholder="e.g. 500000"
                        required
                        min="1"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Initial Deposit (Min ₹1,000) <span className="text-rose-500">*</span></label>
                    <div className="relative group">
                      <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                      <input
                        type="number"
                        value={formData.initialBalance}
                        onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
                        className="input-standard pl-10 h-12"
                        placeholder="e.g. 5000"
                        required
                        min="1000"
                      />
                    </div>
                    {formData.initialBalance > 0 && formData.initialBalance < 1000 && (
                      <p className="text-[10px] text-rose-500 font-bold ml-1 italic">Minimum ₹1,000 deposit required.</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Current Occupation</label>
                      <select
                        value={formData.occupation}
                        onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                        className="input-standard h-12"
                      >
                        {['Student', 'Self-Employed', 'Private Sector', 'Public Sector', 'Business', 'Unemployed', 'Retired', 'Freelancer', 'Other'].map(occ => (
                          <option key={occ} value={occ}>{occ}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Employer / Institute</label>
                      <input
                        type="text"
                        value={formData.employerName}
                        onChange={(e) => setFormData({ ...formData, employerName: e.target.value })}
                        className="input-standard h-12"
                        placeholder="e.g. Google / IIT"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Source of Funds</label>
                    <div className="grid grid-cols-3 gap-2">
                       {['Salary', 'Business Income', 'Savings'].map(source => (
                         <button
                           key={source}
                           type="button"
                           onClick={() => setFormData({ ...formData, sourceOfFunds: source })}
                           className={`h-11 rounded-xl border-2 font-bold text-[10px] uppercase transition-all ${formData.sourceOfFunds === source ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}
                         >
                           {source}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Spending Profile</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['low', 'medium', 'high'].map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setFormData({ ...formData, spendingProfile: p })}
                          className={`h-12 rounded-xl border-2 font-bold text-sm transition-all capitalize ${formData.spendingProfile === p ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-200'}`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 pt-2">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest ml-1">Account Tier / Type</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: 'savings', label: 'Personal (Savings)', desc: 'Standard usage' },
                        { id: 'business', label: 'Institutional (Business)', desc: 'For verified entities' }
                      ].map(type => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, accountType: type.id })}
                          className={`p-3 rounded-xl border-2 text-left transition-all ${formData.accountType === type.id ? 'border-primary bg-primary/5' : 'border-slate-100 dark:border-slate-800'}`}
                        >
                          <div className={`text-xs font-bold ${formData.accountType === type.id ? 'text-primary' : 'text-slate-600 dark:text-slate-300'}`}>{type.label}</div>
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">{type.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex-1 h-12 rounded-xl border-2 border-slate-100 dark:border-slate-800 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="flex-[2] h-12 rounded-xl bg-primary text-white font-bold hover:shadow-lg hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 group"
                >
                  Continue
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] h-12 rounded-xl bg-primary text-white font-bold hover:shadow-lg hover:shadow-primary/30 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <LoadingSpinner size="sm" /> : (
                    <>
                      Secure Sign Up
                      <ShieldCheck className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
            </>
          )}

          <div className="mt-8 text-center pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm text-slate-500 font-medium">
              By joining, you agree to our{' '}
              <a href="#" className="text-primary hover:underline">Financial Security Protocol</a>
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-slate-600 dark:text-slate-400 font-medium tracking-tight">
            Already an operative?{' '}
            <Link to="/login" className="text-primary font-bold hover:underline decoration-2 underline-offset-4 decoration-primary/30">
              Sign In to Terminal
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
