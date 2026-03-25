# 🔐 Role-Based Access Control (RBAC) - Complete Implementation Guide

## Overview
Comprehensive role-based access control system for FinShieldAI with 4 distinct roles and granular permissions.

---

## 👥 Roles & Permissions Matrix

### 1. **USER ROLE** (Regular Account Holders)

#### Permissions:
- ✅ View own transactions
- ✅ View own alerts/warnings
- ✅ Acknowledge/dismiss personal alerts
- ✅ Update personal profile & preferences
- ✅ View personal bank details
- ✅ Set/change transaction PIN
- ✅ View personal dashboard & analytics
- ❌ View other users' data
- ❌ Review/approve transactions
- ❌ Create new accounts
- ❌ Access admin panel

#### API Access:
```
GET  /api/transactions              (own only)
GET  /api/transactions/:id          (own only)
POST /api/transactions              (create own)
GET  /api/alerts                    (own only)
GET  /api/alerts/:id                (own only)
PUT  /api/alerts/:id                (dismiss only)
GET  /api/auth/me
PUT  /api/auth/profile
PUT  /api/auth/bank-details
GET  /api/analytics/summary         (own only)
```

#### Transaction Limits:
- Daily Withdrawal: ₹50,000
- Daily Transfer: ₹100,000
- Monthly Total: ₹500,000

#### Key Features:
- Real-time fraud detection on transactions
- Instant alerts for suspicious activity
- PIN-based transaction security
- 3-attempt PIN lockout (24 hours)

---

### 2. **ANALYST ROLE** (Security Investigators)

#### Permissions:
- ✅ View ALL user transactions
- ✅ View ALL alerts
- ✅ Investigate suspicious transactions
- ✅ Mark false positive alerts
- ✅ Assign alerts to themselves
- ✅ View system analytics
- ✅ Generate fraud reports
- ✅ Block users temporarily
- ❌ Create new accounts/roles
- ❌ Classify as fraud (admin only)
- ❌ Permanently delete users
- ❌ Change system configuration

#### API Access:
```
GET  /api/transactions              (all users)
GET  /api/transactions/:id          (all users)
PUT  /api/transactions/:id/review   (suspicious→safe only)
GET  /api/alerts                    (all users)
GET  /api/alerts/:id                (all users)
PUT  /api/alerts/:id                (investigate, mark safe)
PUT  /api/alerts/:id/assign         (self-assign)
GET  /api/users                     (list)
GET  /api/users/:id                 (view details)
POST /api/users/:id/block           (temporary block)
POST /api/users/:id/unblock
GET  /api/analytics/summary
GET  /api/analytics/trends
GET  /api/analytics/risk-distribution
```

#### Operational Restrictions:
- **CAN**: Mark transactions as "safe" (false positive)
- **CANNOT**: Classify transactions as "fraud"
- **CAN**: Investigate and report
- **CANNOT**: Delete or modify user accounts

#### Dashboard Features:
- Alert management dashboard
- User transaction analysis
- Fraud risk trends
- Investigation logs
- Block/unblock user actions

---

### 3. **ADMIN ROLE** (System Administrators)

#### Permissions:
- ✅ Full system access
- ✅ View & manage ALL users
- ✅ Create/delete user accounts
- ✅ Assign/modify user roles
- ✅ Classify transactions as fraud
- ✅ Resolve all alerts
- ✅ Permanently block/suspend users
- ✅ Reset user passwords
- ✅ Reset user PINs
- ✅ View audit logs
- ✅ System configuration
- ✅ Approve KYC documents
- ✅ View all analytics

#### API Access:
```
GET  /api/users                     (all, with filters)
GET  /api/users/:id                 (full details + stats)
POST /api/users                     (create any role)
PUT  /api/users/:id                 (modify)
PUT  /api/users/:id/role            (change role)
PUT  /api/users/:id/status          (activate/suspend/inactive)
PUT  /api/users/:id/reset-pin       (force PIN reset)
PUT  /api/users/:id/reset-password  (temporary password)
DELETE /api/users/:id               (delete user)

GET  /api/transactions              (all)
PUT  /api/transactions/:id/review   (all statuses)

GET  /api/alerts                    (all)
PUT  /api/alerts/:id                (all actions)

GET  /api/audit-logs
GET  /api/system/config
```

