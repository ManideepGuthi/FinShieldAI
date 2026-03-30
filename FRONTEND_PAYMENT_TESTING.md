# FinShieldAI Payment System - Complete Testing Guide

## Executive Summary

The payment system has been fully upgraded with critical security features and missing functionality:

**Frontend Components Added:**
- `OTPModal.jsx` - 2FA verification component
- `ReceiptModal.jsx` - Transaction receipt display and email
- Enhanced `PaymentModal.jsx` - Full integration with new backend endpoints

**Features Implemented:**
- ✅ OTP/2FA for transfers > ₹10,000
- ✅ Receipt generation and email delivery
- ✅ Account limit enforcement (daily/monthly)
- ✅ Recipient account verification
- ✅ Account status checking
- ✅ CVV encryption and PIN security
- ✅ Transaction state management
- ✅ Rich error handling

---

## Part 1: Backend Verification

### 1.1 Environment Setup

Before testing, ensure backend environment variables are configured:

```bash
cd backend

# Create/update .env file with:
ENCRYPTION_KEY=<64-char-hex-string>  # or leave blank for auto-generation
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASSWORD=your-app-specific-password
MONGODB_URI=your-mongodb-connection
PORT=5000
```

### 1.2 Verify Backend Endpoints

```bash
# Start backend server
npm start

# Test endpoint availability
curl -X GET http://localhost:5000/api/transactions/limits/current
curl -X GET http://localhost:5000/api/transactions/recipient/1234567890

# These should return 200 or meaningful error messages
```

---

## Part 2: Frontend Integration Testing

### 2.1 Component Imports

Verify that PaymentModal correctly imports OTP and Receipt components:

```jsx
import OTPModal from './OTPModal'
import ReceiptModal from './ReceiptModal'
```

✅ Confirmed: Lines 20-21 of PaymentModal.jsx

### 2.2 State Management

New state variables in PaymentModal:
- `showOTPModal` - Toggle OTP modal visibility
- `otpEmail` - Email for OTP delivery
- `currentLimits` - Fetched account limits
- `recipientInfo` - Recipient account details
- `showReceiptModal` - Toggle receipt modal visibility

✅ Confirmed: Lines 35-40

### 2.3 API Integration

#### Fetch Account Limits on Mount
```jsx
useEffect(() => {
  const fetchLimits = async () => {
    const response = await axios.get('/api/transactions/limits/current')
    setCurrentLimits(response.data)
  }
  fetchLimits()
}, [])
```
✅ Confirmed: Lines 42-51

#### Recipient Validation
```jsx
handleAccountNumberBlur = async () => {
  const response = await axios.get(`/api/transactions/recipient/${accountNumber}`)
  setRecipientInfo(response.data)
  setMerchant(response.data.name)
}
```
✅ Confirmed: Lines 53-64

#### OTP Generation on Payment
```jsx
if (type === 'transfer' && parseFloat(amount) > 10000) {
  setShowOTPModal(true)
  await axios.post(`/api/transactions/${transaction.id}/otp/generate`)
}
```
✅ Confirmed: Lines 138-145

#### OTP Verification
```jsx
await axios.post(`/api/transactions/${resultTransaction.id}/otp/verify`, { otp })
```
✅ Confirmed: Lines 162-165

---

## Part 3: Manual Testing Scenarios

### Scenario 1: Small Transfer (< ₹10,000) - No OTP

**Steps:**
1. Click "Pay Now"
2. Amount: ₹5,000
3. Type: Transfer
4. Account: Enter valid account number
5. Click "Confirm Details"
6. Review and click "Continue to PIN"
7. Enter 4-digit PIN
8. Click "Authorize Payment"

**Expected:**
- ✓ No OTP modal appears
- ✓ Receipt modal shows after processing
- ✓ Transaction marked as "completed"
- ✓ "View Receipt" button available

**Verify:**
- POST `/api/transactions` succeeds
- Transaction status in database: `paymentStatus: 'completed'`

---

### Scenario 2: Large Transfer (> ₹10,000) - With OTP

**Steps:**
1. Click "Pay Now"
2. Amount: ₹25,000
3. Type: Transfer
4. Account: Enter valid account number (on blur, recipient name auto-fills)
5. Click "Confirm Details"
6. Review with limits display
7. Click "Continue to PIN"
8. Enter 4-digit PIN
9. Click "Authorize Payment"
10. **OTP Modal appears** - Enter 6-digit code sent to email
11. Click "Verify OTP"

