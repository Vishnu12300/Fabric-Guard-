import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, ArrowLeft, ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';
import { detectFabricDefects, DetectionResult } from '../services/geminiService';
import { auth, db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Detection() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'idle' | 'upload' | 'camera'>('idle');
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Camera handling
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (mode === 'camera') {
      const startCamera = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setIsCameraActive(true);
          }
        } catch (err) {
          console.error("Camera error:", err);
          setError("Could not access camera");
        }
      };
      startCamera();
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mode]);

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImage(dataUrl);
      processImage(dataUrl);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setImage(dataUrl);
        processImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (dataUrl: string) => {
    setLoading(true);
    setError(null);
    try {
      const detection = await detectFabricDefects(dataUrl);
      setResult(detection);
      
      // Save to Firestore
      if (db && auth?.currentUser) {
        await addDoc(collection(db, 'scans'), {
          userId: auth.currentUser.uid,
          defectType: detection.isFabric ? detection.defectType : 'Not Fabric',
          confidence: detection.confidence,
          timestamp: serverTimestamp(),
        });
      }
    } catch (err) {
      setError("Detection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <header className="p-6 flex justify-between items-center border-b border-white/5">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
          <span className="text-sm font-medium uppercase tracking-widest">Back</span>
        </button>
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-accent w-6 h-6" />
          <span className="font-bold tracking-tight">DETECTION LAB</span>
        </div>
        <div className="w-10" />
      </header>

      <main className="p-6 max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {mode === 'idle' && (
            <motion.div 
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-12"
            >
              <button 
                onClick={() => setMode('camera')}
                className="flex flex-col items-center justify-center p-12 bg-[#151515] rounded-3xl border border-white/5 hover:border-accent transition-all group"
              >
                <Camera size={48} className="mb-4 text-gray-500 group-hover:text-accent transition-colors" />
                <span className="text-xl font-bold">LIVE CAMERA</span>
                <span className="text-xs text-gray-500 mt-2 uppercase tracking-widest">Real-time Scanning</span>
              </button>
              
              <div className="relative">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                />
                <div className="flex flex-col items-center justify-center p-12 bg-[#151515] rounded-3xl border border-white/5 hover:border-accent transition-all group h-full">
                  <Upload size={48} className="mb-4 text-gray-500 group-hover:text-accent transition-colors" />
                  <span className="text-xl font-bold">UPLOAD IMAGE</span>
                  <span className="text-xs text-gray-500 mt-2 uppercase tracking-widest">Static Analysis</span>
                </div>
              </div>
            </motion.div>
          )}

          {mode !== 'idle' && !image && (
            <motion.div 
              key="active"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative aspect-video bg-black rounded-3xl overflow-hidden border border-white/10"
            >
              {mode === 'camera' && (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-64 border-2 border-accent/30 rounded-3xl border-dashed animate-pulse" />
                  </div>
                  <div className="absolute bottom-8 left-0 right-0 flex justify-center">
                    <button 
                      onClick={handleCapture}
                      className="w-20 h-20 bg-white rounded-full border-8 border-white/20 hover:scale-110 transition-transform"
                    />
                  </div>
                </>
              )}
            </motion.div>
          )}

          {image && (
            <motion.div 
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="relative rounded-3xl overflow-hidden border border-white/10">
                <img src={image} alt="Captured" className="w-full h-auto" />
                
                {/* Defect Overlays */}
                {result?.isFabric && result.boxes.map((box, i) => (
                  <div 
                    key={i}
                    className="absolute border-2 border-red-500 bg-red-500/10"
                    style={{
                      left: `${box.x}%`,
                      top: `${box.y}%`,
                      width: `${box.width}%`,
                      height: `${box.height}%`
                    }}
                  >
                    <span className="absolute -top-6 left-0 text-[10px] bg-red-500 text-white px-1 font-bold uppercase">
                      {result.defectType}
                    </span>
                  </div>
                ))}

                {loading && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
                    <RefreshCw className="w-12 h-12 text-accent animate-spin" />
                    <p className="text-sm font-bold tracking-[0.2em] uppercase">Analyzing Fabric...</p>
                  </div>
                )}
              </div>

              <div className="bg-[#151515] p-8 rounded-3xl border border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="space-y-1 text-center md:text-left">
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Analysis Result</p>
                  <h3 className="text-3xl font-bold">
                    {!result ? '...' : !result.isFabric ? 'NOT FABRIC' : result.defectType.toUpperCase()}
                  </h3>
                  {result?.isFabric && (
                    <p className="text-accent-green font-mono text-sm">Confidence: {(result.confidence * 100).toFixed(1)}%</p>
                  )}
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={reset}
                    className="px-8 py-4 bg-white text-black rounded-xl font-bold hover:bg-accent transition-colors"
                  >
                    NEW SCAN
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex items-center gap-3 text-red-500">
                  <AlertCircle size={20} />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