#### Super Powers:
- Can classify any transaction as fraud
- Can permanently suspend accounts
- Can reset security credentials
- Can view complete audit trail
- Can manage admin panel

---

### 4. **DATA_SECURITY ROLE** (Compliance & KYC Officer)

#### Permissions:
- ✅ View ALL user KYC documents
- ✅ Approve/reject KYC verification
- ✅ View all transactions
- ✅ Generate compliance reports
- ✅ Access audit logs
- ✅ View data retention policies
- ❌ Create user accounts
- ❌ Delete users
- ❌ Access admin panel
- ❌ Modify system settings

#### API Access:
```
GET  /api/users                     (view only)
GET  /api/users/:id/kyc             (full KYC access)
PUT  /api/users/:id/kyc             (approve/reject)

GET  /api/transactions              (view only)
GET  /api/audit-logs
GET  /api/compliance/reports
```

---

## 🔐 Security Rules & Enforcement

### Transaction Review Rules
```javascript
// ANALYST can do:
- Suspicious → Safe (dismiss false positive)
- Investigation only (no fraud classification)

// ADMIN can do:
- Any classification change
- Mark as fraud (permanent record)
- Review and approve

// USER cannot:
- Review any transaction
- See other users' transactions
```

### Alert Resolution Rules
```javascript
// USER can:
- Dismiss (acknowledge) their own pending alerts

// ANALYST can:
- Investigate & mark as false positive
- Assign to themselves
- Change status to resolved (safe cases only)

// ADMIN can:
- Resolve any alert
- Classify as confirmed fraud
- Full control of alert lifecycle
```

### User Management Rules
```javascript
// Admin cannot:
- Delete their own account (prevents lockout)
- Delete other admins (only one admin minimum)

// Analyst can:
- Block user temporarily (max 24-72 hours)
- Cannot delete users

// Admin can:
- Permanently delete users
- Suspend accounts
- Reset credentials
```

---

## 🛡️ Enforced Authorization Checks

### Backend Middleware
```javascript
// auth.js middleware:
1. auth - Verify JWT token, check account status
2. adminOnly - Must be role: 'admin'
3. analystOrAdmin - Must be role: 'analyst' OR 'admin'
4. adminOrDataSecurityOnly - Must be role: 'admin' OR 'dataSecurity'
5. canCreateUser - Role-specific user creation rules
```

### Database Access Control
```javascript
// All queries filtered by:
1. req.user.role - Current user's role
2. req.user._id - User's ID
3. req.user.permissions - Role-based permissions

// Examples:
- Users see only their own transactions
- Analysts see all transactions
- Admins see everything
```

---

## 📋 Role Assignment Rules

### Who Can Create Users?
- **Admin**: Can create user, analyst, or dataSecurity roles
- **Self-Register**: Anyone can register as 'user' role
- **Analyst/DataSecurity**: Cannot create other roles
- **Users**: Cannot create any accounts

### Who Can Modify Roles?
- **Admin ONLY**: Can change any user's role
- **Self-modification**: Cannot change own role

### Who Can Delete Users?
- **Admin ONLY**: Can delete users (except themselves)
- **Analyst**: Cannot delete users
- **Users**: Cannot delete accounts (must contact admin)

---

## 🔍 Audit Logging

All sensitive operations are logged:

### Logged Actions:
```
- USER_LOGIN
- USER_LOGOUT
- USER_CREATED
- USER_UPDATED
- ROLE_CHANGED
- ACCOUNT_LOCKED
- ACCOUNT_UNLOCKED
- PIN_RESET
- PASSWORD_RESET
- TRANSACTION_REVIEWED
- ALERT_RESOLVED
- KYC_VERIFIED
- FRAUD_REPORTED
```

