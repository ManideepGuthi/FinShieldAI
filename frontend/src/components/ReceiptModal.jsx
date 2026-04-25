import { useState } from 'react';
import {
  X, Download, Mail, Shield, CheckCircle, AlertTriangle,
  ArrowDownLeft, ArrowUpRight, MapPin, Smartphone, Clock,
  Hash, Share2
} from 'lucide-react';

const ReceiptModal = ({ transaction, onClose, onEmail, loading = false }) => {
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const txId = (transaction._id || transaction.id || '').toString();
  const txIdShort = txId.slice(-8).toUpperCase() || 'N/A';
  const rawDate = transaction.timestamp || transaction.createdAt;
  const transactionDate = rawDate
    ? new Date(rawDate).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
    : 'N/A';
  const rawType = transaction.type || 'transaction';
  const transactionType = rawType.charAt(0).toUpperCase() + rawType.slice(1);
  const amount = (transaction.amount || 0).toLocaleString('en-IN');
  const statusRaw = transaction.status || 'safe';
  const riskScore = transaction.riskScore ?? 0;
  const riskLabel = riskScore > 80 ? 'High Risk' : riskScore > 50 ? 'Medium Risk' : 'Low Risk';
  const riskColor = riskScore > 80 ? '#ef4444' : riskScore > 50 ? '#f59e0b' : '#10b981';

  const statusMap = {
    safe:       { bg: 'rgba(16,185,129,0.15)', text: '#34d399', border: 'rgba(16,185,129,0.3)', icon: <CheckCircle size={13}/> },
    suspicious: { bg: 'rgba(245,158,11,0.15)', text: '#fbbf24', border: 'rgba(245,158,11,0.3)', icon: <AlertTriangle size={13}/> },
    fraud:      { bg: 'rgba(239,68,68,0.15)',  text: '#f87171', border: 'rgba(239,68,68,0.3)',  icon: <AlertTriangle size={13}/> },
  };
  const sc = statusMap[statusRaw] || statusMap.safe;

  const formatLocation = (loc) => {
    if (!loc) return null;
    if (typeof loc === 'string') return loc;
    const parts = [loc.city, loc.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : (loc.ip || null);
  };

  const formatDevice = (device) => {
    if (!device) return null;
    if (typeof device === 'string') return device.length > 30 ? device.slice(0, 30) + '…' : device;
    if (typeof device === 'object') {
      const parts = [device.browser, device.os].filter(Boolean);
      return parts.length > 0 ? parts.join(' / ') : 'Unknown Device';
    }
    return String(device);
  };

  const locationStr = formatLocation(transaction.location);
  const deviceStr   = formatDevice(transaction.device);

  const handleDownload = () => {
    const content = [
      'FinShield AI — Transaction Receipt',
      '====================================',
      `Receipt No : ${txIdShort}`,
      `Date       : ${transactionDate}`,
      `Type       : ${transactionType}`,
      `Amount     : ₹${amount}`,
      `Status     : ${statusRaw.toUpperCase()}`,
      `Risk Score : ${riskScore}/100`,
      transaction.userId?.name        ? `Sender     : ${transaction.userId.name}` : '',
      transaction.recipientUserId?.name ? `Recipient  : ${transaction.recipientUserId.name}` : '',
      transaction.recipientAccount    ? `Account    : ${transaction.recipientAccount.slice(0,4)}****${transaction.recipientAccount.slice(-4)}` : '',
      locationStr                     ? `Location   : ${locationStr}` : '',
      '====================================',
      'Protected by FinShield AI Fraud Detection',
      `Transaction ID: ${txId}`,
    ].filter(Boolean).join('\n');

    const el = document.createElement('a');
    el.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
    el.download = `receipt_${txIdShort}.txt`;
    document.body.appendChild(el); el.click(); document.body.removeChild(el);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(txId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendEmail = async () => {
    if (!onEmail) return;
    setEmailLoading(true);
    try { await onEmail(); setEmailSent(true); setTimeout(() => setEmailSent(false), 3000); }
    catch (err) { console.error(err); }
    finally { setEmailLoading(false); }
  };

  const detailRows = [
    transaction.userId?.name && {
      icon: <ArrowUpRight size={14} color="#f87171" />,
      label: 'Sent By',
      value: transaction.userId.name,
      color: '#f87171',
    },
    transaction.recipientUserId?.name && {
      icon: <ArrowDownLeft size={14} color="#34d399" />,
      label: 'Received By',
      value: transaction.recipientUserId.name,
      color: '#34d399',
    },
    transaction.recipientAccount && {
      icon: <Hash size={14} color="#818cf8" />,
      label: 'Account No.',
      value: `${transaction.recipientAccount.slice(0,4)} **** ${transaction.recipientAccount.slice(-4)}`,
      color: '#e2e8f0',
      mono: true,
    },
    locationStr && {
      icon: <MapPin size={14} color="#818cf8" />,
      label: 'Location',
      value: locationStr,
      color: '#e2e8f0',
    },
    deviceStr && {
      icon: <Smartphone size={14} color="#818cf8" />,
      label: 'Device',
      value: deviceStr,
      color: '#94a3b8',
    },
  ].filter(Boolean);

  return (
    <div
      style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.72)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, backdropFilter:'blur(10px)', padding:'16px' }}
      onClick={onClose}
    >
      <style>{`
        @keyframes receiptIn { from{transform:scale(0.88) translateY(24px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
        .rcpt-row { border-bottom: 1px solid rgba(255,255,255,0.05); }
        .rcpt-row:last-child { border-bottom: none; }
        .rcpt-btn:hover { filter: brightness(1.15); transform: translateY(-1px); }
      `}</style>

      <div
        onClick={e => e.stopPropagation()}
        style={{
          display:'flex', flexDirection:'row',
          background:'linear-gradient(145deg,#0f172a,#1a2236)',
          border:'1px solid rgba(99,102,241,0.22)',
          borderRadius:24,
          boxShadow:'0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
          maxWidth:820, width:'100%',
          maxHeight:'90vh',
          overflow:'hidden',
          animation:'receiptIn 0.38s cubic-bezier(0.34,1.4,0.64,1)',
        }}
      >

        {/* ═══════════ LEFT PANEL ═══════════ */}
        <div style={{
          width:280, flexShrink:0,
          background:'linear-gradient(160deg,#4338ca 0%,#7c3aed 55%,#6d28d9 100%)',
          display:'flex', flexDirection:'column', justifyContent:'space-between',
          padding:'28px 24px 24px', position:'relative', overflow:'hidden',
        }}>
          {/* decorative blobs */}
          <div style={{position:'absolute',top:-40,right:-40,width:130,height:130,borderRadius:'50%',background:'rgba(255,255,255,0.07)'}}/>
          <div style={{position:'absolute',bottom:-30,left:-30,width:100,height:100,borderRadius:'50%',background:'rgba(255,255,255,0.05)'}}/>
          <div style={{position:'absolute',top:'45%',left:-20,width:60,height:60,borderRadius:'50%',background:'rgba(255,255,255,0.04)'}}/>

          <div style={{position:'relative'}}>
            {/* Brand */}
            <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:20}}>
              <Shield size={15} color="rgba(255,255,255,0.75)" />
              <span style={{fontSize:11,color:'rgba(255,255,255,0.7)',letterSpacing:2.5,fontWeight:700,textTransform:'uppercase'}}>FinShield AI</span>
            </div>

            <h2 style={{margin:'0 0 4px',fontSize:20,fontWeight:800,color:'#fff',letterSpacing:-0.4,lineHeight:1.2}}>
              Transaction<br/>Receipt
            </h2>
            <p style={{margin:'8px 0 0',fontSize:12,color:'rgba(255,255,255,0.55)',lineHeight:1.5}}>
              <Clock size={11} style={{verticalAlign:'middle',marginRight:4}}/>
              {transactionDate}
            </p>
          </div>

          {/* Amount Block */}
          <div style={{position:'relative',textAlign:'center',padding:'20px 0'}}>
            <p style={{margin:'0 0 4px',fontSize:11,color:'rgba(255,255,255,0.55)',letterSpacing:1,textTransform:'uppercase'}}>Amount</p>
            <p style={{margin:0,fontSize:38,fontWeight:900,color:'#fff',letterSpacing:-2,lineHeight:1}}>₹{amount}</p>

            <div style={{marginTop:14,display:'inline-flex',alignItems:'center',gap:6,
              background:sc.bg, border:`1px solid ${sc.border}`, borderRadius:999,
              padding:'5px 14px'}}>
              <span style={{color:sc.text}}>{sc.icon}</span>
              <span style={{fontSize:12,fontWeight:700,color:sc.text,textTransform:'capitalize'}}>{statusRaw}</span>
            </div>
          </div>

          {/* Type + Risk mini badges */}
          <div style={{position:'relative'}}>
            <div style={{background:'rgba(0,0,0,0.2)',borderRadius:10,padding:'10px 14px',marginBottom:10}}>
              <p style={{margin:0,fontSize:11,color:'rgba(255,255,255,0.45)',marginBottom:2}}>Type</p>
              <p style={{margin:0,fontSize:14,fontWeight:700,color:'#fff',textTransform:'capitalize'}}>{transactionType}</p>
            </div>
            <div style={{background:'rgba(0,0,0,0.2)',borderRadius:10,padding:'10px 14px'}}>
              <p style={{margin:'0 0 6px',fontSize:11,color:'rgba(255,255,255,0.45)'}}>Risk Score</p>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
                <div style={{flex:1,height:5,background:'rgba(255,255,255,0.12)',borderRadius:999,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${riskScore}%`,borderRadius:999,
                    background: riskScore>80?'#ef4444':riskScore>50?'#f59e0b':'#10b981',transition:'width 0.6s ease'}} />
                </div>
                <span style={{fontSize:12,fontWeight:800,color:riskColor,whiteSpace:'nowrap'}}>{riskLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════ RIGHT PANEL ═══════════ */}
        <div style={{flex:1, display:'flex', flexDirection:'column', minWidth:0}}>

          {/* Top bar */}
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px 0'}}>
            <div>
              <p style={{margin:0,fontSize:11,color:'#475569',fontWeight:600,letterSpacing:1.5,textTransform:'uppercase'}}>Receipt Details</p>
            </div>
            <button
              onClick={onClose}
              style={{background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'50%',width:34,height:34,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b',transition:'all 0.2s'}}
              onMouseOver={e=>{e.currentTarget.style.background='rgba(255,255,255,0.12)'; e.currentTarget.style.color='#fff';}}
              onMouseOut={e=>{e.currentTarget.style.background='rgba(255,255,255,0.06)'; e.currentTarget.style.color='#64748b';}}
            >
              <X size={16}/>
            </button>
          </div>

          {/* Receipt ID */}
          <div style={{padding:'14px 24px 0'}}>
            <div style={{background:'rgba(99,102,241,0.07)',border:'1px solid rgba(99,102,241,0.18)',borderRadius:12,padding:'10px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <Hash size={13} color="#818cf8"/>
                <span style={{fontSize:12,color:'#64748b',fontWeight:500}}>Receipt ID</span>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                <span style={{fontFamily:'monospace',fontSize:14,fontWeight:800,color:'#c7d2fe',letterSpacing:1.5}}>{txIdShort}</span>
                <button
                  onClick={handleCopyId}
                  style={{background:'transparent',border:`1px solid ${copied?'rgba(16,185,129,0.4)':'rgba(99,102,241,0.3)'}`,borderRadius:6,padding:'2px 8px',fontSize:11,color:copied?'#34d399':'#818cf8',cursor:'pointer',fontWeight:700,transition:'all 0.2s'}}
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>

          {/* Detail Rows */}
          <div style={{flex:1,overflowY:'auto',padding:'14px 24px 0'}}>
            <div style={{background:'rgba(255,255,255,0.025)',border:'1px solid rgba(255,255,255,0.06)',borderRadius:14,overflow:'hidden'}}>
              {detailRows.map((row, i) => (
                <div key={i} className="rcpt-row" style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px'}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,minWidth:0}}>
                    {row.icon}
                    <span style={{fontSize:12,color:'#64748b',fontWeight:500,whiteSpace:'nowrap'}}>{row.label}</span>
                  </div>
                  <span style={{
                    fontSize:13,fontWeight:700,color:row.color,
                    fontFamily:row.mono?'monospace':'inherit',
                    letterSpacing:row.mono?1:0,
                    maxWidth:220,textAlign:'right',
                    wordBreak:'break-word',
                  }}>{row.value}</span>
                </div>
              ))}

              {detailRows.length === 0 && (
                <div style={{padding:'24px 16px',textAlign:'center',color:'#475569',fontSize:13}}>No additional details available.</div>
              )}
            </div>

            {/* Security badge */}
            <div style={{textAlign:'center',padding:'14px 0 4px'}}>
              <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(16,185,129,0.07)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:999,padding:'5px 14px'}}>
                <Shield size={12} color="#10b981"/>
                <span style={{fontSize:11,color:'#10b981',fontWeight:600,letterSpacing:0.3}}>Protected by FinShield AI Fraud Detection</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{padding:'14px 24px',borderTop:'1px solid rgba(255,255,255,0.05)',display:'flex',gap:10}}>
            <button
              className="rcpt-btn"
              onClick={handleDownload}
              style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(99,102,241,0.3)',background:'rgba(99,102,241,0.1)',color:'#818cf8',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
            >
              <Download size={15}/> Download
            </button>

            {onEmail && (
              <button
                className="rcpt-btn"
                onClick={handleSendEmail}
                disabled={emailLoading}
                style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(16,185,129,0.3)',background:emailSent?'rgba(16,185,129,0.2)':'rgba(16,185,129,0.1)',color:'#34d399',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s',opacity:emailLoading?0.6:1}}
              >
                <Mail size={15}/>{emailLoading?'Sending…':emailSent?'✓ Sent!':'Email'}
              </button>
            )}

            <button
              className="rcpt-btn"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title:`Receipt #${txIdShort}`, text:`FinShield AI — ₹${amount} | ${transactionType}` });
                } else { handleCopyId(); }
              }}
              style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',borderRadius:12,border:'1px solid rgba(251,191,36,0.3)',background:'rgba(251,191,36,0.08)',color:'#fbbf24',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all 0.2s'}}
            >
              <Share2 size={15}/> Share
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
