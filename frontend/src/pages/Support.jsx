import { useState } from 'react'
import Layout from '../components/Layout'
import { 
  Search, 
  Book, 
  MessageSquare, 
  Phone, 
  Mail, 
  ExternalLink,
  ChevronRight,
  ShieldQuestion,
  CreditCard,
  UserCheck,
  AlertOctagon
} from 'lucide-react'

const Support = () => {
  const [searchQuery, setSearchQuery] = useState('')

  const faqs = [
    {
      category: 'Security',
      icon: ShieldQuestion,
      questions: [
        { q: 'How does AI Fraud Detection work?', a: 'Our system analyzes transaction patterns, location, and behavior in real-time. If it detects an anomaly (like a high-value purchase from a new location), it flags it for verification or blocks it instantly.' },
        { q: 'Is my virtual card safe?', a: 'Yes! Your virtual card features dynamic CVV and a 10-year validity, protected by multi-factor authentication (MFA) and AI-driven behavioral monitoring.' }
      ]
    },
    {
      category: 'Account & KYC',
      icon: UserCheck,
      questions: [
        { q: 'How long does KYC verification take?', a: 'Standard KYC verification typically takes 24-48 business hours. You will receive a real-time notification once your documents are approved.' },
        { q: 'Can I change my daily transfer limit?', a: 'To protect your account, daily limits are set at ₹1,00,000. You can request a limit increase by providing additional identity verification.' }
      ]
    }
  ]

  const contactOptions = [
    { label: 'Chat with AI', sub: 'Available 24/7', icon: MessageSquare, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Email Support', sub: 'support@finshield.ai', icon: Mail, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Voice Support', sub: '1800-FIN-SHIELD', icon: Phone, color: 'text-blue-600', bg: 'bg-blue-50' }
  ]

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
        
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-indigo-600 rounded-[2rem] p-8 sm:p-12 text-white shadow-2xl shadow-indigo-500/20">
          <div className="relative z-10">
            <h1 className="text-3xl sm:text-4xl font-bold mb-4">How can we help you?</h1>
            <p className="text-indigo-100 mb-8 max-w-xl text-lg">Search our knowledge base or contact our AI-powered support team available 24/7.</p>
            
            <div className="relative max-w-2xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-400" />
              <input 
                type="text" 
                placeholder="Search for articles, guides, or security tips..."
                className="w-full bg-white text-slate-900 h-14 pl-12 pr-4 rounded-2xl focus:ring-4 focus:ring-white/20 border-none transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-400/20 rounded-full -ml-10 -mb-10 blur-2xl"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main FAQ Content */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <Book className="w-5 h-5 text-indigo-600" />
                Frequently Asked Questions
              </h3>
              
              <div className="space-y-4">
                {faqs.map((cat, idx) => (
                  <div key={idx} className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 ml-1">
                      <cat.icon className="w-3.5 h-3.5" />
                      {cat.category}
                    </h4>
                    {cat.questions.map((item, qIdx) => (
                      <div key={qIdx} className="card-premium group hover:border-indigo-200 transition-colors">
                        <div className="flex items-start justify-between cursor-pointer">
                          <h5 className="font-bold text-slate-800 dark:text-white pr-4">{item.q}</h5>
                          <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg group-hover:bg-indigo-50 transition-colors">
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                          </div>
                        </div>
                        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.a}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Links */}
            <section className="bg-slate-50 dark:bg-slate-900/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
               <div className="flex items-center justify-between mb-4">
                 <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Useful Resources</h4>
                 <button className="text-indigo-600 text-xs font-bold flex items-center gap-1 hover:underline">View All <ExternalLink className="w-3 h-3" /></button>
               </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                 <div className="p-3 bg-white dark:bg-slate-800 rounded-xl flex items-center gap-3 border border-slate-100 dark:border-slate-700">
                   <AlertOctagon className="w-4 h-4 text-rose-500" />
                   <span className="text-xs font-bold">Report a Security Bug</span>
                 </div>
                 <div className="p-3 bg-white dark:bg-slate-800 rounded-xl flex items-center gap-3 border border-slate-100 dark:border-slate-700">
                   <CreditCard className="w-4 h-4 text-indigo-500" />
                   <span className="text-xs font-bold">Card Upgrade Guide</span>
                 </div>
               </div>
            </section>
          </div>

          {/* Sidebar Contact */}
          <div className="space-y-6">
            <div className="card-premium h-fit">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Contact Support</h3>
              <div className="space-y-4">
                {contactOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer group">
                    <div className={`p-3 rounded-xl ${opt.bg} ${opt.color}`}>
                      <opt.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-none mb-1.5">{opt.label}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">{opt.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-8 p-4 bg-indigo-600 rounded-2xl text-white">
                <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-2">Live AI Status</p>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex -space-x-2">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-6 h-6 rounded-full border-2 border-indigo-600 bg-indigo-300 flex items-center justify-center">
                        <User className="w-3 h-3 text-indigo-800" />
                      </div>
                    ))}
                  </div>
                  <span className="text-[10px] font-bold">FinBot & 12 Experts Online</span>
                </div>
                <button className="w-full py-3 bg-white text-indigo-600 rounded-xl font-bold text-sm shadow-xl hover:bg-indigo-50 transition-all">Start Chat Now</button>
              </div>
            </div>

            {/* Support Message */}
            <div className="p-6 bg-slate-900 rounded-[2rem] text-white overflow-hidden relative">
               <ShieldQuestion className="absolute -right-4 -bottom-4 w-24 h-24 text-white/5 rotate-12" />
               <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2">Security Tip</p>
               <p className="text-sm font-medium leading-relaxed mb-0 relative z-10">
                 FinShield AI will never ask for your password or PIN via email or chat.
               </p>
            </div>
          </div>
          
        </div>
      </div>
    </Layout>
  )
}

const User = ({ className }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
)

export default Support
