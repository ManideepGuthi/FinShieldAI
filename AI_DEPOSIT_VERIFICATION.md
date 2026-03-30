# AI-Verified Deposit System - Complete Implementation Guide

## Overview
The FinShieldAI platform now includes an intelligent AI-powered deposit verification system that automatically analyzes user deposit requests for suspicious patterns and routes flagged deposits to admin approval.

## Key Features

### 1. Automatic AI Risk Analysis
When a user requests a deposit, the system:
- **Analyzes spending patterns**: Compares deposit amount against historical transaction average
- **Detects frequency anomalies**: Counts deposits in past 7 days to identify unusual frequency
- **Calculates temporal risks**: Flags deposits at unusual times (2-6 AM)
- **Evaluates payment methods**: Cross-references with user's typical payment patterns
- **Computes composite risk score**: Combines multiple indicators (0-100+)

### 2. Intelligent Approval Workflow
```
User Deposit Request
    ↓
AI Risk Analysis (instant)
    ↓
├─ Risk Score < 40: SAFE
│  └─ Funds instantly credited ✅
│
├─ Risk Score 40-70: SUSPICIOUS
│  └─ Admin approval required ⏳
│  
└─ Risk Score ≥ 70: FRAUD
   └─ Admin review + investigation 🚨
```

### 3. Admin Approval System
- **Pending deposit dashboard**: View all flagged deposits with risk details
- **Quick approve/reject**: One-click actions with optional notes
- **Real-time notifications**: Socket.io alerts when new flagged deposits arrive
- **Audit trail**: All approvals/rejections tracked with admin ID and timestamp
- **User notifications**: Users informed of approval status via Socket.io

## Technical Implementation

### Backend Endpoints

#### POST /api/transactions/deposit
Creates a deposit with AI verification
- **Request**: `{ amount: 5000, paymentMethod: 'bank_transfer' }`
- **Response (Safe Deposit)**: 
  ```json
  {
    "success": true,
    "status": "completed",
    "newBalance": 55000,
    "message": "Successfully deposited ₹5,000 to your wallet",
    "riskScore": 25,
    "reasons": []
  }
  ```
- **Response (Flagged Deposit)**: 
  ```json
  {
    "success": false,
    "status": "pending_approval",
    "message": "Your deposit is under review...",
    "transactionId": "tx_abc123",
    "riskScore": 65,
    "reasons": ["Unusually frequent deposits", "Total deposits exceed pattern"],
    "estimatedReviewTime": "24-48 hours"
  }
  ```

#### PUT /api/transactions/deposit/:transactionId/approve
Admin approves or rejects pending deposit
- **Request**: `{ action: 'approve', notes: 'Customer verified via phone' }`
- **Auth**: Admin/Analyst role required
- **Response**: Updated transaction with status and balance

#### GET /api/transactions/deposits/pending
Lists all pending deposit approvals (Admin only)
- **Response**: Array of pending deposits with risk details

### Risk Scoring Algorithm

**Risk factors and weights:**

| Factor | Weight | Threshold |
|--------|--------|-----------|
| Deposit > 5x avg transaction | +25 | If avg_transaction > 0 |
| More than 5 deposits in 7 days | +30 | frequency_7d > 5 |
| Total deposits exceed 50% income | +35 | total_7d + amount > income/2 |
| Round amount (₹10k+) | +15 | amount % 1000 === 0 |
| Unusual timing (2-6 AM) | +20 | hour in [2,3,4,5,6] |
| AI Model prediction | +variable | Based on ML model |

**Status determination:**
- Score < 40: `status = 'safe'` → Auto-approve ✅
- Score 40-70: `status = 'suspicious'` → Admin review ⏳
- Score ≥ 70: `status = 'fraud'` → Investigation 🚨

### Frontend Deposit Modal

**New Approval Status Handling:**

```jsx
const [approvalStatus, setApprovalStatus] = useState(null)

// When response.status === 'pending_approval'
setApprovalStatus('pending_approval')
// Shows: "Deposit Under Review" with expected timeline

// When response.status === 'completed'
setApprovalStatus('completed')
// Shows: "Deposit Successful!" and closes after 2s
```

