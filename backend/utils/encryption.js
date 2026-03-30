const crypto = require('crypto');

// Get encryption key from environment or generate one
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') : crypto.randomBytes(32);
const ALGORITHM = 'aes-256-cbc';

/**
 * Encrypt sensitive data (CVV, Account Numbers)
 * @param {string} text - Data to encrypt
 * @returns {string} - Encrypted data in format: iv:encryptedText
 */
function encrypt(text) {
  if (!text) return null;
  
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    
    let encrypted = cipher.update(String(text), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Return IV:encrypted for storage
    return `${iv.toString('hex')}:${encrypted}`;
  } catch (error) {
    console.error('Encryption error:', error);
    return text; // Fallback to plaintext if encryption fails
  }
}

/**
 * Decrypt sensitive data
 * @param {string} encryptedData - Data in format: iv:encryptedText
 * @returns {string} - Decrypted data
 */
function decrypt(encryptedData) {
  if (!encryptedData) return null;
  
  try {
    const [ivHex, encryptedText] = encryptedData.split(':');
    if (!ivHex || !encryptedText) return null;
    
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
}

/**
 * Hash sensitive data (one-way, for verification only)
 * @param {string} text - Data to hash
 * @returns {string} - Hashed data
 */
function hashSensitiveData(text) {
  if (!text) return null;
  return crypto.createHash('sha256').update(String(text)).digest('hex');
}

/**
 * Verify hashed data
 * @param {string} text - Original data
 * @param {string} hash - Hash to verify against
 * @returns {boolean} - Whether data matches hash
 */
function verifyHash(text, hash) {
  if (!text || !hash) return false;
  return hashSensitiveData(text) === hash;
}

/**
 * Generate OTP
 * @param {number} length - Length of OTP (default: 6)
 * @returns {string} - Generated OTP
 */
function generateOTP(length = 6) {
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += Math.floor(Math.random() * 10);
  }
  return otp;
}

/**
 * Generate random PIN
 * @returns {string} - 4-digit PIN
 */
function generatePin() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Mask sensitive data for display
 * @param {string} data - Data to mask
 * @param {number} visibleChars - Number of chars to show at end (default: 4)
 * @returns {string} - Masked data
 */
function maskSensitiveData(data, visibleChars = 4) {
  if (!data || data.length <= visibleChars) return '****';
  const stars = '*'.repeat(data.length - visibleChars);
  return stars + data.slice(-visibleChars);
}

module.exports = {
  encrypt,
  decrypt,
  hashSensitiveData,
  verifyHash,
  generateOTP,
  generatePin,
  maskSensitiveData
};
