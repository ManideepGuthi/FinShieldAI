const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const SystemConfig = require('../models/SystemConfig');
const { auth, adminOnly, adminOrDataSecurityOnly } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/auditLogger');

// Get global system stats (Admin Only)
router.get('/stats', auth, adminOnly, async (req, res) => {
    try {
        const [userStats, transactionStats, alertStats] = await Promise.all([
            User.aggregate([
                { $group: { _id: '$role', count: { $sum: 1 } } }
            ]),
            Transaction.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
            ]),
            Alert.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ])
        ]);

        const activeUsersCount = await User.countDocuments({ status: 'active' });

        res.json({
            users: {
                distribution: userStats,
                active: activeUsersCount
            },
            transactions: transactionStats,
            alerts: alertStats,
            systemHealth: 'vibrant'
        });
    } catch (error) {
        console.error('System stats error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Audit Logs (Admin Only)
router.get('/logs', auth, adminOnly, async (req, res) => {
    try {
        const { page = 1, limit = 20, action, targetId } = req.query;
        const query = {};
        if (action && action !== 'all') query.action = action;

        if (targetId) {
            const mongoose = require('mongoose');
            if (mongoose.Types.ObjectId.isValid(targetId)) {
                query.targetId = targetId;
            } else if (targetId.length > 0) {
                // If it's not a valid ID but not empty, we should probably return no results 
                // or search by something else. For now, let's just make sure it doesn't crash.
                query.targetId = null;
            }
        }

        const logs = await AuditLog.find(query)
            .populate('adminId', 'name email')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await AuditLog.countDocuments(query);

        res.json({
            logs,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            total
        });
    } catch (error) {
        console.error('Audit logs error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get System Configuration
router.get('/config', auth, adminOnly, async (req, res) => {
    try {
        const config = await SystemConfig.getOrCreate();
        res.json(config);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Update System Configuration
router.put('/config', auth, adminOnly, async (req, res) => {
    try {
        const updates = req.body;
        const config = await SystemConfig.getOrCreate();

        Object.keys(updates).forEach(key => {
            if (key !== '_id' && key !== 'updatedBy') {
                config[key] = updates[key];
            }
        });

        config.updatedBy = req.user._id;
        await config.save();

        await logAuditAction(req.user._id, 'SYSTEM_CONFIG_UPDATED', config._id, 'SystemConfig', updates, req);

        res.json(config);
    } catch (error) {
        console.error('Update config error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get KYC Users with status and search filters (Admin or Data Security Only)
router.get('/kyc/users', auth, adminOrDataSecurityOnly, async (req, res) => {
    try {
        const { status = 'pending', search } = req.query;
        const query = { 'kycDetails.idVerificationStatus': status };

        if (search) {
            const mongoose = require('mongoose');
            const searchConditions = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];

            // If it's a valid ObjectId, search by ID
            if (mongoose.Types.ObjectId.isValid(search)) {
                searchConditions.push({ _id: search });
            }

            query.$or = searchConditions;
        }

        const users = await User.find(query)
            .select('name email kycDetails createdAt lastLogin status profile')
            .sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        console.error('Fetch KYC users error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Legacy endpoint for backward compatibility (optional but recommended for now)
router.get('/kyc/pending', auth, adminOrDataSecurityOnly, async (req, res) => {
    try {
        const users = await User.find({ 'kycDetails.idVerificationStatus': 'pending' })
            .select('name email kycDetails createdAt');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Process KYC Verification (Admin or Data Security Only)
router.put('/kyc/:id/verify', auth, adminOrDataSecurityOnly, async (req, res) => {
    try {
        const { status, remarks } = req.body; // status: 'verified' or 'rejected'
        if (!['verified', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.kycDetails.idVerificationStatus = status;
        user.kycDetails.kycVerificationDate = status === 'verified' ? new Date() : null;

        // If verified, activate account and initialize bank details
        if (status === 'verified' && user.status === 'pending_activation') {
            user.status = 'active';
            user.bankDetails = {
                accountHolderName: user.name,
                accountNumber: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
                balance: user.initialBalance || 0,
                currency: 'INR',
                accountType: 'savings',
                bankName: 'FinShield Demo Bank',
                isVerified: true
            };
            user.accountLimits = {
                dailyWithdrawalLimit: 50000,
                dailyTransferLimit: 100000,
                monthlyLimit: 500000
            };
        }

        await user.save();
        
        // Emit socket notification to the user
        const io = req.app.get('io');
        if (io) {
            io.to(user._id.toString()).emit('KYC_STATUS_UPDATED', {
                status: user.status,
                kycStatus: user.kycDetails.idVerificationStatus,
                message: status === 'verified' ? 'Your identity has been verified. Welcome to FinShield!' : 'Your identity verification was rejected.'
            });
        }

        await logAuditAction(req.user._id, `KYC_${status.toUpperCase()}`, user._id, 'User', { remarks }, req);

        res.json({ message: `KYC ${status} successfully. Account activated if verified.`, user });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Revoke KYC Verification (Admin or Data Security Only)
router.put('/kyc/:id/revoke', auth, adminOrDataSecurityOnly, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const isVerificationRevoked = user.kycDetails.idVerificationStatus === 'verified';

        // Reset KYC status to pending
        user.kycDetails.idVerificationStatus = 'pending';
        user.kycDetails.kycVerificationDate = null;

        await user.save();

        // Emit socket notification to the user
        const io = req.app.get('io');
        if (io) {
            const message = isVerificationRevoked
                ? 'Your KYC verification has been revoked by the administrator. Please re-submit your documents.'
                : 'Your KYC application has been reset by the administrator. Please re-submit your documents.';

            io.to(user._id.toString()).emit('KYC_STATUS_UPDATED', {
                status: user.status,
                kycStatus: user.kycDetails.idVerificationStatus,
                message: isVerificationRevoked
                    ? 'Your KYC verification has been revoked by the administrator.'
                    : 'Your KYC application has been reset. Please re-submit your documents.'
            });

            io.to(user._id.toString()).emit('KYC_REVOKED', {
                message,
                kycDetails: user.kycDetails
            });
        }

        await logAuditAction(req.user._id, isVerificationRevoked ? 'KYC_REVOKED' : 'KYC_RE_SUBMISSION_ALLOWED', user._id, 'User', { reason: 'Admin Action' }, req);

        res.json({ message: 'KYC rights revoked successfully. User moved back to pending state.', user });
    } catch (error) {
        console.error('Revoke KYC error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Retrain AI Model with current data (Admin Only)
router.post('/retrain-model', auth, adminOnly, async (req, res) => {
    try {
        // Collect latest fraud and safe samples for retraining
        // We take a mix of confirmed fraud and safe transactions
        const samples = await Transaction.find({
            status: { $in: ['fraud', 'safe'] }
        })
        .sort({ createdAt: -1 })
        .limit(100) // Feed the last 100 real cases
        .select('amount location status type');

        // Map to AI model format
        const trainingData = samples.map(s => ({
            amount: s.amount,
            distance_from_home: s.status === 'fraud' ? 200 : 5, // Simulated for retraining logic
            distance_from_last_transaction: 10,
            ratio_to_median_purchase_price: 1.0,
            used_chip: 1,
            used_pin_number: 1,
            online_order: 0,
            status: s.status
        }));

        const axios = require('axios');
        const aiResponse = await axios.post(`${process.env.AI_MODEL_URL}/train-incremental`, {
            samples: trainingData
        });

        await logAuditAction(req.user._id, 'AI_MODEL_RETRAINED', null, 'System', { samplesCount: samples.length }, req);

        res.json({
            success: true,
            message: 'AI Model retraining initiated successfully',
            details: aiResponse.data
        });
    } catch (error) {
        console.error('Model retraining error:', error.message);
        res.status(500).json({ 
            error: 'Failed to retrain model', 
            details: error.response?.data || error.message 
        });
    }
});

module.exports = router;
