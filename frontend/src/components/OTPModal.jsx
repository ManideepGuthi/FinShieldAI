import React, { useState, useEffect } from 'react';
import './OTPModal.css';

const OTPModal = ({ 
  transactionId, 
  email, 
  onVerify, 
  onCancel, 
  onResend,
  loading = false,
  maxAttempts = 3 
}) => {
  const [otp, setOtp] = useState('');
  const [attempts, setAttempts] = useState(maxAttempts);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [resendLoading, setResendLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  // OTP Expiry Timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Format time display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle OTP input - allow only digits, max 6
  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(value);
    setError('');
  };

  // Handle OTP Verification
  const handleVerify = async () => {
    if (otp.length !== 6) {
      setError('Please enter a 6-digit OTP');
      return;
    }

    setVerifyLoading(true);
    try {
      await onVerify(otp);
    } catch (err) {
      const newAttempts = attempts - 1;
      setAttempts(newAttempts);
      
      if (newAttempts <= 0) {
        setError('Maximum attempts reached. Transaction cancelled.');
        setTimeout(() => onCancel(), 2000);
      } else {
        setError(`Invalid OTP. ${newAttempts} attempt${newAttempts > 1 ? 's' : ''} remaining.`);
      }
      setOtp('');
    } finally {
      setVerifyLoading(false);
    }
  };

  // Handle Resend OTP
  const handleResend = async () => {
    setResendLoading(true);
    try {
      await onResend();
      setOtp('');
      setError('');
      setTimeLeft(300); // Reset timer to 5 minutes
    } catch (err) {
      setError('Failed to resend OTP. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  // Handle Enter key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && otp.length === 6 && !verifyLoading) {
      handleVerify();
    }
  };

  const isExpired = timeLeft <= 0;
  const maskedEmail = email ? email.slice(0, 3) + '***' + email.slice(-10) : 'your email';

  return (
    <div className="otp-modal-overlay">
      <div className="otp-modal-container">
        {/* Header */}
        <div className="otp-modal-header">
          <h2>Verify Your Identity</h2>
          <p>Secure 2-Factor Authentication</p>
        </div>

        {/* Content */}
        <div className="otp-modal-content">
          <div className="otp-description">
            <p>We've sent a 6-digit verification code to <strong>{maskedEmail}</strong></p>
          </div>

          {/* OTP Input */}
          <div className="otp-input-wrapper">
            <input
              type="text"
              value={otp}
              onChange={handleOtpChange}
              onKeyPress={handleKeyPress}
              placeholder="000000"
              maxLength="6"
              className="otp-input"
              disabled={isExpired || verifyLoading}
              autoFocus
            />
            <div className="otp-input-hint">
              {otp.length}/6 digits
            </div>
          </div>

          {/* Timer */}
          <div className="otp-timer">
            <div className={`timer-badge ${isExpired ? 'expired' : timeLeft < 60 ? 'warning' : ''}`}>
              ⏱️ {formatTime(timeLeft)}
            </div>
            {isExpired && (
              <p className="timer-expired">OTP expired. Please request a new one.</p>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className={`otp-error ${attempts <= 1 ? 'critical' : ''}`}>
              ⚠️ {error}
            </div>
          )}

          {/* Attempts Remaining */}
          <div className="otp-attempts">
            <span className="attempts-label">Attempts remaining:</span>
            <span className={`attempts-count ${attempts <= 1 ? 'critical' : ''}`}>
              {attempts}
            </span>
          </div>

          {/* Resend Link */}
          <div className="otp-resend">
            <button
              onClick={handleResend}
              disabled={!isExpired && timeLeft > 30}
              className="resend-button"
              type="button"
            >
              {resendLoading ? '⏳ Resending...' : 'Didn\'t receive code? Resend'}
            </button>
            {!isExpired && timeLeft > 30 && (
              <span className="resend-hint">
                Can resend after {formatTime(timeLeft - 30)}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="otp-modal-actions">
          <button
            onClick={handleVerify}
            disabled={otp.length !== 6 || isExpired || verifyLoading || attempts <= 0}
            className="verify-button primary"
          >
            {verifyLoading ? '⏳ Verifying...' : 'Verify OTP'}
          </button>
          <button
            onClick={onCancel}
            disabled={verifyLoading}
            className="cancel-button"
          >
            Cancel Transaction
          </button>
        </div>

        {/* Footer */}
        <div className="otp-modal-footer">
          <p>🔒 Your transaction is protected by two-factor authentication</p>
        </div>
      </div>
    </div>
  );
};

export default OTPModal;
