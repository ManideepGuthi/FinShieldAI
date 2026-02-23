import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { CheckCircle, XCircle, User, FileText, Calendar, RefreshCw, AlertCircle } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const KYCManagement = () => {
    const [pendingUsers, setPendingUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState(null)
    const [message, setMessage] = useState({ type: '', text: '' })

    useEffect(() => {
        fetchPendingKYC()
    }, [])

    const fetchPendingKYC = async () => {
        setLoading(true)
        try {
            const response = await axios.get('/api/system/kyc/pending')
            setPendingUsers(response.data)
        } catch (error) {
            console.error('Error fetching KYC:', error)
            // Fallback demo data
            setPendingUsers([
                { _id: '1', name: 'John Doe', email: 'john@example.com', kycDetails: { governmentIdType: 'PAN', governmentIdNumber: 'ABCDE1234F' }, createdAt: new Date() },
                { _id: '2', name: 'Sarah Chen', email: 'sarah@example.com', kycDetails: { governmentIdType: 'Aadhar', governmentIdNumber: '1234-5678-9012' }, createdAt: new Date() }
            ])
        } finally {
            setLoading(false)
        }
    }

    const handleVerify = async (userId, status) => {
        const remarks = window.prompt(`Enter remarks for ${status}:`)
        if (remarks === null) return

        setProcessingId(userId)
        try {
            await axios.put(`/api/system/kyc/${userId}/verify`, { status, remarks })
            setMessage({ type: 'success', text: `Identity ${status === 'verified' ? 'approved' : 'rejected'} successfully` })
            fetchPendingKYC()
        } catch (error) {
            setMessage({ type: 'error', text: 'Verification failed' })
        } finally {
            setProcessingId(null)
        }
    }

    return (
        <Layout>
            <div className="max-w-6xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">KYC Verification Queue</h1>
                        <p className="text-slate-500 dark:text-slate-400">Review and validate user identity documents</p>
                    </div>
                    <button onClick={fetchPendingKYC} className="btn btn-secondary flex items-center gap-2">
                        <RefreshCw className="w-4 h-4" />
                        Sync Queue
                    </button>
                </div>

                {message.text && (
                    <div className={`p-4 rounded-xl flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                        <p className="text-sm font-medium">{message.text}</p>
                        <button onClick={() => setMessage({ type: '', text: '' })}>✕</button>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {loading ? (
                        <div className="col-span-full py-20 flex justify-center"><LoadingSpinner /></div>
                    ) : pendingUsers.length === 0 ? (
                        <div className="col-span-full card-premium py-20 text-center">
                            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4 opacity-20" />
                            <p className="text-slate-500 font-medium tracking-tight">Zero pending verifications. Good job!</p>
                        </div>
                    ) : (
                        pendingUsers.map(user => (
                            <div key={user._id} className="card-premium group hover:border-primary/30 transition-all">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex gap-4">
                                        <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center">
                                            <User className="w-6 h-6 text-indigo-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{user.name}</h3>
                                            <p className="text-sm text-slate-500">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            Joined {new Date(user.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 mb-6 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500">Document Type</span>
                                        <span className="text-xs font-bold text-slate-900 dark:text-white">{user.kycDetails?.governmentIdType || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500">Identity Number</span>
                                        <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tracking-widest">{user.kycDetails?.governmentIdNumber || 'PENDING_INPUT'}</span>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => handleVerify(user._id, 'rejected')}
                                        disabled={processingId === user._id}
                                        className="flex-1 btn bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-100 flex items-center justify-center gap-2 text-sm font-bold h-11"
                                    >
                                        <XCircle className="w-4 h-4" />
                                        Reject
                                    </button>
                                    <button
                                        onClick={() => handleVerify(user._id, 'verified')}
                                        disabled={processingId === user._id}
                                        className="flex-1 btn-premium bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 text-sm font-bold h-11"
                                    >
                                        {processingId === user._id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                        Verify Identity
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="card-premium border-amber-100 bg-amber-50/20">
                    <div className="flex gap-4">
                        <AlertCircle className="w-6 h-6 text-amber-500 shrink-0" />
                        <div>
                            <h4 className="text-sm font-bold text-amber-900">Security Warning</h4>
                            <p className="text-xs text-amber-700 mt-1">
                                Only approve verifications if the government ID matches the user's name exactly.
                                Incorrect verification can lead to platform misuse.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}

export default KYCManagement
