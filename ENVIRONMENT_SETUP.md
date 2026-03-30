# Environment Setup Guide for Payment System

## Prerequisites

1. Node.js v16 or higher
2. MongoDB running locally or accessible via URI
3. Gmail account (for email functionality)
4. FinShield AI backend running on port 5000
5. FinShield AI frontend running on port 5173
6. FinShield AI model running on port 5001

## Environment Variable Setup

### Step 1: Generate Encryption Key

Run this command in Node.js to generate a secure 32-byte encryption key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

This will output something like:
```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0
```

Copy this value - you'll use it for `ENCRYPTION_KEY` in `.env`

### Step 2: Gmail App Password Setup

Gmail requires an "App Password" for third-party applications (not your regular password).

**Steps**:
1. Go to https://myaccount.google.com/security
2. Enable "2-Step Verification" if not already enabled
3. Scroll down to "App passwords"
4. Select "Mail" and "Windows Computer" (or appropriate device)
5. Gmail will generate a 16-character password
6. Copy this password - use it for `EMAIL_PASSWORD` in `.env`
7. Use your Gmail address for `EMAIL_USER` (e.g., yourname@gmail.com)

### Step 3: Update .env File

Edit `backend/.env` and fill in the following:

```env
# Encryption (required for CVV security)
ENCRYPTION_KEY=<paste-your-32-byte-hex-key-here>

# Email (required for OTP and receipts)
EMAIL_USER=<your-gmail-address>
EMAIL_PASSWORD=<your-16-char-gmail-app-password>
```

**Example .env**:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/finshield
JWT_SECRET=finshield-secret-key-change-in-production
AI_MODEL_URL=http://localhost:5001
FRONTEND_URL=http://localhost:5173
ENCRYPTION_KEY=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0
EMAIL_USER=yourname@gmail.com
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
```

## Installation & Running

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Start MongoDB

```bash
# On Windows with MongoDB installed as service:
net start MongoDB

# Or run MongoDB directly:
mongod --dbpath C:\path\to\data
```

### 3. Start Backend Server

```bash
cd backend
npm run dev
```

You should see:
```
✅ MongoDB Connected
🚀 Server running on port 5000
```

### 4. Start Frontend

```bash
cd frontend
npm run dev
```

You should see:
```
VITE v... ready in ... ms

➜  Local:   http://localhost:5173/
```

### 5. Start AI Model (if not already running)

```bash
cd ai-model
python app.py
```

You should see:
```
Running on http://127.0.0.1:5001
```

## Testing Email Setup

Create a test script to verify email is working:

**`test-email.js`**:
```javascript
const nodemailer = require('nodemailer');
require('dotenv').config();

async function testEmail() {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER,  // Send to yourself
      subject: 'FinShield Email Test',
      html: '<h1>Email Configuration is Working!</h1><p>If you see this, email setup is correct.</p>'
    });
    
    console.log('✅ Email sent successfully:', info.messageId);
  } catch (error) {
    console.error('❌ Email failed:', error.message);
  }
}

testEmail();
```

Run it:
```bash
node test-email.js
```

## Testing Encryption Setup

Create a test script to verify encryption is working:

**`test-encryption.js`**:
```javascript
const { encrypt, decrypt, generatePin } = require('./utils/encryption');

// Test encryption
const cvv = '123';
const encrypted = encrypt(cvv);
console.log('Original:', cvv);
console.log('Encrypted:', encrypted);
console.log('Decrypted:', decrypt(encrypted));

// Test PIN generation
console.log('Generated PIN:', generatePin());
console.log('Generated PIN:', generatePin());
console.log('Generated PIN:', generatePin());

