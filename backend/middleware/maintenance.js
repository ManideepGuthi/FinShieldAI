const SystemConfig = require('../models/SystemConfig');

const maintenanceMode = async (req, res, next) => {
    try {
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
