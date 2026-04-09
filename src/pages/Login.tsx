import React from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { motion } from 'motion/react';

export default function Login() {
  const handleLogin = async () => {
    if (!auth || !googleProvider) {
      alert("Firebase is not initialized. Please check your configuration.");
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center space-y-8"
      >
        <div className="space-y-2">
          <h1 className="text-5xl font-bold tracking-tighter text-white">
            FABRIC <span className="text-accent">GUARD</span> AI
          </h1>
          <p className="text-gray-400 text-sm uppercase tracking-[0.2em]">Precision Quality Control</p>
        </div>

        <div className="py-12">
          <button
            onClick={handleLogin}
            className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-transparent border-2 border-white rounded-full hover:bg-white hover:text-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white"
          >
            <span className="relative">SIGN IN WITH GOOGLE</span>
          </button>
        </div>

        <p className="text-xs text-gray-500 max-w-[280px] mx-auto leading-relaxed">
          Secure access to industrial-grade fabric defect detection powered by advanced neural networks.
        </p>
      </motion.div>
    </div>
  );
}
