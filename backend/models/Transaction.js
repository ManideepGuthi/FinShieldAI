const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  type: {
    type: String,
    enum: ['transfer', 'purchase', 'withdrawal', 'bill', 'deposit', 'other'],
    required: true
  },
  status: {
    type: String,
    enum: ['safe', 'suspicious', 'fraud'],
    default: 'safe'
  },
  riskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  location: {
    city: String,
    country: String,
    ip: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  device: {
    deviceType: String,
    browser: String,
    os: String,
    deviceId: String
  },
  merchant: {
    name: String,
    category: String,
    country: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  reasons: [{
    type: String
  }],
  isFlagged: {
    type: Boolean,
    default: false
  },
  flagReason: String,
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  notes: String,
  recipientAccount: String,
  recipientName: String
}, {
  timestamps: true
});

// Index for faster queries
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ riskScore: 1 });
transactionSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
