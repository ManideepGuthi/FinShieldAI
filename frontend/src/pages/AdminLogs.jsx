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

    useEffect(() => {
        fetchLogs()
    }, [page])

    const fetchLogs = async () => {
        setLoading(true)
        try {
            const response = await axios.get(`/api/system/logs?page=${page}`)
            setLogs(response.data.logs)
            setTotalPages(response.data.totalPages)
        } catch (error) {
            console.error('Error fetching logs:', error)
            // Demo data if API fails
            setLogs([
                { _id: 'LOG001', adminId: { name: 'Admin' }, action: 'USER_SUSPENDED', targetId: 'USR123', targetModel: 'User', details: { reason: 'Suspicious activity' }, createdAt: new Date() },
                { _id: 'LOG002', adminId: { name: 'Admin' }, action: 'PIN_RESET', targetId: 'USR456', targetModel: 'User', details: {}, createdAt: new Date() }
            ])
        } finally {
            setLoading(false)
        }
    }

    const getActionColor = (action) => {
        if (action.includes('DELETED') || action.includes('SUSPENDED')) return 'text-rose-500'
        if (action.includes('RESET')) return 'text-amber-500'
        if (action.includes('CREATED')) return 'text-emerald-500'
        return 'text-indigo-500'
    }

    return (
        <Layout>
            <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Logs</h1>
                        <p className="text-slate-500 dark:text-slate-400">Track all administrative actions across the platform</p>
                    </div>
                    <button onClick={fetchLogs} className="btn btn-secondary flex items-center gap-2">
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                    </button>
                </div>

                <div className="card-premium h-[600px] flex flex-col">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search logs..."
                                className="input pl-10 h-10 text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <select className="input w-40 h-10 text-sm">
                            <option value="all">All Actions</option>
                            <option value="USER_STATUS_CHANGED">Status Changes</option>
                            <option value="PIN_RESET">PIN Resets</option>
                        </select>
                    </div>

                    <div className="flex-1 overflow-auto">
                        {loading ? (
                            <div className="flex items-center justify-center h-full">
                                <LoadingSpinner />
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse">
                                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Admin</th>
                                        <th className="px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Action</th>
                                        <th className="px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Target</th>
                                        <th className="px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Details</th>
                                        <th className="px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Timestamp</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {logs.map(log => (
                                        <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                                        <Shield className="w-3.5 h-3.5 text-slate-500" />
                                                    </div>
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{log.adminId?.name || 'System'}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`text-xs font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 ${getActionColor(log.action)}`}>
                                                    {log.action.replace(/_/g, ' ')}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-xs text-slate-500 font-mono">{log.targetId ? `${log.targetModel}: ${log.targetId.slice(-6)}` : 'N/A'}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <pre className="text-[10px] text-slate-500 max-w-[200px] truncate">
                                                    {JSON.stringify(log.details)}
                                                </pre>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                                                        {new Date(log.createdAt).toLocaleDateString()}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500">
                                                        {new Date(log.createdAt).toLocaleTimeString()}
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <p className="text-xs text-slate-500">Showing page {page} of {totalPages}</p>
                        <div className="flex gap-2">
                            <button
                                disabled={page === 1}
                                onClick={() => setPage(p => p - 1)}
                                className="btn btn-secondary h-8 px-3 text-xs"
                            >
                                Previous
                            </button>
                            <button
                                disabled={page === totalPages}
                                onClick={() => setPage(p => p + 1)}
                                className="btn btn-secondary h-8 px-3 text-xs"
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
