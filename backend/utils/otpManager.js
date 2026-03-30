const nodemailer = require('nodemailer');
const { generateOTP } = require('./encryption');

// Configure email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

// In-memory OTP store (in production, use Redis)
const otpStore = new Map();

/**
 * Generate and store OTP for a user
 * @param {string} userId - User ID
 * @param {string} email - User email
 * @param {string} transactionId - Transaction ID (optional)
 * @returns {Promise<string>} - OTP generated
 */
async function generateAndStoreOTP(userId, email, transactionId = null) {
  try {
    const otp = generateOTP(6);
    const expiryTime = Date.now() + (5 * 60 * 1000); // Expires in 5 minutes

    // Store OTP
    otpStore.set(`otp_${userId}_${transactionId || 'general'}`, {
      otp,
      email,
      expiryTime,
      attempts: 0
    });

    // Send email
    await sendOTPEmail(email, otp);

    return otp;
  } catch (error) {
    console.error('Error generating OTP:', error);
    throw error;
  }
}

/**
 * Send OTP via email
 * @param {string} email - Recipient email
 * @param {string} otp - OTP to send
 */
async function sendOTPEmail(email, otp) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@finshield.com',
      to: email,
      subject: 'Your FinShield Security OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #333;">FinShield AI - Security Verification</h2>
          <p>Your One-Time Password (OTP) for transaction verification is:</p>
          <div style="background-color: #f0f0f0; padding: 15px; text-align: center; border-radius: 5px; margin: 20px 0;">
            <h1 style="color: #0066cc; letter-spacing: 5px; margin: 0;">${otp}</h1>
          </div>
          <p style="color: #666;">
            <strong>This OTP is valid for 5 minutes.</strong><br>
            Do not share this code with anyone. FinShield will never ask for your OTP via phone or email.
          </p>
          <p style="color: #999; font-size: 12px;">
            If you did not request this code, please ignore this email and your account remains secure.
          </p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            FinShield AI - Secure Banking Platform<br>
            © 2026 All rights reserved
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`OTP sent to ${email}`);
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw error;
  }
}

/**
 * Verify OTP
 * @param {string} userId - User ID
 * @param {string} providedOtp - OTP provided by user
 * @param {string} transactionId - Transaction ID (optional)
 * @returns {boolean} - Whether OTP is valid
 */
function verifyOTP(userId, providedOtp, transactionId = null) {
  try {
    const key = `otp_${userId}_${transactionId || 'general'}`;
    const storedData = otpStore.get(key);

    if (!storedData) {
      return false;
    }

    // Check if OTP expired
    if (Date.now() > storedData.expiryTime) {
      otpStore.delete(key);
      return false;
    }

    // Check attempts
    if (storedData.attempts >= 3) {
      otpStore.delete(key);
      return false;
    }

    // Verify OTP
    if (storedData.otp === providedOtp) {
      otpStore.delete(key);
      return true;
    }

    // Increment attempts
    storedData.attempts += 1;
    otpStore.set(key, storedData);
    return false;
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return false;
  }
}

/**
 * Resend OTP
 * @param {string} userId - User ID
 * @param {string} email - User email
 * @param {string} transactionId - Transaction ID (optional)
 * @returns {Promise<boolean>} - Whether resend was successful
 */
async function resendOTP(userId, email, transactionId = null) {
  try {
    const key = `otp_${userId}_${transactionId || 'general'}`;
    const storedData = otpStore.get(key);

    if (!storedData) {
      return false;
    }

    // Send email with existing OTP
    await sendOTPEmail(email, storedData.otp);
    return true;
  } catch (error) {
    console.error('Error resending OTP:', error);
    return false;
  }
}

/**
 * Clear OTP
 * @param {string} userId - User ID
 * @param {string} transactionId - Transaction ID (optional)
 */
function clearOTP(userId, transactionId = null) {
  const key = `otp_${userId}_${transactionId || 'general'}`;
  otpStore.delete(key);
}

module.exports = {
  generateAndStoreOTP,
  sendOTPEmail,
  verifyOTP,
  resendOTP,
  clearOTP
};
