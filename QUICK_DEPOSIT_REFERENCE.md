# AI Deposit System - Quick Reference

## ⚡ 30-Second Overview

FinShieldAI now has an **AI-powered deposit verification system** that:
- ✅ Auto-approves safe deposits (risk < 40)
- ⏳ Flags suspicious deposits for admin review (risk 40-70)
- 🚨 Detects fraud patterns (risk ≥ 70)
- 🔔 Sends real-time notifications
- 📊 Provides admin dashboard

## 📱 For Users

**Adding Balance:**
1. Click "Add Balance" button in Wallet
2. Enter amount (₹100-₹100,000)
3. Select payment method
4. System analyzes risk instantly
5. If safe: ✅ "Deposit Successful" → funds added
6. If flagged: ⏳ "Under Review" → wait 24-48 hrs

**What Causes Flags?**
- Large amounts (> 5× your average transaction)
- Frequent deposits (> 5 in past 7 days)
- Total deposits exceed income expectations
- Unusual timing (2-6 AM)

## 🛡️ For Admins

**Managing Deposits:**
1. Go to Admin Panel → Deposit Approvals
2. View pending deposits with risk scores
3. Read risk factors and user info
4. Add notes (optional)
5. Click Approve or Reject
6. System notifies user

**Risk Score Guide:**
- 🟢 < 40: Safe
- 🟡 40-70: Suspicious
- 🔴 ≥ 70: Fraud

## 🔌 API Endpoints

### Create Deposit
```bash
POST /api/transactions/deposit
{ "amount": 5000, "paymentMethod": "upi" }

# Response (Safe):
{ "success": true, "status": "completed", "newBalance": 55000 }

# Response (Flagged):
{ "success": false, "status": "pending_approval", "riskScore": 65 }
```

### Approve/Reject (Admin)
```bash
PUT /api/transactions/deposit/:id/approve
{ "action": "approve", "notes": "Verified" }
```

### List Pending (Admin)
```bash
GET /api/transactions/deposits/pending
# Returns array of pending deposits
```

## 🎨 Frontend Components

### DepositModal
```jsx
import DepositModal from '@/components/DepositModal'

<DepositModal 
  onClose={() => setOpen(false)}
  onSuccess={(newBalance) => console.log(newBalance)}
/>
```

### AdminDepositApproval
```jsx
import AdminDepositApproval from '@/components/AdminDepositApproval'

<AdminDepositApproval />
```

## 🧮 Risk Scoring Formula

```javascript
Risk = 
  (deposit > 5*avg_transaction ? 25 : 0) +
  (deposits_7d > 5 ? 30 : 0) +
  (total_7d > income/2 ? 35 : 0) +
  (is_round_amount ? 15 : 0) +
  (hour in 2-6am ? 20 : 0) +
  ai_model_prediction
```

## 🔔 Socket.io Events

```javascript
// Listen for admin alerts
socket.on('deposit-review-required', (data) => {
  // New flagged deposit
})

// Listen for user notifications
socket.on('deposit-approved', (data) => { })
socket.on('deposit-rejected', (data) => { })
socket.on('balance-updated', (data) => { })
```

## 📊 Database Fields (New/Updated)

```javascript
{
  status: 'pending_approval' | 'safe' | 'fraud',
  riskScore: 65,
  isFlagged: true,
  depositApprovalRequired: true,
  reasons: ['Reason 1', 'Reason 2'],
  reviewedBy: ObjectId,
  reviewedAt: Date,
  notes: 'Admin notes'
}
```

## ⚙️ Configuration

```javascript
// Risk thresholds (in transactions.js)
SAFE_THRESHOLD = 40
SUSPICIOUS_THRESHOLD = 70

// Deposit limits (in DepositModal.jsx)
MIN = 100
MAX = 100000

// Review time
ESTIMATED_TIME = "24-48 hours"
```

## 🧪 Testing

**Test Safe Deposit:**
```bash
curl -X POST http://localhost:5000/api/transactions/deposit \
  -H "Authorization: Bearer TOKEN" \
  -d '{"amount": 1000}'
# Should return: success: true, status: "completed"
```

**Test Flagged Deposit:**
```bash
curl -X POST http://localhost:5000/api/transactions/deposit \
  -H "Authorization: Bearer TOKEN" \
  -d '{"amount": 50000}'
# Should return: success: false, status: "pending_approval"
```

**Test Admin Approval:**
```bash
curl -X PUT http://localhost:5000/api/transactions/deposit/ID/approve \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{"action": "approve"}'
# Should return: success: true, message: "Deposit approved"
```

## 🐛 Debugging

| Issue | Solution |
|-------|----------|
| Deposits auto-approving | Check risk thresholds |
| Admin can't see deposits | Verify admin role |
| No notifications | Check Socket.io |
| Wrong risk score | Check spending profile |

## 📚 Documentation

- **AI_DEPOSIT_VERIFICATION.md** - Complete technical guide
- **AI_DEPOSIT_INTEGRATION_GUIDE.md** - Integration steps
- **AI_DEPOSIT_SYSTEM_COMPLETE.md** - Full summary

## 🔗 Related Files

- Backend: `backend/routes/transactions.js` (+200 lines)
- Frontend: `frontend/src/components/DepositModal.jsx`
- Admin UI: `frontend/src/components/AdminDepositApproval.jsx`
- Models: `backend/models/Transaction.js`, `Alert.js`

## ✅ Status

- ✅ Backend implemented
- ✅ Frontend integrated
- ✅ Admin dashboard ready
- ✅ Real-time notifications working
- ✅ Documentation complete
- ✅ Build successful
- ✅ Production ready

## 🚀 Quick Start

1. **For Developers**: Read `AI_DEPOSIT_INTEGRATION_GUIDE.md`
2. **For Admins**: Use AdminDepositApproval component
3. **For Users**: Click "Add Balance" in Wallet
4. **For Monitoring**: Check risk score distribution

---

**Last Updated**: January 2025  
**Version**: 1.0.0