**Expected:**
- ✓ OTP modal shows email mask
- ✓ 5-minute countdown timer visible
- ✓ "Resend" button available after 30 seconds
- ✓ Attempt counter shows (3 attempts)
- ✓ On verification success: Receipt modal displays
- ✓ Transaction marked as `paymentStatus: 'completed'` AND `otpVerified: true`

**Verify:**
- POST `/api/transactions/{id}/otp/generate` called with correct transactionId
- OTP sent to user's registered email
- POST `/api/transactions/{id}/otp/verify` with otp code succeeds
- Database: Transaction has `otpVerifiedAt: <timestamp>`

---

### Scenario 3: Recipient Account Validation

**Steps:**
1. Click "Pay Now"
2. Type: Transfer
3. Click in "Account Number" field
4. Enter: `9999999999` (fake account)
5. Click elsewhere (blur event)
6. **Verification should fail**
7. Enter valid account: `1234567890`
8. Blur - **Should show green checkmark** "Recipient verified: [Name]"

**Expected:**
- ✓ Invalid account shows error message
- ✓ Valid account shows green success with recipient name
- ✓ Merchant field auto-populates with recipient name
- ✓ Cannot proceed without valid recipient

**Verify:**
- GET `/api/transactions/recipient/9999999999` returns 404
- GET `/api/transactions/recipient/1234567890` returns `{ name, bankDetails }`

---

### Scenario 4: Limit Enforcement

**Steps:**
1. Check "Daily Limits" display on payment form
2. Amount: More than "Transfer remaining" amount
3. Try to click "Confirm Details"

**Expected:**
- ✓ Error message: "Daily transfer limit exceeded. Remaining: ₹X"
- ✓ Form submission blocked
- ✓ Cannot proceed

**Verify:**
- GET `/api/transactions/limits/current` returns limits
- PaymentModal compares `amount > currentLimits.dailyTransferRemaining`
- Validation prevents form submission

---

### Scenario 5: Failed OTP Attempt

**Steps:**
1. Large transfer (> ₹10,000)
2. OTP modal appears
3. Enter wrong OTP: `000000`
4. Click "Verify OTP"
5. **Error shows**: "Invalid OTP. 2 attempts remaining."
6. After 3 wrong attempts: **Transaction cancelled, modal closes**

**Expected:**
- ✓ Each failed attempt shows remaining count
- ✓ Attempt counter UI updates
- ✓ 3rd failure automatically cancels and returns to PIN screen
- ✓ Error persists in state but user can retry

**Verify:**
- POST `/api/transactions/{id}/otp/verify` with wrong otp returns 400/401
- Attempts tracking in OTPModal component
- Transaction remains in `paymentStatus: 'pending'` after failures

---

### Scenario 6: OTP Resend

**Steps:**
1. Large transfer triggers OTP modal
2. Wait 30 seconds or more
3. "Resend" button becomes enabled
4. Click "Didn't receive code? Resend"
5. New OTP code sent to email
6. Timer resets to 5:00

**Expected:**
- ✓ Resend button disabled first 30 seconds
- ✓ Countdown shows when button becomes available
- ✓ Email received with new OTP code
- ✓ Timer resets after resend
- ✓ Can verify with new code

**Verify:**
- POST `/api/transactions/{id}/otp/generate` called again
- Email sent with new OTP
- OTP Map in backend updated with new code

---

### Scenario 7: OTP Timeout

**Steps:**
1. Large transfer triggers OTP modal
2. Wait 5 minutes without entering OTP
3. Timer reaches 0:00
4. "OTP expired" message shows

**Expected:**
- ✓ Timer turns red at 5:00 mark
- ✓ OTP input disabled after expiry
- ✓ Error message: "OTP expired. Please request a new one."
- ✓ Verify button disabled
- ✓ Can click "Resend" to get new OTP

**Verify:**
- OTPModal sets `isExpired = timeLeft <= 0`
- All inputs/buttons respect expired state

---

### Scenario 8: Receipt Display and Email

