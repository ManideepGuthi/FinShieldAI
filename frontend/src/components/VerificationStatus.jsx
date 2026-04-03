import { useEffect, useState } from 'react'
import { Shield, ShieldCheck, Cpu, Database, Search, FileCheck, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const VerificationStatus = ({ type = 'registration' }) => {
  const [step, setStep] = useState(0)
  const navigate = useNavigate()

  const steps = [
    { label: 'Initializing AI Security Layer', icon: Cpu },
    { label: 'Encrypting Identity Assets', icon: Database },
    { label: 'Simulating Pattern Analysis', icon: Search },
    { label: 'Submitting Identity to Analysts', icon: FileCheck },
    { label: 'Awaiting Final Approval', icon: ShieldCheck }
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setStep(prev => {
        if (prev < steps.length - 1) return prev + 1
        return prev
      })
    }, 1500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-500">
      {/* Premium Shield Animation */}
      <div className="relative mb-12">
        <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="relative w-28 h-28 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800">
          <Shield className="w-14 h-14 text-primary animate-bounce-slow" />
          
          {/* Scanning Line */}
          <div className="absolute inset-0 overflow-hidden rounded-3xl">
            <div className="w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent absolute top-0 left-0 animate-scan shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]"></div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
        {type === 'registration' ? 'Registration Successful' : 'Account Under Review'}
      </h2>
      <p className="text-slate-500 dark:text-slate-400 font-medium mb-8 max-w-sm mx-auto leading-relaxed">
        Your account is currently undergoing an automated security audit to ensure FinShield integrity.
      </p>

      {/* Progress Steps */}
      <div className="w-full max-w-xs space-y-4 mb-10">
        {steps.map((s, i) => (
          <div 
            key={i} 
            className={`flex items-center gap-3 transition-all duration-500 ${i <= step ? 'opacity-100 translate-x-0' : 'opacity-20 translate-x-4'}`}
          >
             <div className={`p-2 rounded-lg ${i < step ? 'bg-emerald-500/10 text-emerald-500' : i === step ? 'bg-primary/10 text-primary animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                {i < step ? <ShieldCheck className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
             </div>
             <span className={`text-xs font-bold uppercase tracking-wider ${i === step ? 'text-primary' : 'text-slate-400'}`}>
               {s.label}
             </span>
          </div>
        ))}
      </div>

      <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 w-full mb-8">
        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-loose">
          Verification usually completes within <span className="text-primary italic">2-4 Hours</span>. <br /> You will be notified via email once your terminal is live.
        </p>
      </div>

      <button 
        onClick={() => navigate('/login')}
        className="group flex items-center gap-2 text-primary font-black text-sm uppercase tracking-widest hover:gap-4 transition-all"
      >
        Return to Login <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  )
}

export default VerificationStatus