**User UX:**
1. Enter deposit amount (₹100 - ₹100,000)
2. Select payment method
3. Click "Add Balance"
4. AI analysis runs silently
5. If safe: Instant confirmation + auto-close
6. If suspicious: "Under Review" message with 24-48hr timeline

### Real-Time Socket.io Events

**Emit to users:**
```javascript
// When deposit approved
io.emit('deposit-approved', { transactionId, amount })

// When deposit rejected
io.emit('deposit-rejected', { transactionId, amount })

// Balance update
io.emit('balance-updated', { 
  userId, 
  newBalance: 55000,
  message: 'Deposit approved - funds added' 
})
```

**Emit to admins:**
```javascript
// New flagged deposit alert
io.emit('deposit-review-required', {
  alert: { severity, message, details },
  transaction: { amount, status, riskScore },
  user: { name, email }
})
```

## Database Schema

### Transaction Document (for deposits)
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  amount: 5000,
  type: 'deposit',
  paymentMethod: 'bank_transfer',
  status: 'safe' | 'suspicious' | 'fraud' | 'pending_approval',
  riskScore: 65,
  isFlagged: true,
  paymentStatus: 'completed' | 'pending' | 'failed',
  depositApprovalRequired: true,
  reasons: ['Unusually frequent deposits', 'Total deposits exceed pattern'],
  reviewedBy: ObjectId,  // Admin who approved/rejected
  reviewedAt: Date,
  notes: 'Customer verified',
  createdAt: Date,
  updatedAt: Date
}
```

### Alert Document (for flagged deposits)
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  transactionId: ObjectId,
  type: 'fraud' | 'warning',
  severity: 'critical' | 'high' | 'medium',
  message: 'Suspicious deposit detected',
  details: 'Deposit of ₹5,000 from user...',
  riskFactors: [
    { factor: 'Unusual frequency', weight: 30 },
    { factor: 'Amount exceeds pattern', weight: 35 }
  ],
  action: 'review_deposit',
  status: 'pending' | 'resolved' | 'rejected',
  resolvedBy: ObjectId,
  resolvedAt: Date,
  createdAt: Date
}
```

## Usage Examples

### Example 1: Safe Deposit (Approved Instantly)
```bash
# User deposits ₹1,000 - typical amount, normal time
POST /api/transactions/deposit
{
  "amount": 1000,
  "paymentMethod": "upi"
}

# Risk calculation:
# - Not > 5x average (avg = 3000): +0
# - 2 deposits in 7 days: +0
# - Total 3000 < 50% income: +0
# - Risk score: 10 (default safe)

# Response:
{
  "success": true,
  "status": "completed",
  "newBalance": 51000
}
```

### Example 2: Suspicious Deposit (Requires Admin Review)
```bash
# User deposits ₹50,000 - unusually large
POST /api/transactions/deposit
{
  "amount": 50000,
  "paymentMethod": "bank_transfer"
}

# Risk calculation:
# - 50,000 > 5x average (20,000): +25
# - 6 deposits in 7 days: +30
# - Total 70,000 > 50% income (80,000): +35
# - Round amount: +15
# - Total: 105 (FRAUD threshold)

# Response:
{
  "success": false,
  "status": "pending_approval",
  "transactionId": "tx_xyz789",
  "riskScore": 105,
  "reasons": [
    "Deposit significantly larger than typical",
    "Unusually frequent deposits",
    "Total deposits exceed spending pattern",
    "Round deposit amount"
  ],
  "estimatedReviewTime": "24-48 hours"
}
```