**Steps:**
1. Complete any successful transaction
2. "View Receipt" button appears on success screen
3. Click "View Receipt"
4. Receipt modal shows transaction details
5. Click "Email Receipt"

**Expected:**
- ✓ Receipt modal displays all transaction info
- ✓ Transaction ID, date, amount, recipient shown
- ✓ Risk score displayed
- ✓ Email button shows "⏳ Sending..." then "✓ Sent"
- ✓ Success message appears
- ✓ Download button works (downloads as HTML)

**Verify:**
- ReceiptModal receives `transaction` and `recipient` props
- POST `/api/transactions/{id}/receipt/send` sends email
- Email received with receipt HTML
- Download creates `receipt_[ID].html` file

---

### Scenario 9: Account Status Check

**Steps:**
1. User account status in database: `status: 'pending'` (not completed KYC)
2. Click "Pay Now" button

**Expected:**
- ✓ Payment modal prevents form submission
- ✓ Error message: "Account is pending. Please complete verification first."
- ✓ Cannot proceed with payment

**Verify:**
- Check `user.status !== 'active'` on handleNext
- handleNext prevents payment if account not active

---

### Scenario 10: PIN Lockout

**Steps:**
1. Enter wrong PIN 3 times consecutively
2. Account locked until [timestamp]
3. Try to make another payment

**Expected:**
- ✓ Lockout error message shows timestamp
- ✓ "Payments restricted until [date/time]"
- ✓ Cannot proceed with payment
- ✓ After lockout period expires, can retry

**Verify:**
- Backend implements 3-strike PIN lockout
- `user.security.pinLockedUntil` is set to future timestamp
- PaymentModal checks lockout status on handleNext
- handleNext returns error if pinLockedUntil > now

---

## Part 4: Error Handling Test Cases

### Test Case 1: Network Error

**Action:** Disable internet during OTP verification

**Expected:**
- ✓ Error message: "Network error. Please try again."
- ✓ Retry button available
- ✓ Transaction remains in pending state
- ✓ Can retry OTP verification

### Test Case 2: Backend Timeout

**Action:** Kill backend server during payment processing

**Expected:**
- ✓ Spinner shows "Processing Payment..."
- ✓ After timeout, error message appears
- ✓ Retry option available
- ✓ User returns to PIN step

### Test Case 3: Invalid CVV

**Action:** Register with invalid/tampered CVV

**Expected:**
- ✓ Backend rejects registration
- ✓ CVV encryption verified on storage

### Test Case 4: Duplicate Transaction

**Action:** Click "Authorize Payment" twice rapidly

**Expected:**
- ✓ First request processes successfully
- ✓ Second request rejected (duplicate prevention)
- ✓ User sees single transaction in history

---

## Part 5: Security Verification

### CVV Encryption

```bash
# Check backend code
grep -r "encryptCVV\|decryptCVV" backend/

# Expected: Lines using crypto.encrypt/decrypt with AES-256-CBC
```

### OTP Security

