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
    enum: ['transfer', 'purchase', 'withdrawal', 'bill', 'deposit', 'refund', 'other'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'reversed', 'safe', 'suspicious', 'fraud'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['initiated', 'processing', 'completed', 'failed', 'refunded', 'cancelled', 'blocked'],
    default: 'initiated'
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
  recipientName: String,
  recipientUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Receipt details
  receiptGenerated: {
    type: Boolean,
    default: false
  },
  receiptUrl: String,
  receiptSentTo: String,
  // Refund/Reversal tracking
  reversalOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction'
  },
  reversalReason: String,
  refundStatus: {
    type: String,
    enum: ['none', 'pending', 'completed', 'failed'],
    default: 'none'
  },
  // OTP/2FA
  otpVerified: {
    type: Boolean,
    default: false
  },
  otpVerifiedAt: Date,
  // Account limits tracking
  dailyLimitUsed: Number,
  monthlyLimitUsed: Number
}, {
  timestamps: true
});

// Indexes for faster queries
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ paymentStatus: 1 });
transactionSchema.index({ riskScore: 1 });
transactionSchema.index({ timestamp: -1 });
transactionSchema.index({ amount: 1 });
transactionSchema.index({ type: 1 });
transactionSchema.index({ recipientAccount: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
