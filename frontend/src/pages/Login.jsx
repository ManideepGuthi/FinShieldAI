import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Shield, Eye, EyeOff, ChevronRight } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import VerificationStatus from '../components/VerificationStatus'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showVerification, setShowVerification] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      if (err.response?.data?.status === 'pending') {
        setShowVerification(true)
      } else {
        setError(err.response?.data?.error || 'Login failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 font-sans">
      <div className="w-full max-w-md animate-fadeIn">
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2">
            <Shield className="w-8 h-8 text-primary" />
            <span className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">FinShield</span>
          </div>
          <p className="text-slate-500 mt-2 font-medium">Professional Financial Security</p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl p-8">
          {showVerification ? (
            <VerificationStatus type="login" />
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 text-center">Sign In</h2>

              {error && (
                <div className="mb-6 p-3 bg-rose-50 border border-rose-200 text-rose-600 rounded-lg text-sm font-medium flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-label mb-1.5 block">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-standard"
                    placeholder="email@example.com"
                    required
                  />
                </div>

                <div>
                  <label className="text-label mb-1.5 block">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-standard"
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? <LoadingSpinner size="sm" /> : (
                    <>
                      <span>Sign In</span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-8 text-center pt-6 border-t border-slate-100 dark:border-slate-800">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-primary font-bold hover:underline">
                    Register here
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>

        {/* Guest Credentials */}
        <div className="mt-8 grid grid-cols-1 gap-2">
          {[
            { role: 'Admin', email: 'admin@finshield.com', pass: 'admin123' },
            { role: 'User', email: 'user@finshield.com', pass: 'user123' }
          ].map((cred, i) => (
            <div key={i} className="text-[11px] p-2.5 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <div>
                <span className="font-bold text-slate-900 dark:text-white">{cred.role}:</span>
                <span className="ml-2 text-slate-500">{cred.email}</span>
              </div>
              <span className="text-slate-400">pass: {cred.pass}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Login