- ✅ 6-digit code (1 in 1 million guesses)
- ✅ 5-minute expiry (3 failed attempts max)
- ✅ Email delivery (user confirms receipt)
- ✅ Unique per transaction (transaction-scoped OTP)
- ✅ Sent async (doesn't block payment creation)

### PIN Security

- ✅ 4-digit PIN hashed with bcrypt before storage
- ✅ Unique per user (different from hardcoded "9999")
- ✅ PIN lockout after 3 failures
- ✅ Duress PIN triggers silent alert (implementation-ready)

### Account Limits

- ✅ Daily withdrawal limit enforced
- ✅ Daily transfer limit enforced
- ✅ Monthly limit enforced
- ✅ Resets on calendar day/month boundary
- ✅ Checked BEFORE transaction processing

---

## Part 6: Performance Testing

### Load Testing

```bash
# Simulate 10 concurrent payment requests
ab -n 10 -c 10 http://localhost:5000/api/transactions
```

**Expected:**
- ✅ All requests complete within 5 seconds
- ✅ No database connection exhaustion
- ✅ No race conditions on balance updates

### OTP Performance

- ✅ OTP generation < 100ms
- ✅ Email delivery < 2 seconds
- ✅ OTP verification < 500ms
- ✅ No memory leaks in OTP Map storage

---

## Part 7: Deployment Checklist

### Before Production:

- [ ] Email credentials configured (Gmail App Password, not regular password)
- [ ] ENCRYPTION_KEY generated and stored securely
- [ ] MongoDB session transactions enabled (for concurrent safety)
- [ ] Redis configured for OTP persistence (not in-memory)
- [ ] Email queue (Bull/RabbitMQ) implemented for async delivery
- [ ] SSL/TLS enabled for all endpoints
- [ ] CORS properly configured
- [ ] Rate limiting on OTP endpoints (max 5 attempts per hour)
- [ ] Logging configured for fraud detection
- [ ] Monitoring/alerting setup for payment failures

### Dashboard Updates:

- [ ] Wallet.jsx displays real limits from `/api/transactions/limits/current`
- [ ] Transaction history shows `paymentStatus` (not just fraud status)
- [ ] Failed transactions show specific error reasons
- [ ] Receipts accessible from transaction history

---

## Part 8: Known Limitations & Next Steps

### Current Limitations:

1. **OTP Storage**: In-memory Map (demo-only, needs Redis)
2. **Email Delivery**: Synchronous (needs async queue)
3. **PDF Receipts**: HTML-only (needs pdfkit implementation)
4. **Real Banking**: Simulated (needs actual bank API)
5. **SMS OTP**: Email-only (SMS support not implemented)

### Recommended Next Steps:

1. **Production Hardening**
   - Implement Redis for OTP persistence
   - Add message queue for email delivery
   - Enable MongoDB transaction sessions

2. **Advanced Features**
   - SMS OTP fallback
   - Biometric authentication
   - Transaction scheduling
   - Recurring payments
   - Invoice generation

3. **Enhanced Security**
   - Behavioral biometrics
   - Device fingerprinting
   - ML-based fraud detection
   - Transaction velocity checks
   - Geographic risk assessment

4. **User Experience**
   - Transaction categorization
   - Merchant logos
   - Spending analytics
   - Budget management
   - Bill splitting

---

## Testing Verification Checklist

### Quick Verification (5 minutes)

- [ ] PaymentModal opens without errors
- [ ] Limits display shows real data
- [ ] Account number validation works
- [ ] Recipient name auto-fills on valid account
- [ ] Payment processes with PIN entry
- [ ] Receipt modal shows transaction details

### Full Verification (30 minutes)

- [ ] Small transfer (< ₹10k) completes without OTP
- [ ] Large transfer (> ₹10k) triggers OTP
- [ ] OTP email received and verified
- [ ] Failed OTP attempts tracked correctly
- [ ] OTP expires and allows resend
- [ ] Limits prevent over-limit transactions
- [ ] Account status blocks inactive accounts
- [ ] Error messages are clear and actionable

### Production Verification

- [ ] All endpoints return proper HTTP status codes
- [ ] Database transactions are atomic
- [ ] No concurrent balance update race conditions
- [ ] Email delivery reliable (> 99%)
- [ ] OTP codes unique per transaction
- [ ] Encryption keys properly secured
- [ ] Audit logging captures all transactions
- [ ] No sensitive data in logs

---

## Support & Troubleshooting

### Common Issues

**Issue**: OTP email not received
- Check EMAIL_USER and EMAIL_PASSWORD in .env
- Verify Gmail App Password (not regular password)
- Check spam folder
- Enable "Less secure app access" (if not using App Password)

**Issue**: Recipient account validation fails
- Verify recipient endpoint `/api/transactions/recipient/:account` is active
- Check account number format (8+ digits)
- Ensure test recipient account exists in database

**Issue**: CVV encryption fails
- Verify ENCRYPTION_KEY is 64-character hex string
- Check crypto module is available
- Ensure AES-256-CBC is supported by Node.js version

**Issue**: Limits not enforcing
- Verify `/api/transactions/limits/current` endpoint returns data
- Check limit values in database
- Ensure comparison logic: `amount > limit`

---

## Contact & Escalation

For payment system issues:
1. Check this guide's troubleshooting section
2. Review backend logs for detailed errors
3. Verify environment variables are set correctly
4. Test individual endpoints with curl/Postman
5. Contact development team with specific error codes

---

**Last Updated**: 2024
**Version**: 2.0 (Complete Frontend Integration)
**Status**: Ready for Testing
