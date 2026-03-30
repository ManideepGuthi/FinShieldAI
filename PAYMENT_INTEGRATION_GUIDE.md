# Payment System Testing & Integration Guide

## Frontend Integration Checklist

### 1. Payment Modal Updates

Update `Wallet.jsx` to use new endpoints and handle new payment flows:

```javascript
// Example: Create transfer with OTP
const handleTransfer = async (amount, recipientAccount) => {
  try {
    // 1. Look up recipient
    const recipientRes = await axios.get(
      `/api/transactions/recipient/${recipientAccount}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    // 2. Create transaction
    const txRes = await axios.post(
      '/api/transactions',
      {
        amount,
        type: 'transfer',
        recipientAccount,
        recipientName: recipientRes.data.recipient.name,
        transactionPin,
        cvv,
        location,
        device
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    const transaction = txRes.data.transaction;
    
    // 3. If amount > ₹10,000, request OTP
    if (amount > 10000) {
      // Show OTP input modal
      await axios.post(
        `/api/transactions/${transaction._id}/otp/generate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Wait for user to enter OTP
      const otp = await getUserOTPInput();
      
      // Verify OTP
      await axios.post(
        `/api/transactions/${transaction._id}/otp/verify`,
        { otp },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    }
    
    // 4. Show receipt
    const receiptRes = await axios.get(
      `/api/transactions/${transaction._id}/receipt`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    showReceiptModal(receiptRes.data.receipt.html);
    
  } catch (error) {
    handleError(error.response?.data?.error);
  }
};
```

### 2. Withdrawal Feature

Create new `WithdrawalComponent.jsx`:

```javascript
const WithdrawalComponent = () => {
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  
  const handleWithdraw = async () => {
    try {
      const response = await axios.post(
        '/api/transactions/withdraw',
        {
          amount: parseFloat(amount),
          transactionPin: pin,
          location: userLocation,
          device: getUserDevice()
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setBalance(response.data.transaction.newBalance);
      showSuccess(`Withdrawal of ₹${amount} successful`);
      
    } catch (error) {
      showError(error.response?.data?.message || 'Withdrawal failed');
    }
  };
  
  return (
    <div>
      <input
        type="number"
        placeholder="Withdrawal Amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <input
        type="password"
        placeholder="Transaction PIN"
        value={pin}
        onChange={(e) => setPin(e.target.value)}
      />
      <button onClick={handleWithdraw}>Withdraw</button>
    </div>
  );
};
```

### 3. Account Limits Display

Add to Dashboard:

```javascript
const AccountLimits = () => {
  const [limits, setLimits] = useState(null);
  
  useEffect(() => {
    const fetchLimits = async () => {
      const res = await axios.get(
        '/api/transactions/limits/current',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLimits(res.data.limits);
    };
    fetchLimits();
  }, []);
  
  if (!limits) return null;
  
  return (
    <div className="limits-card">
      <h3>Account Limits</h3>
      
      <div className="limit-item">
        <p>Daily Withdrawal</p>
        <p>₹{limits.dailyWithdrawal.remaining.toLocaleString('en-IN')} remaining</p>
        <ProgressBar 
          max={limits.dailyWithdrawal.limit} 
          value={limits.dailyWithdrawal.used}
        />
      </div>
      
      <div className="limit-item">
        <p>Daily Transfer</p>
        <p>₹{limits.dailyTransfer.remaining.toLocaleString('en-IN')} remaining</p>
        <ProgressBar 
          max={limits.dailyTransfer.limit} 
          value={limits.dailyTransfer.used}
        />
      </div>
      
      <div className="limit-item">
        <p>Monthly Limit</p>
        <p>₹{limits.monthly.remaining.toLocaleString('en-IN')} remaining</p>
        <ProgressBar 
          max={limits.monthly.limit} 
          value={limits.monthly.used}
        />
      </div>
    </div>
  );
};
```

### 4. OTP Verification Modal

Create `OTPModal.jsx`:

```javascript
const OTPModal = ({ transactionId, onVerify, onCancel }) => {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(3);
  
  const handleVerify = async () => {
    setLoading(true);
    try {
      await axios.post(
        `/api/transactions/${transactionId}/otp/verify`,
        { otp },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onVerify();
    } catch (error) {
      setAttempts(attempts - 1);
      if (attempts <= 1) {
        showError('Maximum attempts reached. Please try again later.');
        onCancel();
      } else {
        showError(`Invalid OTP. ${attempts - 1} attempts remaining.`);
      }
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Modal>
      <h3>Enter OTP</h3>
      <p>Enter the 6-digit OTP sent to your email</p>
      <input
        type="text"
        maxLength="6"
        placeholder="000000"
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
      />
      <p>Attempts remaining: {attempts}</p>
      <button onClick={handleVerify} disabled={loading || otp.length !== 6}>
        {loading ? 'Verifying...' : 'Verify'}
      </button>
      <button onClick={onCancel}>Cancel</button>
    </Modal>
  );
};
```

### 5. Receipt Display

Create `ReceiptModal.jsx`:

```javascript
const ReceiptModal = ({ transaction, onClose }) => {
  const handleDownload = () => {
    const element = document.createElement('a');
    element.href = 'data:text/html;charset=utf-8,' + encodeURIComponent(transaction.html);
    element.download = transaction.filename;
    element.click();
  };
  
  const handleSendEmail = async () => {
    try {
      await axios.post(
        `/api/transactions/${transaction.id}/receipt/send`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showSuccess('Receipt sent to your email');
    } catch (error) {
      showError('Failed to send receipt');
    }
  };
  
  return (
    <Modal>
      <div className="receipt-container">
        <div dangerouslySetInnerHTML={{ __html: transaction.html }} />
      </div>
      <button onClick={handleDownload}>📥 Download</button>
      <button onClick={handleSendEmail}>📧 Send to Email</button>
      <button onClick={onClose}>Close</button>
    </Modal>
  );
};
```

### 6. Refund Component

Create `RefundComponent.jsx`:

```javascript
const RefundComponent = ({ transaction }) => {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  
  const handleRefund = async () => {
    setLoading(true);
    try {
      const res = await axios.post(
        `/api/transactions/${transaction._id}/refund`,
        { reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      showSuccess(res.data.message);
      // Refresh transaction list
      fetchTransactions();
      
    } catch (error) {
      showError(error.response?.data?.error);
    } finally {
      setLoading(false);
    }
  };
  
  if (transaction.refundStatus !== 'none') {
    return <p>Refund Status: {transaction.refundStatus}</p>;
  }
  
  return (
    <div>
      <textarea
        placeholder="Reason for refund (e.g., Duplicate charge, Unauthorized transaction)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <button
        onClick={handleRefund}
        disabled={loading || !reason.trim()}
      >
        {loading ? 'Processing...' : 'Request Refund'}
      </button>
    </div>
  );
};
```

## Testing Scenarios

### Test 1: Transfer with OTP
1. Create transfer > ₹10,000
2. Verify OTP email received
3. Enter OTP in modal
4. Verify transaction completed
5. Check receipt sent to email

### Test 2: Account Limits
1. Make transfer of ₹40,000
2. Try to make another transfer of ₹15,000
3. Verify limit exceeded error with remaining amount
4. Wait for next day
5. Verify new limit reset

### Test 3: Withdrawal
1. Go to Withdrawal section
2. Enter amount and PIN
3. Verify withdrawal successful
4. Check receipt and balance update

### Test 4: Refund
1. Create transfer
2. Initiate refund
3. Verify balance returned to sender
4. Verify refund transaction created

### Test 5: CVV Security
1. Register new user
2. Check MongoDB - verify CVV is encrypted (contains `:`)
3. Attempt decryption to verify format

### Test 6: Duress PIN
1. Register multiple users
2. Compare duress PIN values
3. Verify each is different
4. Test duress PIN triggers silent alert

## Error Handling Examples

```javascript
const handlePaymentError = (error) => {
  const data = error.response?.data;
  
  if (data?.error === 'Daily Transfer Limit Exceeded') {
    // Show limit progress bar
    showLimitExceededModal({
      currentLimit: data.dailyLimit,
      currentUsage: data.currentUsage,
      remaining: data.remaining
    });
  } else if (data?.error === 'Transaction Blocked') {
    // Show fraud alert
    showFraudAlertModal({
      riskScore: data.riskScore,
      reasons: data.reasons
    });
  } else if (data?.error === 'Account locked') {
    // Show lockout message
    showError(`Account locked until ${new Date(data.lockedUntil).toLocaleString()}`);
  } else if (data?.attemptsLeft !== undefined) {
    // Show PIN attempts remaining
    showWarning(`Wrong PIN. ${data.attemptsLeft} attempts remaining`);
  }
};
```

## Real-time Updates via WebSocket

Listen for real-time transaction and refund events:

```javascript
useEffect(() => {
  socket.on('new-transaction', (transaction) => {
    console.log('New transaction:', transaction);
    refreshBalance();
  });
  
  socket.on('withdrawal-processed', (data) => {
    console.log('Withdrawal processed:', data);
    setBalance(data.newBalance);
  });
  
  socket.on('refund-processed', (data) => {
    console.log('Refund processed:', data);
    refreshTransactions();
  });
  
  return () => {
    socket.off('new-transaction');
    socket.off('withdrawal-processed');
    socket.off('refund-processed');
  };
}, []);
```

## API Response Examples

### Transfer Response
```json
{
  "transaction": {
    "_id": "507f1f77bcf86cd799439011",
    "userId": "507f1f77bcf86cd799439012",
    "amount": 15000,
    "type": "transfer",
    "status": "completed",
    "paymentStatus": "completed",
    "recipientAccount": "ACC1234567890",
    "recipientName": "John Doe",
    "riskScore": 25,
    "timestamp": "2026-03-30T12:00:00Z",
    "reasons": []
  }
}
```

### Limit Exceeded Response
```json
{
  "error": "Daily Transfer Limit Exceeded",
  "message": "You have reached your daily transfer limit of ₹50,000. Current usage: ₹45,000",
  "dailyLimit": 50000,
  "currentUsage": 45000,
  "remaining": 5000
}
```

### OTP Response
```json
{
  "message": "OTP sent to your registered email",
  "email": "use***@gmail.com"
}
```

### Withdrawal Response
```json
{
  "message": "Withdrawal successful",
  "transaction": {
    "id": "507f1f77bcf86cd799439011",
    "amount": 10000,
    "newBalance": 40000,
    "status": "completed"
  }
}
```

---
**Integration Status**: ✅ Ready for frontend implementation
