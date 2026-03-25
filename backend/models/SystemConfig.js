const mongoose = require('mongoose');

const systemConfigSchema = new mongoose.Schema({
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    isGlobalFreezeActive: {
        type: Boolean,
        default: false
    },
    riskThreshold: {
        type: Number,
        default: 75,
        min: 0,
        max: 100
    },
    platformAnnouncement: {
        type: String,
        default: ''
    },
    mfaRequiredForAdmins: {
        type: Boolean,
        default: true
    },
    globalTransactionLimit: {
        type: Number,
        default: 1000000
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true,
    bufferCommands: false
});

// Ensure only one config document exists
systemConfigSchema.statics.getOrCreate = async function () {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
        return { maintenanceMode: false }; // Return default config if DB is down
    }
    
    let config = await this.findOne();
    if (!config) {
        config = await this.create({});
    }
    return config;
};

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