### Audit Log Fields:
- Actor (who performed action)
- Action (what was done)
- Target (who/what was affected)
- Changes (what changed)
- Timestamp
- IP Address
- User Agent

---

## 🚀 Implementation Examples

### Example 1: User Creates Transaction
```
1. User authenticates ✅
2. User ID extracted from JWT ✅
3. Backend retrieves user's transactions only ✅
4. AI model analyzes transaction ✅
5. Risk score generated ✅
6. Alert created if suspicious ✅
7. User notified via Socket.io ✅
```

### Example 2: Analyst Reviews Suspicious Transaction
```
1. Analyst authenticates ✅
2. Analyst role verified ✅
3. Can see all transactions ✅
4. Clicks "Review" on transaction ✅
5. Can only mark as "safe" (false positive) ✅
6. Cannot mark as "fraud" (analyst restriction) ❌
7. Action logged with analyst ID ✅
8. User notified of resolution ✅
```

### Example 3: Admin Classifies Transaction as Fraud
```
1. Admin authenticates ✅
2. Admin role verified ✅
3. Can see all transactions ✅
4. Clicks "Review" on transaction ✅
5. Can mark as "fraud" ✅
6. Can add notes & evidence ✅
7. Alert status: "resolved" ✅
8. Action logged as fraud classification ✅
9. User account flagged ✅
```

---

## ✅ Testing Checklist

### User Role Tests
- [ ] User can see only own transactions
- [ ] User cannot access other users' data
- [ ] User can acknowledge alerts
- [ ] User cannot review transactions
- [ ] User can update own profile
- [ ] PIN verification on transactions
- [ ] 3-attempt PIN lockout works
- [ ] Transaction limits enforced

### Analyst Role Tests
- [ ] Analyst can see all transactions
- [ ] Analyst can see all alerts
- [ ] Analyst CAN mark suspicious→safe
- [ ] Analyst CANNOT mark as fraud
- [ ] Analyst can assign alerts
- [ ] Analyst can block users (24h max)
- [ ] Analyst cannot delete users
- [ ] Analyst can generate reports

### Admin Role Tests
- [ ] Admin can view all users
- [ ] Admin can create user/analyst
- [ ] Admin CAN classify fraud
- [ ] Admin can delete users
- [ ] Admin can reset PINs
- [ ] Admin can reset passwords
- [ ] Admin can permanently block users
- [ ] Admin can change roles

### System Integration Tests
- [ ] Real-time notifications work per role
- [ ] Audit logs record all actions
- [ ] Role changes take effect immediately
- [ ] Token expiration works (7 days)
- [ ] Socket.io broadcasts only to relevant users
- [ ] DB constraints prevent invalid roles
- [ ] API validates all role-specific actions

---

## 🚀 Deployment Checklist

- [ ] All roles defined in User schema
- [ ] All middleware properly imported
- [ ] All routes have role checks
- [ ] Audit logging functional
- [ ] Demo users created via init script
- [ ] JWT_SECRET set in production
- [ ] Socket.io authenticated
- [ ] Database indexes created
- [ ] Error messages don't leak role info
- [ ] CORS properly configured

---

## 📝 Summary

| Feature | User | Analyst | Admin | DataSec |
|---------|------|---------|-------|---------|
| View own data | ✅ | ✅ | ✅ | ✅ |
| View all data | ❌ | ✅ | ✅ | ✅ |
| Create accounts | ❌ | ❌ | ✅ | ❌ |
| Delete accounts | ❌ | ❌ | ✅ | ❌ |
| Review suspicious | ❌ | ✅ (safe) | ✅ | ❌ |
| Classify fraud | ❌ | ❌ | ✅ | ❌ |
| Block users | ❌ | ✅ (temp) | ✅ | ❌ |
| KYC approval | ❌ | ❌ | ✅ | ✅ |
| View audit logs | ❌ | ✅ | ✅ | ✅ |

---

**Status**: ✅ COMPLETE & ENFORCED IN ALL ROUTES

