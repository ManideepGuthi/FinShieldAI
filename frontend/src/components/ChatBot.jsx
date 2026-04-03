import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { MessageCircle, X, Send, User, Bot, HelpCircle, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ChatBot = () => {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [chatHistory, setChatHistory] = useState([
    { role: 'assistant', content: `Hello ${user?.name || 'there'}! I am FinShield AI Assistant. How can I help you today?` }
  ])
  const [isTyping, setIsTyping] = useState(false)
  const chatEndRef = useRef(null)

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [chatHistory])

  const handleSend = async (msg = message) => {
    if (!msg.trim()) return
    const userMsg = { role: 'user', content: msg }
    setChatHistory(prev => [...prev, userMsg])
    setMessage('')
    setIsTyping(true)

    try {
      const response = await axios.post('http://localhost:5001/chat', {
        message: msg,
        user_name: user?.name
      })
      
      if (response.data.success) {
        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
          content: response.data.reply,
          options: response.data.options 
        }])
      }
    } catch (error) {
      console.error('Chat AI Error:', error)
      setChatHistory(prev => [...prev, { role: 'assistant', content: "I'm having some trouble connecting right now. Please try again later." }])
    } finally {
      setIsTyping(false)
    }
  }

  const handleOptionClick = (val) => {
    handleSend(val)
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="w-80 sm:w-96 h-[480px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300 border border-slate-100 dark:border-slate-800 mb-4">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm tracking-tight leading-none mb-1 text-white">FinShield Support</h4>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-100">AI Support Online</span>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-indigo-50" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950/40 custom-scrollbar">
            {chatHistory.map((chat, i) => (
              <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  chat.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700'
                }`}>
                  {chat.content}
                  {chat.options && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chat.options.map((opt, j) => (
                        <button
                          key={j}
                          onClick={() => handleOptionClick(opt.value)}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded-lg border border-indigo-100 dark:border-indigo-800 hover:bg-indigo-100 transition-colors"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-700">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800"
          >
            <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-1.5 flex items-center gap-2 border border-slate-100 dark:border-slate-700 shadow-inner">
              <input 
                type="text" 
                placeholder="Ask your assistant..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-2 text-slate-900 dark:text-white"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button 
                type="submit"
                disabled={!message.trim()}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/25 transition-all active:scale-90 group relative"
      >
        {isOpen ? <X className="w-6 h-6 animate-in zoom-in" /> : <MessageCircle className="w-6 h-6 animate-in zoom-in group-hover:rotate-12 transition-transform" />}
        {!isOpen && (
           <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></div>
        )}
      </button>
    </div>
  )
}

export default ChatBot
