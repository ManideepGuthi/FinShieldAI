const AuditLog = require('../models/AuditLog');

/**
 * Logs an administrative or security action to the audit logs.
 * 
 * @param {string} adminId - ID of the user performing the action
 * @param {string} action - The action being performed (must match AuditLog schema enum)
 * @param {string} targetId - ID of the object being acted upon
 * @param {string} targetModel - The model name of the target (User, Alert, Transaction, etc.)
 * @param {Object} details - Additional structured data about the action
 * @param {Object} req - Express request object to extract IP and UserAgent
 */
const logAuditAction = async (adminId, action, targetId, targetModel, details = {}, req = null) => {
  try {
    const logEntry = new AuditLog({
      adminId,
      action,
      targetId,
      targetModel,
      details,
      ipAddress: req ? req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress : 'System',
      userAgent: req ? req.headers['user-agent'] : 'System Internal'
    });

    await logEntry.save();
    console.log(`[AUDIT] Action: ${action} by ${adminId} on ${targetModel}:${targetId}`);
  } catch (error) {
    console.error('[AUDIT] Failed to log audit action:', error.message);
    // We don't throw here to avoid breaking the main application flow if logging fails
  }
};

module.exports = {
  logAuditAction
};
