const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action: {
        type: String,
        required: true,
        enum: [
            'USER_CREATED',
            'USER_UPDATED',
            'USER_DELETED',
            'USER_STATUS_CHANGED',
            'USER_ROLE_CHANGED',
            'PIN_RESET',
            'PASSWORD_RESET',
            'SYSTEM_SETTINGS_UPDATED',
            'SYSTEM_CONFIG_UPDATED',
            'ALERT_RESOLVED',
            'ALERT_DISMISSED',
            'KYC_VERIFIED',
            'KYC_REJECTED',
            'KYC_REVOKED',
            'KYC_RE_SUBMISSION_ALLOWED',
            'USER_LOCKED',
            'USER_UNLOCKED'
        ]
    },
    targetId: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'targetModel'
    },
    targetModel: {
        type: String,
        enum: ['User', 'Alert', 'Transaction', 'SystemSettings']
    },
    details: {
        type: Object,
        default: {}
    },
    ipAddress: String,
    userAgent: String
}, {
    timestamps: true
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
