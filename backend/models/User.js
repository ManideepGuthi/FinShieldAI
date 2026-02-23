const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['user', 'analyst', 'admin'],
    default: 'user'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  lastLogin: {
    type: Date
  },
  preferences: {
    emailAlerts: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    weeklyReport: { type: Boolean, default: false }
  },
  profile: {
    phone: String,
    address: String,
    city: String,
    country: String,
    dateOfBirth: Date,
    gender: String
  },
  bankDetails: {
    accountHolderName: String,
    accountNumber: String,
    accountType: {
      type: String,
      enum: ['savings', 'checking', 'business', 'investment'],
      default: 'savings'
    },
    bankName: String,
    bankCode: String,
    ifscCode: String,
    swiftCode: String,
    routingNumber: String,
    branchName: String,
    branchCode: String,
    balance: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationDate: Date,
    isPrimary: {
      type: Boolean,
      default: true
    }
  },
  kycDetails: {
    panNumber: String,
    aadharNumber: String,
    passportNumber: String,
    governmentIdType: String,
    governmentIdNumber: String,
    idVerificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending'
    },
    kycVerificationDate: Date,
    kycExpiryDate: Date
  },
  accountLimits: {
    dailyWithdrawalLimit: {
      type: Number,
      default: 10000
    },
    dailyTransferLimit: {
      type: Number,
      default: 50000
    },
    monthlyLimit: {
      type: Number,
      default: 500000
    },
    currentDailyUsage: {
      type: Number,
      default: 0
    },
    currentMonthlyUsage: {
      type: Number,
      default: 0
    }
  },
  transactionPin: {
    type: String,
    minlength: 4,
    select: false
  },
  pinSet: {
    type: Boolean,
    default: false
  },
  security: {
    pinAttempts: {
      type: Number,
      default: 0
    },
    pinLockedUntil: {
      type: Date,
      default: null
    }
  }
}, {
  timestamps: true
});

// Hash password and pin before saving
userSchema.pre('save', async function (next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified('transactionPin')) {
    this.transactionPin = await bcrypt.hash(this.transactionPin, 10);
    this.pinSet = !!this.transactionPin;
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Compare PIN method
userSchema.methods.comparePin = async function (candidatePin) {
  return await bcrypt.compare(candidatePin, this.transactionPin);
};

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.transactionPin;
  return user;
};

module.exports = mongoose.model('User', userSchema);
