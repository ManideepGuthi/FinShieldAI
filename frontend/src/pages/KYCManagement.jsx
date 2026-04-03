import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { CheckCircle, XCircle, User, FileText, Calendar, RefreshCw, AlertCircle, Search, Users, ShieldAlert, MapPin, Image as ImageIcon, Briefcase, Zap } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const KYCManagement = () => {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState(null)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [viewMode, setViewMode] = useState('pending') // 'pending' or 'verified'
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedUser, setSelectedUser] = useState(null)
    const [showModal, setShowModal] = useState(false)

    useEffect(() => {
        fetchUsers()
    }, [viewMode])

    const fetchUsers = async (search = searchQuery) => {
        setLoading(true)
        try {
            const response = await axios.get('/api/system/kyc/users', {
                params: { status: viewMode, search }
            })
            setUsers(response.data)
        } catch (error) {
            console.error('Error fetching KYC users:', error)
            // Fallback demo data if error
            if (viewMode === 'pending') {
                setUsers([
                    { _id: '1', name: 'John Doe', email: 'john@example.com', kycDetails: { governmentIdType: 'PAN', governmentIdNumber: 'ABCDE1234F' }, createdAt: new Date() },
                    { _id: '2', name: 'Sarah Chen', email: 'sarah@example.com', kycDetails: { governmentIdType: 'Aadhar', governmentIdNumber: '1234-5678-9012' }, createdAt: new Date() }
                ])
            } else {
                setUsers([])
            }
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = (e) => {
        e.preventDefault()
        fetchUsers(searchQuery)
    }

    const handleVerify = async (userId, status) => {
        const remarks = window.prompt(`Enter remarks for ${status}:`)
        if (remarks === null) return

        setProcessingId(userId)
        try {
            await axios.put(`/api/system/kyc/${userId}/verify`, { status, remarks })
            setMessage({ type: 'success', text: `Identity ${status === 'verified' ? 'approved' : 'rejected'} successfully` })
            fetchUsers()
            if (showModal) setShowModal(false)
        } catch (error) {
            setMessage({ type: 'error', text: 'Verification failed' })
        } finally {
            setProcessingId(null)
        }
    }

    const openDetails = (user) => {
        setSelectedUser(user)
        setShowModal(true)
    }

    const handleRevoke = async (userId) => {
        if (!window.confirm('Are you sure you want to revoke this user\'s KYC rights? They will need to be re-verified.')) return

        setProcessingId(userId)
        try {
            await axios.put(`/api/system/kyc/${userId}/revoke`)
            setMessage({ type: 'success', text: 'KYC rights revoked successfully' })
            fetchUsers()
        } catch (error) {
            setMessage({ type: 'error', text: 'Revocation failed' })
        } finally {
            setProcessingId(null)
        }
    }

    return (
        <Layout>
            <div className="max-w-6xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">KYC Management</h1>
                        <p className="text-slate-500 dark:text-slate-400">Review, validate or search user identity records</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex">
                            <button
                                onClick={() => setViewMode('pending')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'pending' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-500'}`}
                            >
                                Pending
                            </button>
                            <button
                                onClick={() => setViewMode('verified')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'verified' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-500'}`}
                            >
                                Verified
                            </button>
                            <button
                                onClick={() => setViewMode('rejected')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'rejected' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-500'}`}
                            >
                                Rejected
                            </button>
                        </div>
                        <button onClick={() => fetchUsers()} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                            <RefreshCw className={`w-5 h-5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                <div className="card-premium p-4">
                    <form onSubmit={handleSearch} className="flex gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by name, email or ID..."
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 transition-all"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="btn-premium px-6 py-2.5 text-sm font-bold">
                            Search
                        </button>
                    </form>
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
                    ) : users.length === 0 ? (
                        <div className="col-span-full card-premium py-20 text-center">
                            {viewMode === 'pending' ? (
                                <>
                                    <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4 opacity-20" />
                                    <p className="text-slate-500 font-medium tracking-tight">Zero pending verifications. Good job!</p>
                                </>
                            ) : viewMode === 'verified' ? (
                                <>
                                    <Users className="w-12 h-12 text-slate-500 mx-auto mb-4 opacity-20" />
                                    <p className="text-slate-500 font-medium tracking-tight">No verified users found matching your search.</p>
                                </>
                            ) : (
                                <>
                                    <XCircle className="w-12 h-12 text-rose-500 mx-auto mb-4 opacity-20" />
                                    <p className="text-slate-500 font-medium tracking-tight">No rejected users found matching your search.</p>
                                </>
                            )}
                        </div>
                    ) : (
                        users.map(user => (
                            <div key={user._id} className="card-premium group hover:border-primary/30 transition-all">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex gap-4">
                                        <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center">
                                            <User className="w-6 h-6 text-indigo-600" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{user.name}</h3>
                                                {viewMode === 'verified' && <CheckCircle className="w-4 h-4 text-emerald-500 fill-emerald-50" />}
                                            </div>
                                            <p className="text-xs text-slate-400 font-mono mb-1">ID: {user._id}</p>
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
                                    <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2 mt-2">
                                        <span className="text-xs font-semibold text-slate-500">Est. Annual Income</span>
                                        <span className="text-xs font-bold text-indigo-600">₹{(user.income || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500">Spending Profile</span>
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                            user.spendingProfile === 'high' ? 'bg-rose-100 text-rose-600' : 
                                            user.spendingProfile === 'medium' ? 'bg-amber-100 text-amber-600' : 
                                            'bg-emerald-100 text-emerald-600'
                                        }`}>
                                            {user.spendingProfile || 'medium'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2 mt-2">
                                        <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                            <Zap className="w-3 h-3 text-amber-500" /> AI Risk Score
                                        </span>
                                        <span className={`text-[11px] font-bold ${
                                            (user.kycRiskScore || 0) >= 70 ? 'text-rose-600' : 
                                            (user.kycRiskScore || 0) >= 40 ? 'text-amber-600' : 
                                            'text-emerald-600'
                                        }`}>
                                            {user.kycRiskScore || 0}%
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500">Occupation</span>
                                        <span className="text-xs font-bold text-slate-900 dark:text-white">{user.occupation || 'N/A'}</span>
                                    </div>
                                    {viewMode === 'verified' && user.kycDetails?.kycVerificationDate && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-slate-500">Verified On</span>
                                            <span className="text-xs font-bold text-emerald-600">{new Date(user.kycDetails.kycVerificationDate).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => openDetails(user)}
                                        className="flex-1 btn bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 flex items-center justify-center gap-2 text-sm font-bold h-11"
                                    >
                                        <FileText className="w-4 h-4" />
                                        Inspect Documents
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* KYC Details Modal */}
                {showModal && selectedUser && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-300">
                            <div className="p-8">
                                <div className="flex justify-between items-start mb-8">
                                    <div className="flex gap-6">
                                        <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center">
                                            <User className="w-10 h-10 text-primary" />
                                        </div>
                                        <div>
                                            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{selectedUser.name}</h2>
                                            <p className="text-slate-500 font-medium">{selectedUser.email}</p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                                    selectedUser.status === 'active' ? 'bg-emerald-100 text-emerald-600' :
                                                    selectedUser.status === 'pending_activation' ? 'bg-amber-100 text-amber-600' :
                                                    'bg-slate-100 text-slate-600'
                                                }`}>
                                                    {selectedUser.status?.replace('_', ' ')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => setShowModal(false)}
                                        className="p-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
                                    >
                                        <XCircle className="w-6 h-6 text-slate-500" />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* Left: Photos & IDs */}
                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">On-Spot Verification Photo</h4>
                                            <div className="aspect-video bg-slate-100 dark:bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 flex items-center justify-center group relative">
                                                {selectedUser.kycDetails?.idPhoto ? (
                                                    <img src={selectedUser.kycDetails.idPhoto} alt="Identity Photo" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-slate-400 flex flex-col items-center gap-2">
                                                        <ShieldAlert className="w-8 h-8 opacity-20" />
                                                        <span className="text-xs font-medium">No photo provided</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">PAN Number</p>
                                                <p className="text-sm font-mono font-bold text-slate-900 dark:text-white uppercase">{selectedUser.kycDetails?.panNumber || 'N/A'}</p>
                                            </div>
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Aadhar Number</p>
                                                <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">{selectedUser.kycDetails?.aadharNumber || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Personal & Financial Profile */}
                                    <div className="space-y-6">
                                        <div className="p-6 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
                                            <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-400 mb-4 flex items-center gap-2">
                                                <Users className="w-4 h-4" />
                                                Behavioral Profile
                                            </h4>
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-indigo-700/60 font-medium">Annual Income</span>
                                                    <span className="font-bold text-indigo-900 dark:text-indigo-300">₹{(selectedUser.income || 0).toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-indigo-700/60 font-medium">Spending Profile</span>
                                                    <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                                        {selectedUser.spendingProfile || 'Medium'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-indigo-700/60 font-medium">Initial Balance Requested</span>
                                                    <span className="font-bold text-emerald-600">₹{(selectedUser.initialBalance || 0).toLocaleString()}</span>
                                                </div>
                                                <div className="pt-3 border-t border-indigo-100 dark:border-indigo-900/30">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-widest flex items-center gap-2">
                                                            <Zap className="w-3 h-3" /> AI Verification Analysis
                                                        </span>
                                                        <span className={`text-xs font-black ${
                                                            (selectedUser.kycRiskScore || 0) >= 70 ? 'text-rose-600' : 
                                                            (selectedUser.kycRiskScore || 0) >= 40 ? 'text-amber-600' : 
                                                            'text-emerald-600'
                                                        }`}>
                                                            {selectedUser.kycRiskScore || 0}% RISK
                                                        </span>
                                                    </div>
                                                    <div className="p-3 bg-white/50 dark:bg-slate-900/50 rounded-xl border border-indigo-50 dark:border-indigo-900/20">
                                                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed italic">
                                                            {selectedUser.kycAnalysisNotes || 'Profile consistent with standard behavior.'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                                <Briefcase className="w-4 h-4 text-primary" />
                                                Professional Details
                                            </h4>
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs text-slate-500">Current Occupation</span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase">{selectedUser.occupation || 'N/A'}</span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs text-slate-500">Employer / Institute</span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">{selectedUser.employerName || 'N/A'}</span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs text-slate-500">Source of Funds</span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">{selectedUser.sourceOfFunds || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-primary" />
                                                Residential Address
                                            </h4>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">
                                                "{selectedUser.profile?.address || 'No address provided'}"
                                            </p>
                                            <p className="text-xs text-slate-400 mt-2 font-medium">
                                                {selectedUser.profile?.city}, {selectedUser.profile?.country || 'India'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions footer */}
                                <div className="mt-10 pt-8 border-t border-slate-100 dark:border-slate-800 flex gap-4">
                                    {selectedUser.kycDetails?.idVerificationStatus === 'pending' ? (
                                        <>
                                            <button
                                                onClick={() => handleVerify(selectedUser._id, 'rejected')}
                                                disabled={processingId === selectedUser._id}
                                                className="flex-1 btn bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-100 flex items-center justify-center gap-2 text-sm font-bold h-14"
                                            >
                                                {processingId === selectedUser._id ? <RefreshCw className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
                                                Decline & Reject
                                            </button>
                                            <button
                                                onClick={() => handleVerify(selectedUser._id, 'verified')}
                                                disabled={processingId === selectedUser._id}
                                                className="flex-[2] btn-premium bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 text-md font-bold h-14"
                                            >
                                                {processingId === selectedUser._id ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                                                Approve Verification
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => handleRevoke(selectedUser._id)}
                                            disabled={processingId === selectedUser._id}
                                            className="w-full btn bg-amber-50 hover:bg-amber-100 text-amber-600 border-amber-100 flex items-center justify-center gap-2 text-sm font-bold h-14"
                                        >
                                            <ShieldAlert className="w-5 h-5" />
                                            Revoke Current Verification Status
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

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
