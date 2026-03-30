import { useState, useEffect } from 'react'
import axios from 'axios'
import { CheckCircle, XCircle, AlertCircle, Clock, Loader } from 'lucide-react'

const AdminDepositApproval = () => {
  const [pendingDeposits, setPendingDeposits] = useState([])
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState({})
  const [reviewNotes, setReviewNotes] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    fetchPendingDeposits()
  }, [])

  const fetchPendingDeposits = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/transactions/deposits/pending')
      setPendingDeposits(response.data.deposits || [])
      setError('')
    } catch (err) {
      console.error('Error fetching pending deposits:', err)
      setError('Failed to load pending deposits')
    } finally {
      setLoading(false)
    }
  }

  const handleApproveReject = async (transactionId, action) => {
    if (!window.confirm(`Are you sure you want to ${action} this deposit?`)) {
      return
    }

    try {
      setApproving(prev => ({ ...prev, [transactionId]: true }))

      const response = await axios.put(`/api/transactions/deposit/${transactionId}/approve`, {
        action,
        notes: reviewNotes[transactionId] || ''
      })

      // Remove from list
      setPendingDeposits(prev => prev.filter(d => d._id !== transactionId))
      setReviewNotes(prev => {
        const newNotes = { ...prev }
        delete newNotes[transactionId]
        return newNotes
      })
    } catch (err) {
      console.error('Error updating deposit:', err)
      alert(err.response?.data?.error || 'Failed to process deposit')
    } finally {
      setApproving(prev => ({ ...prev, [transactionId]: false }))
    }
  }

  const getRiskColor = (riskScore) => {
    if (riskScore >= 70) return 'text-red-600 bg-red-50'
    if (riskScore >= 40) return 'text-amber-600 bg-amber-50'
    return 'text-green-600 bg-green-50'
  }

  const getRiskLabel = (riskScore) => {
    if (riskScore >= 70) return 'FRAUD'
    if (riskScore >= 40) return 'SUSPICIOUS'
    return 'SAFE'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Deposit Approvals</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Review and approve flagged deposits
          </p>
        </div>
        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg font-semibold">
          {pendingDeposits.length} pending
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-900/30">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {pendingDeposits.length === 0 ? (
        <div className="py-12 text-center">
          <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Pending Deposits
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            All deposits have been reviewed. Check back later for new flagged deposits.
          </p>
        </div>
      ) : (
        // Deposits List
        <div className="space-y-4">
          {pendingDeposits.map((deposit) => (
            <div
              key={deposit._id}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 hover:shadow-lg transition-shadow"
            >
              {/* Top Row: User Info & Risk */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {deposit.userId?.name || 'Unknown User'}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {deposit.userId?.email}
                  </p>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-bold ${getRiskColor(deposit.riskScore)}`}>
                  Risk: {getRiskLabel(deposit.riskScore)} ({deposit.riskScore})
                </div>
              </div>

              {/* Amount & Details */}
              <div className="grid grid-cols-3 gap-4 mb-4 py-4 border-t border-b border-gray-200 dark:border-gray-800">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Amount</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    ₹{deposit.amount?.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Method</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                    {deposit.paymentMethod?.replace('_', ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Requested</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {new Date(deposit.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Risk Factors */}
              {deposit.reasons && deposit.reasons.length > 0 && (
                <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-900/30">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    🚨 Risk Factors:
                  </p>
                  <ul className="space-y-1">
                    {deposit.reasons.map((reason, idx) => (
                      <li key={idx} className="text-xs text-amber-700 dark:text-amber-400">
                        • {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Notes Input */}
              <div className="mb-4">
                <textarea
                  placeholder="Add review notes (optional)..."
                  value={reviewNotes[deposit._id] || ''}
                  onChange={(e) => setReviewNotes(prev => ({
                    ...prev,
                    [deposit._id]: e.target.value
                  }))}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
                  rows={2}
                  disabled={approving[deposit._id]}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => handleApproveReject(deposit._id, 'approve')}
                  disabled={approving[deposit._id]}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {approving[deposit._id] ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Approve
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleApproveReject(deposit._id, 'reject')}
                  disabled={approving[deposit._id]}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {approving[deposit._id] ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      Reject
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminDepositApproval
