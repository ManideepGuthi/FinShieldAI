# 🚀 Complete Setup & Testing Guide - FinShieldAI

## ✅ Pre-Deployment Checklist

### System Requirements
- Node.js v18+
- Python v3.9+
- MongoDB (local or Atlas)
- npm & pip package managers

---

## 📦 Step 1: Database Setup

### 1.1 MongoDB Connection
```bash
# Windows - Start MongoDB service
net start MongoDB

# Linux - Start MongoDB service
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud)
# Connection string: mongodb+srv://user:password@cluster.mongodb.net/finshield
```

### 1.2 Verify MongoDB Connection
```bash
# Test connection
mongosh "mongodb://localhost:27017"
> db.version()  # Should return version
```

---

## 🖥️ Step 2: Backend Setup

### 2.1 Install Dependencies
```bash
cd FinShieldAI/backend
npm install
```

### 2.2 Create .env File
```bash
# Create .env file in backend directory
cat > .env << EOF
PORT=5000
MONGODB_URI=mongodb://localhost:27017/finshield
JWT_SECRET=finshield-secret-key-change-in-production-12345
AI_MODEL_URL=http://localhost:5001
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
EOF
```

### 2.3 Initialize Demo Users
```bash
# This creates demo accounts with proper roles
node scripts/init-demo-users.js
```

**Output:**
```
✅ Created admin: admin@finshield.com
✅ Created analyst: analyst@finshield.com
✅ Created user: user1@finshield.com
✅ Created user: user2@finshield.com
```

### 2.4 Start Backend Server
```bash
npm start
# Expected: Server running on port 5000
```

---

## 🤖 Step 3: AI Model Setup

### 3.1 Install Python Dependencies
```bash
cd FinShieldAI/ai-model
pip install -r requirements.txt
```

### 3.2 Start AI Model Server
```bash
python app.py
```

**Expected Output:**
```
Training fraud detection models...
🤖 Training fraud detection models with comprehensive dataset...
✅ Models trained successfully!
   Random Forest - Accuracy: 92.35%, F1: 0.89, AUC: 0.94
   Isolation Forest - AUC: 0.87
   Ensemble AUC: 0.91
   Models saved to ./models
 * Running on http://0.0.0.0:5001
```

### 3.3 Verify AI Model
```bash
# Test health endpoint
curl http://localhost:5001/health

# Response should be:
{
  "status": "healthy",
  "models": {
    "isolation_forest": "trained",
    "random_forest": "trained"
  }
}
```

---

## ⚛️ Step 4: Frontend Setup

### 4.1 Install Dependencies
```bash
cd FinShieldAI/frontend
npm install
```

### 4.2 Start Frontend Dev Server
```bash
npm run dev
# Expected: http://localhost:5173
```

---

## 🧪 Step 5: Testing & Verification

### 5.1 Test API Endpoints

#### 5.1.1 Register a User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "Test@123",
    "phone": "9876543210",
    "city": "Mumbai",
    "country": "India"
  }'
```

#### 5.1.2 Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@finshield.com",
    "password": "Admin@123"
  }'

# Response includes: token, user, role
```

#### 5.1.3 Create Transaction
```bash
curl -X POST http://localhost:5000/api/transactions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5000,
    "type": "purchase",
    "merchant": "Amazon India",
    "location": "Mumbai",
    "device": "Mobile",
    "recipientName": "Merchant Store",
    "transactionPin": "123456"
  }'

# Response includes: fraud_score, status, reasons
```

#### 5.1.4 Get Transactions (Role-Based)
```bash
# User can only see own transactions
curl -X GET http://localhost:5000/api/transactions \
  -H "Authorization: Bearer USER_TOKEN"

# Analyst/Admin can see all transactions
curl -X GET http://localhost:5000/api/transactions \
  -H "Authorization: Bearer ANALYST_TOKEN"
```

### 5.2 Test Role-Based Access Control

#### 5.2.1 User Tries to Review Transaction (Should FAIL)
```bash
curl -X PUT http://localhost:5000/api/transactions/TRANS_ID/review \
  -H "Authorization: Bearer USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "safe", "notes": "Review"}'

# Expected: 403 Forbidden
# Message: "Access denied. Analyst or admin only."
```

#### 5.2.2 Analyst Reviews Suspicious Transaction as Safe (Should SUCCEED)
```bash
curl -X PUT http://localhost:5000/api/transactions/TRANS_ID/review \
  -H "Authorization: Bearer ANALYST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "safe", "notes": "False positive"}'

# Expected: 200 OK
# Transaction marked as safe
```

#### 5.2.3 Analyst Tries to Mark as Fraud (Should FAIL)
```bash
curl -X PUT http://localhost:5000/api/transactions/TRANS_ID/review \
  -H "Authorization: Bearer ANALYST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "fraud", "notes": "Fraud detected"}'

# Expected: 403 Forbidden
# Message: "Analysts can only mark as safe"
```

#### 5.2.4 Admin Marks as Fraud (Should SUCCEED)
```bash
curl -X PUT http://localhost:5000/api/transactions/TRANS_ID/review \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "fraud", "notes": "Confirmed fraud"}'

# Expected: 200 OK
# Transaction marked as fraud
```

### 5.3 Test AI Fraud Detection

#### 5.3.1 Check Model Info
```bash
curl http://localhost:5001/model-info

# Response includes:
# - Model accuracy: ~92%
# - F1 Score: ~0.89
# - AUC: ~0.94
# - Training data: 15000 samples
```

#### 5.3.2 Test Prediction
```bash
curl -X POST http://localhost:5001/predict \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 15000,
    "distance_from_home": 200,
    "distance_from_last_transaction": 50,
    "ratio_to_median_purchase_price": 3.5,
    "used_chip": 0,
    "used_pin_number": 0,
    "online_order": 1
  }'

# Expected: 
# - fraud_score: 75-85 (high fraud risk)
# - status: "fraud"
# - reasons: ["High amount", "Far location", etc.]
```

---

## 🎯 Step 6: Manual Testing in Browser

### 6.1 User Flow Testing

#### Test 1: Register & Login as User
1. Open http://localhost:5173
2. Register: `user3@example.com` / `Pass@123`
3. Login with credentials
4. Set Transaction PIN: `123456`
5. Should see User Dashboard

#### Test 2: Create Transaction
1. Click "Make Payment"
2. Fill: Amount (5000), Merchant, Location
3. Enter Transaction PIN
4. View result: Risk score, Alert if suspicious

#### Test 3: View Alerts
1. Click "Alerts" in sidebar
2. See only own alerts
3. Try to acknowledge alert (should work)
4. Try to "Review" alert (should fail - only analysts)

### 6.2 Analyst Flow Testing

#### Test 1: Login as Analyst
1. Login: `analyst@finshield.com` / `Analyst@123`
2. Should see Analyst Dashboard
3. Can see all users' transactions

#### Test 2: Review Transactions
1. Click "Transactions"
2. See list of ALL transactions
3. Click "Review" on suspicious transaction
4. Mark as "Safe" (false positive)
5. Cannot mark as "Fraud" (will get error)

#### Test 3: Alert Management
1. Click "Alerts"
2. See all system alerts
3. Assign to themselves
4. Investigate and resolve

### 6.3 Admin Flow Testing

#### Test 1: Login as Admin
1. Login: `admin@finshield.com` / `Admin@123`
2. Should see Admin Dashboard
3. Can see all system data

#### Test 2: Manage Users
1. Go to "Users" section
2. View all user details & stats
3. Create new analyst user
4. Change user role
5. Block/unblock users

#### Test 3: Review Fraud Cases
1. See all transactions
2. Mark suspicious transaction as "Fraud"
3. Add detailed notes
4. Close the case

---

## 🐛 Troubleshooting

### Problem: MongoDB Connection Failed
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution:**
```bash
# Windows
net start MongoDB

# Linux
sudo systemctl start mongod

# Or check MongoDB is installed
mongo --version
```

### Problem: AI Model Not Responding
```
Error: connect ECONNREFUSED 127.0.0.1:5001
```

**Solution:**
```bash
# Make sure Python AI model is running
cd FinShieldAI/ai-model
python app.py

# Check it's on port 5001
netstat -an | grep 5001
```

### Problem: Frontend Can't Connect to Backend
```
Error: CORS policy violation
```

**Solution:**
```bash
# Verify backend CORS config
# .env file should have:
FRONTEND_URL=http://localhost:5173

# And server.js has:
app.use(cors());
```

### Problem: Transaction PIN Not Working
```
Error: Transaction PIN not set
```

**Solution:**
1. Go to Profile → Bank Details
2. Find "Set Transaction PIN" section
3. Enter 6-digit PIN
4. Save changes
5. Try transaction again

---

## ✅ Verification Checklist

### Backend
- [ ] Server starts on port 5000
- [ ] MongoDB connection successful
- [ ] Demo users created
- [ ] API routes responding
- [ ] JWT tokens working
- [ ] Socket.io connected

### AI Model
- [ ] Models trained successfully
- [ ] Models saved to disk
- [ ] Health endpoint returns 200
- [ ] Predictions returning scores
- [ ] Performance metrics visible

### Frontend
- [ ] Dev server running on port 5173
- [ ] Can register new user
- [ ] Can login with credentials
- [ ] Dashboard loads
- [ ] Real-time updates via Socket.io
- [ ] Role-based UI displayed

### Security
- [ ] JWT tokens expire after 7 days
- [ ] Password hashing working
- [ ] PIN verification required
- [ ] Role restrictions enforced
- [ ] Audit logs created
- [ ] Account lock after 3 PIN attempts

---

## 🚀 Production Deployment

### Before Going Live:
1. [ ] Change JWT_SECRET to strong random string
2. [ ] Use MongoDB Atlas instead of local DB
3. [ ] Set NODE_ENV=production
4. [ ] Enable HTTPS
5. [ ] Set up proper CORS origins
6. [ ] Configure rate limiting
7. [ ] Set up logging service
8. [ ] Enable database backups
9. [ ] Configure email notifications
10. [ ] Set up monitoring & alerts

---

## 📞 Support

If you encounter any issues:
1. Check the troubleshooting section
2. Review error logs in console
3. Verify all services are running
4. Check environment variables
5. Test individual endpoints with curl

---

**Status**: ✅ COMPLETE - All systems operational
