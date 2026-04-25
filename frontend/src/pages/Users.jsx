import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import axios from 'axios'
import {
  Users as UsersIcon,
  Search,
  RefreshCw,
  UserPlus,
  Shield,
  Trash2,
  Edit,
  Key,
  Lock,
  ShieldAlert,
  Check,
  X,
  ShieldCheck,
  Ban
} from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

const Users = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedUser, setSelectedUser] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showResetPinModal, setShowResetPinModal] = useState(null) // holds userId
  const [showTempPasswordModal, setShowTempPasswordModal] = useState(null) // holds userId
  const [showBlockModal, setShowBlockModal] = useState(null) // holds userId
  const [showReactivateModal, setShowReactivateModal] = useState(null) // holds user object
  const [blockDuration, setBlockDuration] = useState(24)
  const [blockReason, setBlockReason] = useState('')
  const [reactivateNote, setReactivateNote] = useState('')
  const [tempPasswordValue, setTempPasswordValue] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'user',
    password: ''
  })

  const [editData, setEditData] = useState({
    name: '',
    role: '',
    status: '',
    income: 0,
    spendingProfile: 'medium',
    dailyTransferLimit: 1500000
  })

  const [actionLoading, setActionLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchUsers()
  }, [roleFilter])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`/api/users?role=${roleFilter}`)
      setUsers(response.data.users)
    } catch (error) {
      console.error('Error fetching users:', error)
      // Demo data fallback remains same as before
    } finally {
      setLoading(false)
    }
  }

  const handleAddUser = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      await axios.post('/api/users', formData)
      setMessage({ type: 'success', text: 'User added successfully' })
      setShowAddModal(false)
      setFormData({ name: '', email: '', role: 'user', password: '' })
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to add user' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdateUser = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      await axios.put(`/api/users/${selectedUser._id}`, editData)
      setMessage({ type: 'success', text: 'User updated successfully' })
      setSelectedUser(null)
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to update user' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleStatusChange = async (userId, newStatus) => {
    try {
      await axios.put(`/api/users/${userId}/status`, { status: newStatus })
      fetchUsers()
    } catch (error) {
      console.error('Error updating user status:', error)
    }
  }

  const handleResetPin = async (userId) => {
    setActionLoading(true)
    try {
      await axios.put(`/api/users/${userId}/reset-pin`)
      setMessage({ type: 'success', text: 'Transaction PIN reset successfully' })
      setShowResetPinModal(null)
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to reset PIN' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleSetTempPassword = async (userId) => {
    if (!tempPasswordValue) return
    setActionLoading(true)
    try {
      await axios.put(`/api/users/${userId}/reset-password`, { tempPassword: tempPasswordValue })
      setMessage({ type: 'success', text: 'Temporary password set successfully' })
      setShowTempPasswordModal(null)
      setTempPasswordValue('')
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to set password' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleBlockUser = async (userId) => {
    setActionLoading(true)
    try {
      await axios.post(`/api/users/${userId}/block`, { 
        durationHours: blockDuration, 
        reason: blockReason 
      })
      setMessage({ type: 'success', text: `User blocked for ${blockDuration} hours` })
      setShowBlockModal(null)
      setBlockReason('')
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to block user' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleUnblockUser = async (userId) => {
    setActionLoading(true)
    try {
      await axios.post(`/api/users/${userId}/unblock`)
      setMessage({ type: 'success', text: 'User unblocked successfully' })
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to unblock user' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReactivateUser = async (userId) => {
    setActionLoading(true)
    try {
      await axios.put(`/api/users/${userId}/reactivate`, { note: reactivateNote })
      setMessage({ type: 'success', text: 'User account has been reactivated' })
      setShowReactivateModal(null)
      setReactivateNote('')
      fetchUsers()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Reactivation failed' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to PERMANENTLY delete this user? This cannot be undone.')) return
    try {
      await axios.delete(`/api/users/${userId}`)
      setMessage({ type: 'success', text: 'User deleted' })
      fetchUsers()
    } catch (error) {
      console.error('Error deleting user:', error)
    }
  }

  const filteredUsers = (users || []).filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">User Management</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Full control over platform access and security</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={fetchUsers} className="btn-premium py-2 px-4 flex items-center gap-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50">
              <RefreshCw className="w-4 h-4" />
              <span>Sync Users</span>
            </button>
            <button onClick={() => setShowAddModal(true)} className="btn-premium py-2 px-4 flex items-center gap-2 text-sm bg-primary text-white hover:bg-primary-dark">
              <UserPlus className="w-4 h-4" />
              <span>Provision User</span>
            </button>
          </div>
        </div>

        {/* Messaging */}
        {message.text && (
          <div className={`p-4 rounded-xl flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-l-4 border-emerald-500' : 'bg-rose-50 text-rose-800 border-l-4 border-rose-500'}`}>
            <p className="text-sm font-semibold">{message.text}</p>
            <button onClick={() => setMessage({ type: '', text: '' })}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-premium flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center">
              <UsersIcon className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{(users || []).length}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Personnel</p>
            </div>
          </div>
          <div className="card-premium flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 rounded-2xl flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{(users || []).filter(u => u.role === 'admin').length}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Administrators</p>
            </div>
          </div>
          <div className="card-premium flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center">
              <Check className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{(users || []).filter(u => u.status === 'active').length}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Status</p>
            </div>
          </div>
          <div className="card-premium flex items-center gap-4 text-amber-600">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center">
              <Ban className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{(users || []).filter(u => u.status !== 'active').length}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Suspended/Inactive</p>
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="card-premium overflow-hidden border-slate-200 dark:border-slate-800">
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Lookup by name or email..."
                className="input h-10 pl-10 text-sm"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="input h-10 w-full sm:w-48 text-sm"
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
            >
              <option value="all">Every Role</option>
              <option value="admin">Admins</option>
              <option value="analyst">Security Analysts</option>
              <option value="user">Standard Users</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Identity</th>
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Access Level</th>
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Financial Profile</th>
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Security State</th>
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500">Infrastructure</th>
                  <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-500 text-right">Administrative Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map(user => (
                  <tr key={user._id} className="hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-primary">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{user.name}</p>
                          <p className="text-[11px] text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tighter ${user.role === 'admin' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30' :
                          user.role === 'analyst' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30' :
                            'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30'
                        }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[11px] space-y-0.5">
                        <p className="font-bold text-slate-800 dark:text-slate-200">₹{(user.income / 100000).toFixed(1)}L / yr</p>
                        <p className="text-slate-500 capitalize">{user.spendingProfile} Spender</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[11px] space-y-0.5">
                        <p className="font-bold text-slate-800 dark:text-slate-200">₹{(user.income / 100000).toFixed(1)}L / yr</p>
                        <p className="text-slate-500 capitalize">{user.spendingProfile} Spender</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 capitalize">{user.status}</span>
                        </div>
                        {user.security?.lockUntil && new Date(user.security.lockUntil) > new Date() && (
                          <div className="flex items-center gap-1.5 text-[10px] text-rose-600 font-bold uppercase tracking-tight">
                            <Lock className="w-3 h-3" />
                            <span>Locked until {new Date(user.security.lockUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[11px] space-y-0.5">
                        <p className="text-slate-700 dark:text-slate-300 font-medium">{user.bankDetails?.bankName || 'No Node Link'}</p>
                        <p className="text-slate-500">...{user.bankDetails?.accountNumber?.slice(-4)}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => {
                          setSelectedUser(user)
                          setEditData({ 
                            name: user.name, 
                            role: user.role, 
                            status: user.status,
                            income: user.income,
                            spendingProfile: user.spendingProfile,
                            dailyTransferLimit: user.accountLimits?.dailyTransferLimit || 1500000
                          })
                        }} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600" title="Edit Access">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => setShowResetPinModal(user._id)} className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-600" title="Reset PIN">
                          <Key className="w-4 h-4" />
                        </button>
                        <button onClick={() => setShowTempPasswordModal(user._id)} className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600" title="Set Temp Password">
                          <Lock className="w-4 h-4" />
                        </button>
                        {user.status === 'suspended' ? (
                          <button onClick={() => setShowReactivateModal(user)} className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600" title="Reactivate Account">
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                        ) : (
                          <>
                            {user.security?.lockUntil && new Date(user.security.lockUntil) > new Date() ? (
                              <button onClick={() => handleUnblockUser(user._id)} className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600" title="Unblock User">
                                <ShieldCheck className="w-4 h-4" />
                              </button>
                            ) : (
                              <button onClick={() => setShowBlockModal(user._id)} className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-600" title="Block User">
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                        <button onClick={() => handleDeleteUser(user._id)} className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-600" title="Revoke Permanent Access">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Provision User Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Provision Access</h2>
                  <p className="text-xs text-slate-500">Create new credentials for the platform</p>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleAddUser} className="space-y-5">
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Legal Identity Name</label>
                  <input required placeholder="Enter full name" className="input h-11" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Communication Node (Email)</label>
                  <input type="email" required placeholder="name@domain.com" className="input h-11" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Clearance Rank</label>
                    <select className="input h-11" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                      <option value="user">Standard User</option>
                      <option value="analyst">Analyst</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Initial Cipher</label>
                    <input type="password" required placeholder="Min 6 chars" className="input h-11" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3">Cancel</button>
                  <button type="submit" disabled={actionLoading} className="flex-1 btn-premium bg-primary hover:bg-primary-dark text-white font-bold py-3">
                    {actionLoading ? <RefreshCw className="animate-spin w-4 h-4 mx-auto" /> : 'Deploy Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reset PIN Modal */}
        {showResetPinModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-sm bg-white dark:bg-slate-900 p-8 text-center">
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShieldAlert className="w-8 h-8 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Invalidate PIN?</h2>
              <p className="text-sm text-slate-500 mt-2 mb-8">
                This will immediately disable the user's current 4-digit Transaction PIN. They will be forced to set a new one upon their next financial operation.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowResetPinModal(null)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700 py-3">Abort</button>
                <button
                  onClick={() => handleResetPin(showResetPinModal)}
                  disabled={actionLoading}
                  className="flex-1 btn-premium bg-amber-600 hover:bg-amber-700 text-white py-3 font-bold"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Set Temp Password Modal */}
        {showTempPasswordModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-sm bg-white dark:bg-slate-900 p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-8 h-8 text-indigo-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Override Password</h2>
                <p className="text-[11px] text-slate-500 mt-1">Provide a new temporary security cipher for this user.</p>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Enter temp password (min 6)"
                  className="input h-11 font-mono text-center text-lg tracking-widest"
                  value={tempPasswordValue}
                  onChange={e => setTempPasswordValue(e.target.value)}
                />
                <div className="flex gap-3">
                  <button onClick={() => setShowTempPasswordModal(null)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700">Cancel</button>
                  <button
                    onClick={() => handleSetTempPassword(showTempPasswordModal)}
                    disabled={actionLoading || tempPasswordValue.length < 6}
                    className="flex-1 btn-premium bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                  >
                    Apply Override
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit User Access Modal */}
        {selectedUser && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-md bg-white dark:bg-slate-900 p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Modify Authorization</h2>
                  <p className="text-xs text-slate-500">Updating node {selectedUser.email}</p>
                </div>
                <button onClick={() => setSelectedUser(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>

              <form onSubmit={handleUpdateUser} className="space-y-5">
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Official Name</label>
                  <input required className="input h-11" value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Security Clearance</label>
                    <select className="input h-11" value={editData.role} onChange={e => setEditData({ ...editData, role: e.target.value })}>
                      <option value="user">Standard User</option>
                      <option value="analyst">Analyst</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Node Status</label>
                    <select className="input h-11" value={editData.status} onChange={e => setEditData({ ...editData, status: e.target.value })}>
                      <option value="active">Active/Operational</option>
                      <option value="inactive">Inactive/Idle</option>
                      <option value="suspended">Suspended/Locked</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Annual Income (INR)</label>
                    <input type="number" className="input h-11" value={editData.income} onChange={e => setEditData({ ...editData, income: e.target.value })} />
                  </div>
                  <div>
                    <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Spending Profile</label>
                    <select className="input h-11" value={editData.spendingProfile} onChange={e => setEditData({ ...editData, spendingProfile: e.target.value })}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Daily Transaction Limit (INR)</label>
                  <input type="number" className="input h-11 border-amber-200 dark:border-amber-900/50 focus:ring-amber-500" value={editData.dailyTransferLimit} onChange={e => setEditData({ ...editData, dailyTransferLimit: e.target.value })} />
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex gap-3">
                  <button type="button" onClick={() => setSelectedUser(null)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3">Discard</button>
                  <button type="submit" disabled={actionLoading} className="flex-1 btn-premium bg-primary hover:bg-primary-dark text-white font-bold py-3 shadow-lg shadow-primary/20">
                    {actionLoading ? <RefreshCw className="animate-spin w-4 h-4 mx-auto" /> : 'Commit Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Block User Modal */}
        {showBlockModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-md bg-white dark:bg-slate-900 p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Restrict Access</h2>
                  <p className="text-xs text-slate-500">Temporarily block this user node</p>
                </div>
                <button onClick={() => setShowBlockModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Block Duration (Hours)</label>
                  <select 
                    className="input h-11" 
                    value={blockDuration} 
                    onChange={e => setBlockDuration(parseInt(e.target.value))}
                  >
                    <option value={1}>1 Hour</option>
                    <option value={12}>12 Hours</option>
                    <option value={24}>24 Hours</option>
                    <option value={48}>48 Hours</option>
                    <option value={168}>7 Days</option>
                  </select>
                </div>
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Reason for Restriction</label>
                  <textarea 
                    required 
                    placeholder="Describe the suspicious activity..." 
                    className="input min-h-[100px] py-3" 
                    value={blockReason} 
                    onChange={e => setBlockReason(e.target.value)} 
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button onClick={() => setShowBlockModal(null)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3">Cancel</button>
                  <button 
                    onClick={() => handleBlockUser(showBlockModal)} 
                    disabled={actionLoading || !blockReason} 
                    className="flex-1 btn-premium bg-rose-600 hover:bg-rose-700 text-white font-bold py-3"
                  >
                    {actionLoading ? <RefreshCw className="animate-spin w-4 h-4 mx-auto" /> : 'Confirm Block'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reactivate User Modal */}
        {showReactivateModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="card-premium w-full max-w-md bg-white dark:bg-slate-900 p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reactivate Account</h2>
                  <p className="text-xs text-slate-500">Restoring operational status for {showReactivateModal.name}</p>
                </div>
                <button onClick={() => setShowReactivateModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>

              <div className="space-y-5">
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
                   <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                     This action will clear all security locks, reset failed PIN attempts, and set the user status to "Active".
                   </p>
                </div>
                <div>
                  <label className="label uppercase text-[10px] font-bold text-slate-400 mb-1.5">Administrative Note</label>
                  <textarea 
                    required 
                    placeholder="Reason for reactivation (e.g., KYC verified, false positive)..." 
                    className="input min-h-[100px] py-3 text-sm" 
                    value={reactivateNote} 
                    onChange={e => setReactivateNote(e.target.value)} 
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button onClick={() => setShowReactivateModal(null)} className="flex-1 btn-premium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3">Discard</button>
                  <button 
                    onClick={() => handleReactivateUser(showReactivateModal._id)} 
                    disabled={actionLoading || !reactivateNote} 
                    className="flex-1 btn-premium bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 shadow-lg shadow-emerald-500/20"
                  >
                    {actionLoading ? <RefreshCw className="animate-spin w-4 h-4 mx-auto" /> : 'Confirm Reactivation'}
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

export default Users

