# AI-Verified Deposits - Integration Guide

## Quick Start

### 1. Backend Setup (Already Done ✅)

The enhanced deposit endpoint is ready in `backend/routes/transactions.js`:

**Key Functions:**
- `POST /api/transactions/deposit` - Enhanced with AI verification
- `PUT /api/transactions/deposit/:id/approve` - Admin approval
- `GET /api/transactions/deposits/pending` - List pending approvals

### 2. Frontend Integration

#### Using DepositModal (Already Updated ✅)

```jsx
import DepositModal from '@/components/DepositModal'

export default function Wallet() {
  const [showDepositModal, setShowDepositModal] = useState(false)

  return (
    <>
      <button onClick={() => setShowDepositModal(true)}>
        Add Balance
      </button>

      {showDepositModal && (
        <DepositModal
          onClose={() => setShowDepositModal(false)}
          onSuccess={(newBalance) => {
            console.log('Deposit success, new balance:', newBalance)
            // Refresh wallet data
          }}
        />
      )}
    </>
  )
}
```

#### New Approval Status Handling

The modal now automatically detects:
- **Safe deposits** (< 40 risk score): Shows "Deposit Successful" + auto-closes
- **Flagged deposits** (≥ 40 risk score): Shows "Deposit Under Review" with timeline

### 3. Admin Dashboard Integration

Add the AdminDepositApproval component to your admin panel:

```jsx
import AdminDepositApproval from '@/components/AdminDepositApproval'

export default function AdminPanel() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Other widgets... */}
      <div className="lg:col-span-2">
        <AdminDepositApproval />
      </div>
    </div>
  )
}
```

### 4. Real-Time Notifications Setup

The system uses Socket.io for real-time updates:

```javascript
// In your main App.jsx or context
import io from 'socket.io-client'

const socket = io(process.env.VITE_API_URL)

// Listen for admin alerts (in admin panel)
socket.on('deposit-review-required', (data) => {
  console.log('New flagged deposit:', data)
  // Show toast notification
  toast.warning(`New deposit to review: ₹${data.transaction.amount}`)
})

// Listen for user notifications
socket.on('deposit-approved', (data) => {
  console.log('Deposit approved!')
  toast.success(`Your deposit of ₹${data.amount} was approved`)
})

socket.on('deposit-rejected', (data) => {
  console.log('Deposit rejected')
  toast.error(`Your deposit of ₹${data.amount} was rejected`)
})
```

## Feature Walkthrough

### For End Users

**Happy Path (Safe Deposit):**
1. Click "Add Balance" button
2. Enter amount ₹1,000
3. Select payment method
4. Click "Add Balance"
5. ✅ See "Deposit Successful!" 
6. Modal auto-closes after 2 seconds
7. Balance instantly updated

**Flagged Path (Suspicious Deposit):**
1. Click "Add Balance" button
2. Enter amount ₹50,000
3. Select payment method
4. Click "Add Balance"
5. ⏳ See "Deposit Under Review"
6. Message shows "Expected review time: 24-48 hours"
7. System sends notification email
8. Admin reviews and approves/rejects
9. User receives notification of decision
10. If approved: Balance updated instantly
11. If rejected: Amount not credited

### For Admins

**Admin Dashboard Workflow:**
1. Navigate to Admin Panel → Deposit Approvals
2. See pending deposits with risk scores
3. For each deposit:
   - Review amount, payment method, risk factors
   - Add optional notes (e.g., "Verified via phone call")
   - Click "Approve" or "Reject"
4. System:
   - Adds/denies funds
   - Notifies user
   - Logs action with admin ID & timestamp
   - Updates transaction status

## Risk Scoring Explained

### What Triggers Flagging?

**Automatically flagged if:**
- Amount > 5× user's average transaction
- More than 5 deposits in past 7 days
- Total deposits in 7 days > 50% of user's monthly income
- Round amounts (₹1,000, ₹10,000, etc.) at suspicious times
- AI model flags as unusual pattern

### Risk Score Interpretation

| Score | Status | Action |
|-------|--------|--------|
| < 40 | Safe | Auto-approved ✅ |
| 40-70 | Suspicious | Admin review ⏳ |
| ≥ 70 | Fraud | Investigation 🚨 |

### Example Scenarios

**Scenario 1: Regular User, Small Deposit**
- User: Avg transaction ₹2,000
- Deposit: ₹1,500 at 3 PM
- History: 1 deposit in 7 days
- **Risk Score: 15 → AUTO-APPROVED** ✅

**Scenario 2: First Large Deposit**
- User: New account, no history
- Deposit: ₹50,000 at 2 AM via bank transfer
- History: 0 deposits in 7 days
- **Risk Score: 55 → ADMIN REVIEW** ⏳
- Admin notes: "Customer verified via KYC"
- **APPROVED**

**Scenario 3: Multiple Rapid Deposits**
- User: Avg transaction ₹5,000, monthly income ₹60,000
- Deposit: ₹30,000, 6th deposit in 7 days
- Total deposited 7d: ₹85,000 (> 50% income)
- **Risk Score: 95 → INVESTIGATION** 🚨
- Admin contacts user
- If legitimate: Approved with notes
- If malicious: Rejected + account flagged

