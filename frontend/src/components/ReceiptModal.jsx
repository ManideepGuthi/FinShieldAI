import React, { useState } from 'react';
import './ReceiptModal.css';

const ReceiptModal = ({ 
  transaction, 
  recipient,
  onClose, 
  onEmail,
  loading = false 
}) => {
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleDownload = () => {
    if (!transaction.receipt?.html) return;
    
    const element = document.createElement('a');
    element.href = 'data:text/html;charset=utf-8,' + encodeURIComponent(transaction.receipt.html);
    element.download = transaction.receipt.filename || `receipt_${transaction.id}.html`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleSendEmail = async () => {
    setEmailLoading(true);
    try {
      await onEmail();
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 3000);
    } catch (err) {
      console.error('Failed to send receipt:', err);
    } finally {
      setEmailLoading(false);
    }
  };

  if (!transaction) return null;

  const transactionDate = new Date(transaction.timestamp).toLocaleString('en-IN');
  const transactionType = transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1);
  const statusColor = transaction.paymentStatus === 'completed' ? '#00aa00' : 
                     transaction.paymentStatus === 'failed' ? '#cc0000' : '#0066cc';

  return (
    <div className="receipt-modal-overlay" onClick={onClose}>
      <div className="receipt-modal-container" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="receipt-modal-header">
          <h2>📋 Transaction Receipt</h2>
          <button onClick={onClose} className="close-button">✕</button>
        </div>

        {/* HTML Receipt Preview */}
        <div className="receipt-content">
          {transaction.receipt?.html ? (
            <div 
              className="receipt-html"
              dangerouslySetInnerHTML={{ __html: transaction.receipt.html }}
            />
          ) : (
            <div className="receipt-plain">
              <div className="receipt-header-info">
                <h3>Receipt #{transaction.id.slice(-8).toUpperCase()}</h3>
                <p className="receipt-date">{transactionDate}</p>
              </div>

              <div className="receipt-details">
                <div className="detail-row">
                  <span className="label">Transaction Type:</span>
                  <span className="value">{transactionType}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Status:</span>
                  <span className="value" style={{ color: statusColor }}>
                    {transaction.paymentStatus?.toUpperCase() || transaction.status?.toUpperCase()}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="label">Amount:</span>
                  <span className="value amount">₹{transaction.amount.toLocaleString('en-IN')}</span>
                </div>

                {transaction.type === 'transfer' && recipient && (
                  <>
                    <div className="section-divider"></div>
                    <div className="detail-row">
                      <span className="label">To (Recipient):</span>
                      <span className="value">{recipient.name}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Account:</span>
                      <span className="value">
                        {recipient.bankDetails?.accountNumber?.slice(0, 4)}
                        ****
                        {recipient.bankDetails?.accountNumber?.slice(-4)}
                      </span>
                    </div>
                  </>
                )}

                {transaction.merchant && (
                  <>
                    <div className="section-divider"></div>
                    <div className="detail-row">
                      <span className="label">Merchant:</span>
                      <span className="value">{transaction.merchant.name}</span>
                    </div>
                  </>
                )}

                {transaction.riskScore > 0 && (
                  <>
                    <div className="section-divider"></div>
                    <div className="detail-row">
                      <span className="label">Risk Assessment:</span>
                      <span className="value">
                        {transaction.riskScore > 80 ? 'High' : 
                         transaction.riskScore > 50 ? 'Medium' : 'Low'} 
                        ({transaction.riskScore}/100)
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="receipt-footer">
                <p>✓ This transaction is protected by FinShield AI</p>
                <p className="transaction-id">ID: {transaction.id}</p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="receipt-modal-actions">
          <button
            onClick={handleDownload}
            className="action-button download"
            title="Download receipt as HTML"
          >
            📥 Download Receipt
          </button>
          <button
            onClick={handleSendEmail}
            disabled={emailLoading}
            className={`action-button email ${emailSent ? 'sent' : ''}`}
            title="Send receipt to registered email"
          >
            {emailLoading ? '⏳ Sending...' : emailSent ? '✓ Sent' : '📧 Email Receipt'}
          </button>
          <button
            onClick={onClose}
            className="action-button close"
          >
            ✕ Close
          </button>
        </div>

        {/* Success Message */}
        {emailSent && (
          <div className="success-message">
            ✓ Receipt sent to your registered email
          </div>
        )}
      </div>
    </div>
  );
};

export default ReceiptModal;