// All should be different
```

Run it:
```bash
cd backend
node -e "require('./utils/encryption.js')"
```

## Troubleshooting

### Email not sending

**Problem**: "Invalid login: 535-5.7.8 Username and password not accepted"

**Solution**:
1. Ensure you're using an "App Password", not your regular Gmail password
2. App Password must be 16 characters with spaces
3. Check if 2-Step Verification is enabled on your account
4. Try generating a new App Password

### Encryption key errors

**Problem**: "Encryption error: TypeError: Invalid IV length"

**Solution**:
1. Ensure ENCRYPTION_KEY is a valid 32-byte hex string (64 characters)
2. Regenerate the key using the Node command provided
3. Restart the server after updating .env

### MongoDB connection errors

**Problem**: "MongoDB Connection Error: ECONNREFUSED"

**Solution**:
1. Ensure MongoDB service is running: `net start MongoDB`
2. Check MongoDB URI in .env is correct
3. Verify MongoDB port is 27017 (default)

### AI Model connection errors

**Problem**: "AI Model communication error: ECONNREFUSED"

**Solution**:
1. Start the AI model server: `python ai-model/app.py`
2. Verify it's running on port 5001
3. Check `AI_MODEL_URL` in .env is `http://localhost:5001`

## Security Checklist

- [ ] Generated unique ENCRYPTION_KEY
- [ ] Set up Gmail App Password (not regular password)
- [ ] Updated .env with both values
- [ ] MongoDB running and accessible
- [ ] AI Model running on port 5001
- [ ] Backend running on port 5000
- [ ] Frontend running on port 5173
- [ ] Tested email sending
- [ ] Tested encryption/decryption
- [ ] All dependencies installed

## Production Deployment Notes

### Before deploying to production:

1. **Change JWT_SECRET**: Generate a new strong secret
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. **Use environment-specific .env**:
   - Create `.env.production` for production values
   - Never commit `.env` with real credentials

3. **Enable HTTPS**: 
   - Encryption keys must be transmitted over HTTPS only
   - Use SSL certificate on production server

4. **Use Redis for OTP**:
   - Replace in-memory OTP store with Redis
   - Current implementation uses Map (not persistent across restarts)

5. **Database backups**:
   - Set up MongoDB backups
   - Encrypt sensitive data at rest

6. **Email service**:
   - Consider using SendGrid or AWS SES for production
   - Gmail has rate limits (500/day)

7. **API Rate Limiting**:
   - Add rate limiting to prevent abuse
   - Especially on transaction and OTP endpoints

## Performance Optimization

### Database Indexes (Already Applied)

```javascript
// Transactions collection
db.transactions.createIndex({ userId: 1, timestamp: -1 })
db.transactions.createIndex({ status: 1 })
db.transactions.createIndex({ paymentStatus: 1 })
db.transactions.createIndex({ amount: 1 })
db.transactions.createIndex({ type: 1 })
db.transactions.createIndex({ recipientAccount: 1 })
```

These ensure fast queries for:
- User transaction history
- Limit checks
- Receipt generation
- Refund lookups

### Caching Recommendations

Consider adding Redis caching for:
- Account limits (cache for 24 hours)
- Recipient lookups (cache for 1 hour)
- User profiles (cache for 1 hour)

## Monitoring & Logging

### Key Endpoints to Monitor

```bash
# Health check
curl http://localhost:5000/api/health

# Check MongoDB connection
curl http://localhost:5000/api/health

# Test transaction creation
curl -X POST http://localhost:5000/api/transactions \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"amount": 100, "type": "transfer", "recipientAccount": "ACC123"}'
```

### Common Issues to Monitor

1. **Payment timeouts**: Monitor AI model response time
2. **Email delivery failures**: Track OTP and receipt emails
3. **Encryption errors**: Monitor for encryption/decryption failures
4. **Database locks**: Watch for concurrent transaction conflicts
5. **Rate limiting**: Monitor for abuse attempts

---

**Setup Complete!** ✅

Your payment system is now ready for:
- ✅ Secure CVV storage with encryption
- ✅ OTP verification for large transfers
- ✅ Email receipts and notifications
- ✅ Account limits enforcement
- ✅ Transaction refunds
- ✅ Real-time WebSocket updates

For any issues, check the logs in `/backend/logs` or the console output.
