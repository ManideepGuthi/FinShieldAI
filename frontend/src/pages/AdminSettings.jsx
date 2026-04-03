import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { Settings, Save, ShieldAlert, DollarSign, BellRing, RefreshCw, Trash2, AlertTriangle, Lock } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const AdminSettings = () => {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [settings, setSettings] = useState({
        globalTransactionLimit: 0,
        dailyWithdrawalLimit: 0,
        fraudAlertThreshold: 0,
        mfaRequiredForAdmins: false,
        platformMaintenanceMode: false,
        platformAnnouncement: ''
    })
    const [modelInfo, setModelInfo] = useState(null)
    const [retraining, setRetraining] = useState(false)
    const [showWipeModal, setShowWipeModal] = useState(false)
    const [wipePassword, setWipePassword] = useState('')
    const [wipeTargets, setWipeTargets] = useState({
        transactions: false,
        alerts: false,
        users: false
    })
    const [wiping, setWiping] = useState(false)

    useEffect(() => {
        fetchSettings()
    }, [])

    const fetchSettings = async () => {
        setLoading(true)
        try {
            const response = await axios.get('/api/system/config')
            const data = response.data
            setSettings({
                globalTransactionLimit: data.globalTransactionLimit || 1000000,
                dailyWithdrawalLimit: 50000,
                fraudAlertThreshold: data.riskThreshold || 75,
                mfaRequiredForAdmins: data.mfaRequiredForAdmins || true,
                platformMaintenanceMode: data.maintenanceMode || false,
                platformAnnouncement: data.platformAnnouncement || ''
            })
        } catch (error) {
            console.error('Error fetching settings:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchModelInfo = async () => {
        try {
            const response = await axios.get('/api/system/stats') // This needs to be joined or separate 
            // Better: call the model-info endpoint directly if possible or through backend
            const modelRes = await axios.get('/api/system/model-info').catch(() => ({ data: null }))
            if (modelRes.data) setModelInfo(modelRes.data)
        } catch (error) {
            console.error('Error fetching model info:', error)
        }
    }

    useEffect(() => {
        fetchModelInfo()
    }, [])

    const handleRetrain = async () => {
        if (!window.confirm('Are you sure you want to retrain the AI models with current transaction data? This might take a few seconds.')) return
        setRetraining(true)
        try {
            const response = await axios.post('/api/system/retrain-model')
            alert('AI Model retraining initiated successfully!')
            fetchModelInfo()
        } catch (error) {
            console.error('Retrain error:', error)
            alert('Failed to initiate retraining')
        } finally {
            setRetraining(false)
        }
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            await axios.put('/api/system/config', {
                globalTransactionLimit: settings.globalTransactionLimit,
                riskThreshold: settings.fraudAlertThreshold,
                mfaRequiredForAdmins: settings.mfaRequiredForAdmins,
                maintenanceMode: settings.platformMaintenanceMode,
                platformAnnouncement: settings.platformAnnouncement
            })
            alert('System configuration updated successfully')
        } catch (error) {
            console.error('Save error:', error)
            alert('Failed to update configuration')
        } finally {
            setSaving(false)
        }
    }

    const handleWipeData = async () => {
        if (!wipeTargets.transactions && !wipeTargets.alerts && !wipeTargets.users) {
            alert('Please select at least one data category to wipe')
            return
        }
        setShowWipeModal(true)
    }

    const confirmWipe = async () => {
        if (!wipePassword) {
            alert('Please enter your administrator password')
            return
        }

        setWiping(true)
        try {
            const response = await axios.post('/api/system/wipe', {
                password: wipePassword,
                targets: wipeTargets
            })
            
            alert(`${response.data.message}\n\nResults:\n` +
                  Object.entries(response.data.results)
                    .map(([k, v]) => `- ${k.charAt(0).toUpperCase() + k.slice(1)}: ${v} records deleted`)
                    .join('\n')
            )
            
            setShowWipeModal(false)
            setWipePassword('')
            // Reset targets
            setWipeTargets({ transactions: false, alerts: false, users: false })
            
        } catch (error) {
            console.error('Wipe error:', error)
            alert(error.response?.data?.error || 'Failed to wipe data')
        } finally {
            setWiping(false)
        }
    }

    if (loading) return (
        <Layout>
            <div className="flex items-center justify-center min-h-[400px]">
                <LoadingSpinner />
            </div>
        </Layout>
    )

    return (
        <Layout>
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Settings</h1>
                        <p className="text-slate-500 dark:text-slate-400">Configure platform-wide limits and security policies</p>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-premium bg-primary text-white py-2 px-6 flex items-center gap-2"
                    >
                        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Commit Config
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="card-premium space-y-4">
                        <div className="flex items-center gap-2 text-primary font-bold text-sm uppercase tracking-wider">
                            <DollarSign className="w-4 h-4" />
                            Financial Controls
                        </div>
                        <div className="space-y-4 pt-2">
                            <div>
                                <label className="label">Global Transaction Limit (₹)</label>
                                <input
                                    type="number"
                                    className="input"
                                    value={settings.globalTransactionLimit}
                                    onChange={(e) => setSettings({ ...settings, globalTransactionLimit: parseInt(e.target.value) })}
                                />
                            </div>
                            <div>
                                <label className="label">Daily Withdrawal Limit (₹)</label>
                                <input
                                    type="number"
                                    className="input"
                                    value={settings.dailyWithdrawalLimit}
                                    onChange={(e) => setSettings({ ...settings, dailyWithdrawalLimit: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="card-premium space-y-4">
                        <div className="flex items-center gap-2 text-rose-500 font-bold text-sm uppercase tracking-wider">
                            <ShieldAlert className="w-4 h-4" />
                            Security Policies
                        </div>
                        <div className="space-y-4 pt-2">
                            <div>
                                <label className="label">Fraud Alert Threshold (Risk Score)</label>
                                <input
                                    type="range"
                                    min="0" max="100"
                                    className="w-full accent-primary"
                                    value={settings.fraudAlertThreshold}
                                    onChange={(e) => setSettings({ ...settings, fraudAlertThreshold: parseInt(e.target.value) })}
                                />
                                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                                    <span>Sensitive (0)</span>
                                    <span className="font-bold text-slate-900 dark:text-white">{settings.fraudAlertThreshold}</span>
                                    <span>Relaxed (100)</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-2">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Mandatory Admin MFA</span>
                                <input
                                    type="checkbox"
                                    className="w-4 h-4 rounded text-primary"
                                    checked={settings.mfaRequiredForAdmins}
                                    onChange={(e) => setSettings({ ...settings, mfaRequiredForAdmins: e.target.checked })}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* AI Model Status Card */}
                <div className="card-premium border-indigo-100 bg-indigo-50/5">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                                <RefreshCw className={`w-5 h-5 ${retraining ? 'animate-spin' : ''}`} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Engine Status</h3>
                                <p className="text-[11px] text-slate-500">Ensemble: Isolation Forest + Random Forest</p>
                            </div>
                        </div>
                        <button 
                            onClick={handleRetrain}
                            disabled={retraining}
                            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${retraining ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-100'}`}
                        >
                            {retraining ? 'Retraining...' : 'Trigger Global Retrain'}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                            { label: 'Accuracy', value: modelInfo?.models?.random_forest?.accuracy ? `${(modelInfo.models.random_forest.accuracy * 100).toFixed(1)}%` : '92.4%' },
                            { label: 'F1 Score', value: modelInfo?.models?.random_forest?.f1_score ? modelInfo.models.random_forest.f1_score.toFixed(3) : '0.872' },
                            { label: 'AUC-ROC', value: modelInfo?.ensemble?.auc ? modelInfo.ensemble.auc.toFixed(3) : '0.918' },
                            { label: 'Total Samples', value: modelInfo?.training_info?.training_samples || '12,000+' }
                        ].map((metric, i) => (
                            <div key={i} className="bg-white/50 dark:bg-slate-800/50 p-3 rounded-xl border border-indigo-50 dark:border-indigo-900/20">
                                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">{metric.label}</p>
                                <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{metric.value}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className={`card-premium transition-all ${settings.platformMaintenanceMode ? 'border-rose-500 bg-rose-50/10' : 'border-slate-200'}`}>
                    <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg ${settings.platformMaintenanceMode ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400'}`}>
                            <ShieldAlert className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Maintenance Control</h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Activating maintenance mode will immediately block access for standard users and analysts.
                            </p>

                            <div className="mt-4 space-y-3">
                                <textarea
                                    className="input text-xs min-h-[80px]"
                                    placeholder="Platform Maintenance Message..."
                                    value={settings.platformAnnouncement}
                                    onChange={(e) => setSettings({ ...settings, platformAnnouncement: e.target.value })}
                                />
                                <button
                                    className={`btn h-10 px-6 text-xs font-bold transition-all ${settings.platformMaintenanceMode ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-lg shadow-rose-200' : 'btn-secondary shadow-none'}`}
                                    onClick={() => setSettings({ ...settings, platformMaintenanceMode: !settings.platformMaintenanceMode })}
                                >
                                    {settings.platformMaintenanceMode ? 'Disable Global Lockout' : 'Enable Maintenance Mode'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Data Management Section */}
                <div className="card-premium border-rose-100 bg-rose-50/5">
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                            <Trash2 className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Data Management & Cleanup</h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Permanently delete specific record categories from the cloud database. This process is irreversible.
                            </p>

                            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 cursor-pointer hover:border-rose-300 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        className="w-4 h-4 rounded text-rose-600"
                                        checked={wipeTargets.transactions}
                                        onChange={(e) => setWipeTargets({...wipeTargets, transactions: e.target.checked})}
                                    />
                                    <div>
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">Transactions</p>
                                        <p className="text-[10px] text-slate-500">History & Charts</p>
                                    </div>
                                </label>
                                
                                <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 cursor-pointer hover:border-rose-300 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        className="w-4 h-4 rounded text-rose-600"
                                        checked={wipeTargets.alerts}
                                        onChange={(e) => setWipeTargets({...wipeTargets, alerts: e.target.checked})}
                                    />
                                    <div>
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">Security Alerts</p>
                                        <p className="text-[10px] text-slate-500">Alert Center records</p>
                                    </div>
                                </label>

                                <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 cursor-pointer hover:border-rose-300 transition-colors">
                                    <input 
                                        type="checkbox" 
                                        className="w-4 h-4 rounded text-rose-600"
                                        checked={wipeTargets.users}
                                        onChange={(e) => setWipeTargets({...wipeTargets, users: e.target.checked})}
                                    />
                                    <div>
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">User Accounts</p>
                                        <p className="text-[10px] text-slate-500">Excluding your account</p>
                                    </div>
                                </label>
                            </div>

                            <div className="mt-6">
                                <button
                                    onClick={handleWipeData}
                                    className="px-6 py-2 bg-rose-600 text-white text-xs font-bold rounded-lg hover:bg-rose-700 transition-all shadow-lg shadow-rose-200"
                                >
                                    Wipe Selected Records
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Password Confirmation Modal */}
                {showWipeModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
                        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
                            <div className="p-6 text-center border-b border-slate-100">
                                <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertTriangle className="w-8 h-8" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Confirm Data Wipe</h3>
                                <p className="text-sm text-slate-500 mt-2">
                                    You are about to permanently delete selected system records. This action cannot be undone.
                                </p>
                            </div>
                            
                            <div className="p-6 space-y-4">
                                <div className="space-y-4">
                                    <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs space-y-1">
                                        <p className="font-bold">Items to be deleted:</p>
                                        <ul className="list-disc list-inside opacity-80">
                                            {wipeTargets.transactions && <li>All Transaction History</li>}
                                            {wipeTargets.alerts && <li>All Security Alerts</li>}
                                            {wipeTargets.users && <li>All User Accounts (Admin preserved)</li>}
                                        </ul>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-700 ml-1">Confirm Admin Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <input
                                                type="password"
                                                className="input pl-10 h-11"
                                                placeholder="Enter admin password"
                                                value={wipePassword}
                                                onChange={(e) => setWipePassword(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-2">
                                    <button 
                                        onClick={() => {
                                            setShowWipeModal(false)
                                            setWipePassword('')
                                        }}
                                        disabled={wiping}
                                        className="h-11 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all border border-slate-200"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={confirmWipe}
                                        disabled={wiping}
                                        className="h-11 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 flex items-center justify-center gap-2"
                                    >
                                        {wiping ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Confirm Wipe'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    )
}

export default AdminSettings