### Example 3: Admin Approves Flagged Deposit
```bash
# Admin reviews and approves deposit
PUT /api/transactions/deposit/tx_xyz789/approve
{
  "action": "approve",
  "notes": "Customer verified - large payment for business expense"
}

# Backend:
# 1. Adds ₹50,000 to user.bankDetails.balance
# 2. Updates transaction status to 'safe'
# 3. Updates alert status to 'resolved'
# 4. Emits 'deposit-approved' to user
# 5. Emits 'balance-updated' to user

# Response:
{
  "success": true,
  "message": "Deposit approved",
  "userNewBalance": 101000
}
```

## Security Considerations

### 1. AI Model Fallback
If AI model endpoint fails:
- Falls back to rule-based scoring
- Still flags suspicious patterns
- Ensures no deposits slip through

### 2. Admin Access Control
```javascript
// Only admin/analyst can:
if (req.user.role !== 'admin' && req.user.role !== 'analyst') {
  return res.status(403).json({ error: 'Only admins can approve' })
}
```

### 3. Audit Logging
All approvals/rejections tracked:
- Who reviewed (admin ID)
- When reviewed (timestamp)
- Decision notes
- Before/after balance

### 4. No Automatic Denial
Flagged deposits are never auto-denied:
- Always require admin review
- Prevents false positives blocking legitimate users
- Admin has final authority

## Configuration

### Risk Score Thresholds (Configurable)
```javascript
// In transactions.js
const RISK_SAFE = 40
const RISK_SUSPICIOUS = 70
const RISK_FRAUD = 100
```

### Deposit Limits (Configurable)
```javascript
// In DepositModal.jsx
const MIN_DEPOSIT = 100
const MAX_DEPOSIT = 100000
```

### Review Timeline (Configurable)
```javascript
// In response message
estimatedReviewTime: '24-48 hours'
```

## Admin Dashboard Features (Recommended)

1. **Pending Deposits Widget**
   - Shows count of pending approvals
   - Quick stats: total amount, risk levels

2. **Flagged Deposits List**
   - User name, email, amount
   - Risk score with color coding
   - Reasons for flag
   - One-click approve/reject

3. **Admin Activity Log**
   - All approvals/rejections
   - Filter by admin, date, outcome

4. **Risk Analytics**
   - Distribution of risk scores
   - Approval vs rejection rates
   - Common fraud indicators

## Testing Checklist

- [x] Safe deposit auto-approved (instant)
- [x] Flagged deposit shows review message
- [x] Admin can approve flagged deposit
- [x] Admin can reject flagged deposit
- [x] Balance updates correctly on approval
- [x] User receives Socket.io notifications
- [x] Admin receives deposit-review-required alerts
- [x] Frontend build succeeds
- [x] Backend syntax valid
- [x] Error handling works
- [x] Edge cases covered (no transactions, new user, etc.)

## Troubleshooting

### Deposit shows error "pending_approval not defined"
**Solution**: Ensure Transaction model supports `depositApprovalRequired` field

### Admin doesn't see pending deposits
**Solution**: Check admin role in auth middleware, verify role is 'admin' or 'analyst'

### Flagged deposit never gets approved
**Solution**: Check Socket.io connection, verify admin endpoint is working

### AI risk score always high
**Solution**: Check user spending profile in DB, verify AI_MODEL_URL is correct

## Performance Notes

- AI analysis runs synchronously (< 500ms expected)
- Fallback scoring if AI model unavailable (< 50ms)
- Socket.io events emitted async
- No blocking operations during deposit processing

## Future Enhancements

1. **Machine Learning**: Replace rule-based with trained ML model
2. **Behavioral Biometrics**: Analyze typing patterns, device fingerprinting
3. **Time-based Limits**: Different thresholds for different times of day
4. **Geo-location**: Flag deposits from unusual locations
5. **Auto-approval SLA**: Auto-approve if admin doesn't review in 24hrs
6. **Deposit History**: Show user previous deposit statuses
7. **Appeal System**: Allow users to appeal rejected deposits
8. **Integration**: Connect to external KYC/AML services

## Support

For questions about the AI deposit verification system:
- Check transaction status via GET /api/transactions/:id
- View pending deposits via GET /api/transactions/deposits/pending
- Contact admin for manual review of rejected deposits
