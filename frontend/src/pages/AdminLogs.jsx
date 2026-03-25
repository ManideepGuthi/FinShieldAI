import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { FileText, Search, RefreshCw, Calendar, Shield } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const AdminLogs = () => {
    const [logs, setLogs] = useState([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterAction, setFilterAction] = useState('all')

    useEffect(() => {
        setPage(1)
        fetchLogs()
    }, [filterAction])

    useEffect(() => {
        fetchLogs()
    }, [page])

    const fetchLogs = async () => {
        setLoading(true)
        try {
            const params = {
                page,
                action: filterAction,
                targetId: searchTerm
            }
            const response = await axios.get('/api/system/logs', { params })
            setLogs(response.data.logs)
            setTotalPages(response.data.totalPages)
        } catch (error) {
            console.error('Error fetching logs:', error)
            setLogs([])
        } finally {
            setLoading(false)
        }
    }

    const getActionColor = (action) => {
        if (action.includes('DELETED') || action.includes('REJECTED') || action.includes('REVOKED') || action.includes('LOCKED')) return 'text-rose-500 bg-rose-50 dark:bg-rose-900/20'
        if (action.includes('RESET') || action.includes('RE_SUBMISSION')) return 'text-amber-500 bg-amber-50 dark:bg-amber-900/20'
        if (action.includes('CREATED') || action.includes('VERIFIED') || action.includes('UNLOCKED')) return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
        return 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
    }

    const logActions = [
        { value: 'all', label: 'All Actions' },
        { value: 'USER_CREATED', label: 'User Created' },
        { value: 'USER_STATUS_CHANGED', label: 'Status Changes' },
        { value: 'KYC_VERIFIED', label: 'KYC Verified' },
        { value: 'KYC_REJECTED', label: 'KYC Rejected' },
        { value: 'KYC_REVOKED', label: 'KYC Revoked' },
        { value: 'PIN_RESET', label: 'PIN Resets' },
        { value: 'USER_LOCKED', label: 'Account Locks' },
        { value: 'USER_UNLOCKED', label: 'Account Unlocks' },
        { value: 'SYSTEM_CONFIG_UPDATED', label: 'System Config' }
    ]

    return (
        <Layout>
            <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Logs</h1>
                        <p className="text-slate-500 dark:text-slate-400">Track all administrative actions across the platform</p>
                    </div>
                    <button onClick={() => { setPage(1); fetchLogs(); }} className="btn-premium flex items-center justify-center gap-2 h-11 px-6">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh Logs
                    </button>
                </div>

                <div className="card-premium p-0 flex flex-col min-h-[600px]">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center gap-4 bg-slate-50/50 dark:bg-slate-900/50">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Filter by Target ID..."
                                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && fetchLogs()}
                            />
                        </div>
                        <select
                            className="w-full md:w-56 h-10 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                            value={filterAction}
                            onChange={(e) => setFilterAction(e.target.value)}
                        >
                            {logActions.map(action => (
                                <option key={action.value} value={action.value}>{action.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex-1 overflow-auto">
                        {loading ? (
                            <div className="flex items-center justify-center py-40">
                                <LoadingSpinner />
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-40 text-slate-500">
                                <FileText className="w-12 h-12 mb-4 opacity-20" />
                                <p className="font-medium">No audit logs found</p>
                            </div>
                        ) : (
                            <div className="min-w-[800px]">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-slate-50 dark:bg-slate-900/80 sticky top-0 z-10">
                                        <tr>
                                            <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 dark:border-slate-800">Admin</th>
                                            <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 dark:border-slate-800">Action</th>
                                            <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 dark:border-slate-800">Target</th>
                                            <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 dark:border-slate-800">Details</th>
                                            <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 dark:border-slate-800">Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {logs.map(log => (
                                            <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                                                            <Shield className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-bold text-slate-900 dark:text-white">{log.adminId?.name || 'System'}</span>
                                                            <span className="text-[10px] text-slate-500 truncate max-w-[120px]">{log.adminId?.email || 'automated@finshield.com'}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider ${getActionColor(log.action)}`}>
                                                        {log.action.replace(/_/g, ' ')}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{log.targetModel || 'N/A'}</span>
                                                        <span className="text-[10px] text-slate-400 font-mono tracking-tighter" title={log.targetId}>{log.targetId ? `ID: ...${log.targetId.slice(-8)}` : 'Auto'}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 max-w-[250px]">
                                                    <div className="bg-slate-50 dark:bg-slate-900/40 p-2 rounded-lg border border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-slate-800 transition-colors">
                                                        <p className="text-[10px] text-slate-600 dark:text-slate-400 overflow-hidden text-ellipsis line-clamp-2">
                                                            {Object.entries(log.details || {}).map(([k, v]) => `${k}: ${typeof v === 'object' ? '...' : v}`).join(', ') || 'No extra data'}
                                                        </p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs text-slate-900 dark:text-white font-bold whitespace-nowrap">
                                                            {new Date(log.createdAt).toLocaleDateString()}
                                                        </span>
                                                        <span className="text-[10px] text-slate-500 font-medium">
                                                            {new Date(log.createdAt).toLocaleTimeString()}
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 rounded-b-3xl">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Page {page} of {totalPages}</p>
                        <div className="flex gap-3">
                            <button
                                disabled={page === 1}
                                onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className="h-9 px-4 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                Previous
                            </button>
                            <button
                                disabled={page === totalPages}
                                onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className="h-9 px-4 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}

export default AdminLogs
