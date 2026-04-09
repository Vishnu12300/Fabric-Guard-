import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auth, db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { motion } from 'motion/react';
import { LogOut, Scan, History, ShieldCheck } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalScans: 0, lastResult: 'N/A' });
  const user = auth?.currentUser;

  useEffect(() => {
    async function fetchStats() {
      if (!db || !user) return;
      try {
        const q = query(
          collection(db, 'scans'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'desc')
        );
        const querySnapshot = await getDocs(q);
        const total = querySnapshot.size;
        const last = querySnapshot.docs[0]?.data()?.defectType || 'N/A';
        setStats({ totalScans: total, lastResult: last });
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
    }
    fetchStats();
  }, [user]);

  return (
    <div className="min-h-screen bg-background text-white p-6 md:p-12">
      <nav className="flex justify-between items-center mb-16">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-accent w-8 h-8" />
          <span className="text-xl font-bold tracking-tight">FABRIC GUARD AI</span>
        </div>
        <button 
          onClick={() => auth?.signOut()}
          className="text-gray-400 hover:text-white transition-colors flex items-center gap-2 text-sm uppercase tracking-wider"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </nav>

      <main className="max-w-4xl mx-auto space-y-12">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-2"
        >
          <h2 className="text-4xl font-light">Welcome back,</h2>
          <p className="text-2xl font-bold text-accent">{user?.displayName || 'Operator'}</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-[#151515] p-8 rounded-2xl border border-white/5 space-y-4"
          >
            <div className="flex items-center gap-3 text-gray-400">
              <History size={20} />
              <span className="text-xs uppercase tracking-widest font-semibold">Total Scans</span>
            </div>
            <p className="text-6xl font-bold">{stats.totalScans}</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-[#151515] p-8 rounded-2xl border border-white/5 space-y-4"
          >
            <div className="flex items-center gap-3 text-gray-400">
              <Scan size={20} />
              <span className="text-xs uppercase tracking-widest font-semibold">Last Result</span>
            </div>
            <p className="text-3xl font-bold text-accent-green truncate">{stats.lastResult}</p>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="pt-8"
        >
          <Link 
            to="/detect"
            className="block w-full bg-white text-black text-center py-6 rounded-2xl font-bold text-xl hover:bg-accent hover:text-black transition-all duration-300 neon-glow"
          >
            START NEW DETECTION
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
