const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const SystemConfig = require('../models/SystemConfig');
const { auth, adminOnly } = require('../middleware/auth');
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
        const { page = 1, limit = 20, action } = req.query;
        const query = {};
        if (action) query.action = action;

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

// Get Pending KYC Users
router.get('/kyc/pending', auth, adminOnly, async (req, res) => {
    try {
        const users = await User.find({ 'kycDetails.idVerificationStatus': 'pending' })
            .select('name email kycDetails createdAt');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Process KYC Verification
router.put('/kyc/:id/verify', auth, adminOnly, async (req, res) => {
    try {
        const { status, remarks } = req.body; // status: 'verified' or 'rejected'
        if (!['verified', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.kycDetails.idVerificationStatus = status;
        user.kycDetails.kycVerificationDate = status === 'verified' ? new Date() : null;

        await user.save();

        await logAuditAction(req.user._id, `KYC_${status.toUpperCase()}`, user._id, 'User', { remarks }, req);

        res.json({ message: `KYC ${status} successfully`, user });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
