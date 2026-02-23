const AuditLog = require('../models/AuditLog');

const logAuditAction = async (adminId, action, targetId, targetModel, details, req) => {
    try {
        const log = new AuditLog({
            adminId,
            action,
            targetId,
            targetModel,
            details,
            ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
            userAgent: req.headers['user-agent']
        });
        await log.save();
    } catch (error) {
        console.error('Failed to save audit log:', error);
        // We don't throw here to avoid failing the main action due to logging failure
    }
};

module.exports = { logAuditAction };