## API Testing

### Test Safe Deposit (Auto-Approved)
```bash
curl -X POST http://localhost:5000/api/transactions/deposit \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000,
    "paymentMethod": "upi"
  }'

# Response:
{
  "success": true,
  "status": "completed",
  "transaction": { ... },
  "newBalance": 51000,
  "riskScore": 10
}
```

### Test Flagged Deposit (Needs Approval)
```bash
curl -X POST http://localhost:5000/api/transactions/deposit \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50000,
    "paymentMethod": "bank_transfer"
  }'

# Response:
{
  "success": false,
  "status": "pending_approval",
  "transactionId": "tx_abc123",
  "riskScore": 65,
  "reasons": ["Deposit > 5x average", "Unusually frequent"],
  "estimatedReviewTime": "24-48 hours"
}
```

### List Pending Approvals (Admin)
```bash
curl -X GET http://localhost:5000/api/transactions/deposits/pending \
  -H "Authorization: Bearer ADMIN_TOKEN"

# Response:
{
  "deposits": [
    {
      "_id": "tx_abc123",
      "amount": 50000,
      "userId": { "name": "John", "email": "john@..." },
      "riskScore": 65,
      "reasons": [...],
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "count": 1
}
```

### Admin Approves Deposit
```bash
curl -X PUT http://localhost:5000/api/transactions/deposit/tx_abc123/approve \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "approve",
    "notes": "Customer verified via phone"
  }'

# Response:
{
  "success": true,
  "message": "Deposit approved",
  "transaction": { ... },
  "userNewBalance": 100000
}
```

## Configuration

### Environment Variables

Add to `.env` (backend):
```
AI_MODEL_URL=http://localhost:8000
RISK_SCORE_SAFE=40
RISK_SCORE_SUSPICIOUS=70
DEPOSIT_REVIEW_TIMEOUT=172800  # 48 hours in seconds
```

### Customizing Risk Thresholds

In `backend/routes/transactions.js`:
```javascript
// Line 470: Adjust thresholds
if (riskScore >= 70) {      // Change 70 to your threshold
  status = 'fraud'
  requiresAdminApproval = true
} else if (riskScore >= 40) { // Change 40 to your threshold
  status = 'suspicious'
  requiresAdminApproval = true
}
```

## Security Best Practices

1. **Always verify admin role** before approving:
   ```javascript
   if (req.user.role !== 'admin' && req.user.role !== 'analyst') {
     return res.status(403).json({ error: 'Unauthorized' })
   }
   ```

2. **Log all approvals/rejections** for audit:
   - Admin ID, timestamp, notes
   - Before/after balance
   - Risk score at time of decision

3. **Never auto-deny deposits**:
   - Always let admin decide
   - False positives hurt UX

4. **Encrypt sensitive data**:
   - Payment method details
   - User account numbers (if stored)

5. **Rate-limit deposit requests**:
   - Max 1 deposit per minute per user
   - Max 10 deposits per day per user

## Monitoring & Analytics

### Key Metrics to Track

1. **Approval Rate**: % of deposits approved vs rejected
2. **Review Time**: Average time to admin review
3. **Risk Distribution**: % of deposits in each risk band
4. **False Positive Rate**: % of approved deposits that were flagged
5. **Fraud Detection**: % of rejected deposits that were actually fraudulent

### Dashboard Queries

```sql
-- Pending deposits by risk level
SELECT risk_level, COUNT(*) as count
FROM transactions
WHERE type='deposit' AND status='pending_approval'
GROUP BY risk_level;

-- Average review time
SELECT AVG(EXTRACT(EPOCH FROM (reviewed_at - created_at))/3600) as hours
FROM transactions
WHERE type='deposit' AND status IN ('safe', 'fraud')
AND reviewed_at IS NOT NULL;

-- Admin productivity
SELECT reviewed_by, COUNT(*) as approvals
FROM transactions
WHERE type='deposit' AND reviewed_by IS NOT NULL
GROUP BY reviewed_by
ORDER BY approvals DESC;
```

## Troubleshooting

### Q: Deposits not appearing in pending list
**A:** Check user role is 'admin' or 'analyst', verify database connection

### Q: Flagged deposits auto-approving
**A:** Check risk score calculation, verify thresholds in code match config

### Q: Socket.io notifications not working
**A:** Verify Socket.io connection, check browser console for errors

### Q: Admin can't approve without error
**A:** Verify transaction exists, status is 'pending_approval', user has admin role

## Next Steps

1. ✅ **Implemented**: AI risk analysis, smart approval workflow, admin dashboard
2. ⏭️ **Optional**: Auto-reject if admin doesn't approve within 48 hours
3. ⏭️ **Optional**: Appeal workflow for rejected deposits
4. ⏭️ **Optional**: ML model training on approval patterns
5. ⏭️ **Optional**: Integration with external KYC/AML services

## Support

For issues or questions:
1. Check the AI_DEPOSIT_VERIFICATION.md documentation
2. Review API response codes and error messages
3. Check browser console and server logs for errors
4. Verify database connections and model schemas
