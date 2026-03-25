import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

const CameraCapture = ({ onCapture }) => {
  const webcamRef = useRef(null);
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    setImgSrc(imageSrc);
    onCapture(imageSrc);
  }, [webcamRef, onCapture]);

  const retake = () => {
    setImgSrc(null);
    onCapture(null);
  };

  const handleUserMediaError = (err) => {
    console.error("Webcam error:", err);
    setError("Could not access camera. Please ensure permissions are granted.");
  };

  return (
    <div className="space-y-4">
      {!imgSrc ? (
        <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-black aspect-video flex items-center justify-center">
          {error ? (
            <div className="text-center p-6 text-rose-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-bold">{error}</p>
              <button 
                type="button"
                onClick={() => setError(null)}
                className="mt-4 text-xs underline font-bold"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "user" }}
                onUserMediaError={handleUserMediaError}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                <button
                  type="button"
                  onClick={capture}
                  className="w-14 h-14 bg-white/20 hover:bg-white/40 backdrop-blur-md border-2 border-white rounded-full flex items-center justify-center transition-all group"
                >
                  <div className="w-10 h-10 bg-white rounded-full group-active:scale-90 transition-transform" />
                </button>
              </div>
              <div className="absolute top-4 left-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/20">
                  <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest">Live Stream</span>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="relative rounded-2xl overflow-hidden border-2 border-primary bg-slate-900 aspect-video">
          <img src={imgSrc} alt="Captured" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in zoom-in duration-300">
              <CheckCircle className="w-6 h-6 text-emerald-500" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">Photo Captured!</span>
            </div>
          </div>
          <button
            type="button"
            onClick={retake}
            className="absolute bottom-4 right-4 flex items-center gap-2 px-4 py-2 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Retake Photo
          </button>
        </div>
      )}
      
      <p className="text-[11px] text-slate-500 text-center font-medium italic">
        Identity photo is required for on-spot verification compliance.
      </p>
    </div>
  );
};

export default CameraCapture;
