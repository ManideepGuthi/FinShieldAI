import { useEffect, useState } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { X, Camera, ShieldAlert } from 'lucide-react'

const QRScanner = ({ onScanSuccess, onClose }) => {
  const [error, setError] = useState(null)

  useEffect(() => {
    let scanner = new Html5QrcodeScanner('qr-reader', {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0,
      supportedScanTypes: [0] // Camera
    }, false)

    scanner.render(onScanSuccess, (err) => {
      // Ignore routine scanning errors
      if (err?.includes('NotFoundException')) return
      console.error(err)
    })

    return () => {
      scanner.clear().catch(err => console.error('Failed to clear scanner', err))
    }
  }, [])

  return (
    <div className="p-6 flex flex-col items-center">
      <div className="w-full flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Camera className="w-5 h-5 text-indigo-500" />
          Scan to Pay
        </h3>
        <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-900 bg-black aspect-square relative">
        <div id="qr-reader" className="w-full h-full"></div>
        {/* Overlay for focus area */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-64 h-64 border-2 border-white/50 rounded-2xl"></div>
        </div>
      </div>

      <div className="mt-8 space-y-4 w-full">
        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800 flex items-start gap-3">
          <Camera className="w-5 h-5 text-indigo-500 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-indigo-900 dark:text-indigo-200 leading-tight">Point camera at a FinShield QR</p>
            <p className="text-xs text-indigo-700 dark:text-indigo-400 mt-1">Recipient data will be auto-filled</p>
          </div>
        </div>
      </div>

      <p className="mt-8 text-[10px] text-slate-400 font-medium text-center uppercase tracking-widest flex items-center gap-2">
        <ShieldAlert className="w-3 h-3 text-slate-400" /> 
        SECURE SCAN PROTOCOL ACTIVE
      </p>
    </div>
  )
}

export default QRScanner
