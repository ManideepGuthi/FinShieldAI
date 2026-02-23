import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import { Settings, Save, ShieldAlert, DollarSign, BellRing, RefreshCw } from 'lucide-react'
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
            </div>
        </Layout>
    )
}

export default AdminSettings
