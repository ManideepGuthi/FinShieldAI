const nodemailer = require('nodemailer');
const fs = require('fs');

// Configure email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

/**
 * Generate transaction receipt as HTML
 * @param {Object} transaction - Transaction object
 * @param {Object} user - User object
 * @param {Object} recipient - Recipient object (optional, for transfers)
 * @returns {string} - HTML receipt
 */
function generateReceiptHTML(transaction, user, recipient = null) {
  const transactionDate = new Date(transaction.timestamp).toLocaleString('en-IN');
  const transactionType = transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1);
  const statusColor = transaction.status === 'completed' ? '#00aa00' : transaction.status === 'failed' ? '#cc0000' : '#0066cc';

  let receiptContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * { margin: 0; padding: 0; }
          body { font-family: 'Arial', sans-serif; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 20px auto; background-color: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #0066cc 0%, #004499 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .header h1 { font-size: 24px; margin-bottom: 5px; }
          .header p { font-size: 14px; opacity: 0.9; }
          .content { padding: 30px; }
          .receipt-header { border-bottom: 2px solid #0066cc; padding-bottom: 15px; margin-bottom: 20px; }
          .receipt-header h2 { color: #333; font-size: 18px; margin-bottom: 5px; }
          .receipt-header .receipt-id { color: #666; font-size: 12px; }
          .details-section { margin: 20px 0; }
          .details-section h3 { color: #0066cc; font-size: 14px; font-weight: bold; margin-bottom: 10px; text-transform: uppercase; }
          .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
          .detail-row .label { color: #666; font-weight: 500; }
          .detail-row .value { color: #333; text-align: right; }
          .detail-row.total { border-top: 2px solid #0066cc; border-bottom: 2px solid #0066cc; padding: 12px 0; margin: 15px 0; font-weight: bold; }
          .detail-row.total .label { color: #0066cc; font-size: 16px; }
          .detail-row.total .value { color: #0066cc; font-size: 16px; }
          .status-badge { display: inline-block; padding: 8px 15px; border-radius: 20px; color: white; font-weight: bold; margin: 10px 0; font-size: 12px; }
          .status-completed { background-color: #00aa00; }
          .status-failed { background-color: #cc0000; }
          .status-pending { background-color: #0066cc; }
          .security-info { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #0066cc; }
          .security-info p { font-size: 12px; color: #666; margin: 5px 0; }
          .footer { background-color: #f5f5f5; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; color: #999; }
          .footer p { margin: 5px 0; }
          .qr-code { text-align: center; margin: 20px 0; }
          .merchant-info { background-color: #f0f0f0; padding: 10px; border-radius: 5px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📋 Transaction Receipt</h1>
            <p>FinShield AI - Secure Banking Platform</p>
          </div>
          
          <div class="content">
            <div class="receipt-header">
              <h2>Receipt #${transaction._id.toString().slice(-8).toUpperCase()}</h2>
              <div class="receipt-id">Generated on ${transactionDate}</div>
              <div class="status-badge status-${transaction.paymentStatus || transaction.status}">
                ${transaction.paymentStatus ? transaction.paymentStatus.toUpperCase() : transaction.status.toUpperCase()}
              </div>
            </div>

            <!-- Transaction Type & Amount -->
            <div class="details-section">
              <h3>Transaction Details</h3>
              <div class="detail-row">
                <span class="label">Transaction Type:</span>
                <span class="value">${transactionType}</span>
              </div>
              <div class="detail-row">
                <span class="label">Date & Time:</span>
                <span class="value">${transactionDate}</span>
              </div>
              <div class="detail-row total">
                <span class="label">Amount:</span>
                <span class="value">₹${transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>

            <!-- From User Info -->
            <div class="details-section">
              <h3>From (Sender)</h3>
              <div class="detail-row">
                <span class="label">Account Holder:</span>
                <span class="value">${user.name}</span>
              </div>
              <div class="detail-row">
                <span class="label">Account Number:</span>
                <span class="value">${user.bankDetails?.accountNumber ? user.bankDetails.accountNumber.slice(0, 4) + '*'.repeat(6) + user.bankDetails.accountNumber.slice(-4) : 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Email:</span>
                <span class="value">${user.email}</span>
              </div>
            </div>
  `;

  // Recipient info (for transfers)
  if (transaction.type === 'transfer' && (recipient || transaction.recipientName)) {
    receiptContent += `
      <div class="details-section">
        <h3>To (Recipient)</h3>
        <div class="detail-row">
          <span class="label">Account Holder:</span>
          <span class="value">${recipient?.name || transaction.recipientName || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="label">Account Number:</span>
          <span class="value">${transaction.recipientAccount ? transaction.recipientAccount.slice(0, 4) + '*'.repeat(6) + transaction.recipientAccount.slice(-4) : 'N/A'}</span>
        </div>
      </div>
    `;
  }

  // Merchant info (for purchases)
  if (transaction.type === 'purchase' && transaction.merchant?.name) {
    receiptContent += `
      <div class="details-section">
        <h3>Merchant Information</h3>
        <div class="merchant-info">
          <div class="detail-row">
            <span class="label">Merchant Name:</span>
            <span class="value">${transaction.merchant.name}</span>
          </div>
          ${transaction.merchant.category ? `
            <div class="detail-row">
              <span class="label">Category:</span>
              <span class="value">${transaction.merchant.category}</span>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // Risk Assessment (if applicable)
  if (transaction.riskScore > 0) {
    const riskLevel = transaction.riskScore > 80 ? 'High' : transaction.riskScore > 50 ? 'Medium' : 'Low';
    receiptContent += `
      <div class="details-section">
        <h3>Security Assessment</h3>
        <div class="detail-row">
          <span class="label">Risk Level:</span>
          <span class="value">${riskLevel} (${transaction.riskScore}/100)</span>
        </div>
      </div>
    `;
  }

  receiptContent += `
            <!-- Security Footer -->
            <div class="security-info">
              <p>✓ This transaction is protected by FinShield AI's advanced fraud detection system</p>
              <p>✓ All sensitive information is encrypted and securely stored</p>
              <p>✓ Keep this receipt for your records</p>
            </div>

            <div style="text-align: center; margin: 20px 0; color: #666;">
              <p style="font-weight: bold;">Thank you for using FinShield AI!</p>
              <p style="font-size: 12px;">For support, contact: support@finshield.com</p>
            </div>
          </div>

          <div class="footer">
            <p>This is an automated receipt. No signature is required.</p>
            <p>FinShield AI © 2026 | All Rights Reserved</p>
            <p>Transaction Reference: ${transaction._id}</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return receiptContent;
}

/**
 * Send receipt via email
 * @param {string} email - Recipient email
 * @param {Object} transaction - Transaction object
 * @param {Object} user - User object
 * @param {Object} recipient - Recipient object (optional)
 * @returns {Promise<boolean>} - Whether email was sent successfully
 */
async function sendReceiptEmail(email, transaction, user, recipient = null) {
  try {
    const receiptHTML = generateReceiptHTML(transaction, user, recipient);
    const transactionType = transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1);

    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@finshield.com',
      to: email,
      subject: `Transaction Receipt - ${transactionType} of ₹${transaction.amount.toLocaleString('en-IN')}`,
      html: receiptHTML
    };

    await transporter.sendMail(mailOptions);
    console.log(`Receipt sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending receipt:', error);
    return false;
  }
}

/**
 * Generate receipt data for download
 * @param {Object} transaction - Transaction object
 * @param {Object} user - User object
 * @param {Object} recipient - Recipient object (optional)
 * @returns {Object} - Receipt data with HTML and metadata
 */
function generateReceiptData(transaction, user, recipient = null) {
  const receiptHTML = generateReceiptHTML(transaction, user, recipient);
  const transactionDate = new Date(transaction.timestamp);
  const filename = `receipt_${transaction._id}_${transactionDate.getTime()}.html`;

  return {
    html: receiptHTML,
    filename,
    timestamp: transactionDate,
    transactionId: transaction._id
  };
}

module.exports = {
  generateReceiptHTML,
  sendReceiptEmail,
  generateReceiptData
};
