import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Shield, Eye, EyeOff, ChevronRight, Lock, Globe, ShieldCheck } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import VerificationStatus from '../components/VerificationStatus'
import { motion } from 'framer-motion'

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
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 font-sans overflow-hidden">
      {/* Left Side: Hero & Intro */}
      <motion.div 
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="hidden md:flex md:w-1/2 bg-mesh relative flex-col justify-center px-12 lg:px-20 text-white overflow-hidden"
      >
        {/* Abstract background elements */}
        <div className="absolute top-0 left-0 w-full h-full opacity-30">
          <div className="absolute top-[10%] left-[10%] w-64 h-64 bg-primary-light rounded-full blur-[100px] animate-pulse"></div>
          <div className="absolute bottom-[10%] right-[10%] w-80 h-80 bg-rose-500 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="relative z-10">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="flex items-center gap-3 mb-8"
          >
            <div className="p-3 bg-white/10 glass-panel rounded-2xl">
              <Shield className="w-10 h-10 text-white" />
            </div>
            <span className="text-4xl font-bold tracking-tight">FinShieldAI</span>
          </motion.div>

          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="text-5xl lg:text-6xl font-extrabold leading-tight mb-6"
          >
            Secure Your <br />
            <span className="text-gradient">Financial Future</span>
          </motion.h1>

          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="text-lg text-slate-300 max-w-md leading-relaxed mb-10"
          >
            Experience the next generation of banking security. Our AI-driven platform monitors every transaction, detects fraud in real-time, and provides enterprise-grade protection for your assets.
          </motion.p>

          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.5 }}
            className="grid grid-cols-2 gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                <Lock className="w-5 h-5 text-primary-light" />
              </div>
              <span className="text-sm font-medium text-slate-200">Advanced KYC</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="text-sm font-medium text-slate-200">Fraud Detection</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                <Globe className="w-5 h-5 text-amber-400" />
              </div>
              <span className="text-sm font-medium text-slate-200">Global Access</span>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Right Side: Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12 bg-white dark:bg-slate-950">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="md:hidden flex flex-col items-center mb-10">
            <Shield className="w-12 h-12 text-primary mb-2" />
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">FinShieldAI</h2>
          </div>

          <div className="mb-10 text-center md:text-left">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 text-shadow-premium">Welcome Back</h2>
            <p className="text-slate-500 font-medium">Sign in to access your secure dashboard.</p>
          </div>

          {showVerification ? (
            <VerificationStatus type="login" />
          ) : (
            <div className="space-y-6">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-medium flex items-center gap-3"
                >
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></div>
                  {error}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="text-label mb-2 block ml-1 text-slate-500 dark:text-slate-400">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-standard py-3.5 px-5 bg-slate-50 border-slate-200 focus:bg-white dark:bg-slate-900 hover:border-slate-300 transition-all shadow-sm"
                    placeholder="name@company.com"
                    required
                  />
                </div>

                <div>
                  <label className="text-label mb-2 block ml-1 text-slate-500 dark:text-slate-400">Password</label>
                  <div className="relative group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-standard py-3.5 px-5 bg-slate-50 border-slate-200 focus:bg-white dark:bg-slate-900 hover:border-slate-300 transition-all shadow-sm"
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <div className="flex justify-end mt-2">
                    <button type="button" className="text-xs font-semibold text-primary hover:underline">Forgot password?</button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary py-4 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-primary/20 hover:shadow-primary/40 text-lg group overflow-hidden relative"
                >
                  <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
                  {loading ? <LoadingSpinner size="sm" /> : (
                    <>
                      <span>Sign In</span>
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-10 text-center pt-8 border-t border-slate-100 dark:border-slate-800">
                <p className="text-slate-600 dark:text-slate-400">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-primary font-bold hover:text-primary-dark transition-colors relative inline-block group">
                    Register for Free
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300"></span>
                  </Link>
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

export default Login
