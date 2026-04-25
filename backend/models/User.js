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
    enum: ['user', 'analyst', 'admin', 'dataSecurity'],
    default: 'user'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending_activation'],
    default: 'pending_activation'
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
    cvv: String,
    expiryDate: String,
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
    idPhoto: String, // Base64 or URL of captured photo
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
      default: 1500000
    },
    dailyTransferLimit: {
      type: Number,
      default: 1500000
    },
    monthlyLimit: {
      type: Number,
      default: 50000000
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
  duressPin: {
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
    },
    isDuressFlagged: {
      type: Boolean,
      default: false
    },
    lockUntil: {
      type: Date,
      default: null
    },
    lockReason: {
      type: String,
      default: null
    }
  },
  income: {
    type: Number,
    default: 0
  },
  spendingProfile: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  initialBalance: {
    type: Number,
    default: 0
  },
  occupation: {
    type: String,
    enum: ['Student', 'Self-Employed', 'Private Sector', 'Public Sector', 'Business', 'Unemployed', 'Retired', 'Freelancer', 'Other'],
    default: 'Other'
  },
  employerName: {
    type: String,
    trim: true,
    default: ''
  },
  sourceOfFunds: {
    type: String,
    enum: ['Salary', 'Business Income', 'Inheritance', 'Savings', 'Gifts', 'Investment', 'Other'],
    default: 'Other'
  },
  kycRiskScore: {
    type: Number,
    default: 0
  },
  kycAnalysisNotes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  bufferCommands: false
});

// Hash password and pin before saving
userSchema.pre('save', async function (next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified('transactionPin')) {
    if (typeof this.transactionPin === 'string') {
      this.transactionPin = await bcrypt.hash(this.transactionPin, 10);
      this.pinSet = true;
    } else {
      // If setting to undefined/null, mark as not set
      this.pinSet = false;
    }
  }
  if (this.isModified('duressPin')) {
    if (typeof this.duressPin === 'string') {
      this.duressPin = await bcrypt.hash(this.duressPin, 10);
    }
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

// Compare Duress PIN method
userSchema.methods.compareDuressPin = async function (candidatePin) {
  if (!this.duressPin) return false;
  return await bcrypt.compare(candidatePin, this.duressPin);
};

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.transactionPin;
  delete user.duressPin;
  return user;
};

module.exports = mongoose.model('User', userSchema);
