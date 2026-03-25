const mongoose = require('mongoose');
const SystemConfig = require('../models/SystemConfig');

const maintenanceMode = async (req, res, next) => {
    // Skip maintenance check for health endpoint
    if (req.path === '/api/health') {
        return next();
    }
    try {
        // Check if database is connected before querying
        console.log(`[MAINTENANCE] Check. DB state: ${mongoose.connection.readyState}`);
        if (mongoose.connection.readyState !== 1) {
            console.warn('⚠️  Maintenance check skipped: MongoDB not connected.');
            return next();
        }
        
        const config = await SystemConfig.getOrCreate();

        // If maintenance mode is ON and user is NOT an admin, block access
        if (config.maintenanceMode && (!req.user || req.user.role !== 'admin')) {
            return res.status(503).json({
                error: 'Service Unavailable',
                message: config.platformAnnouncement || 'Platform is currently undergoing scheduled maintenance. Please try again later.'
            });
        }

        next();
    } catch (error) {
        console.error('Maintenance middleware error:', error);
        next(); // Proceed if check fails to avoid total lockout
    }
};

module.exports = maintenanceMode;
