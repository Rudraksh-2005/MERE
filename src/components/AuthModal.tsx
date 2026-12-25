import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, login, register } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role: 'shopper', city });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="w-full max-w-md bg-oxblood-polka p-3 sm:p-4 rounded-[2.25rem] border border-[#141413]/25 shadow-2xl relative"
          >
            <div className="bg-[#F7F4EE] rounded-[1.5rem] p-6 sm:p-7 relative">
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#141413]/8 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
              MERÉ ACCESS
            </span>
            <h2 className="font-editorial text-3xl font-semibold mt-1">
              {mode === 'login' ? 'Welcome back' : 'Join Independent India'}
            </h2>
            <p className="text-xs text-[#141413]/65 mt-1 mb-5">
              Sign in or create your shopper account to save studios, track orders, and leave verified reviews.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
                  />
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City (e.g. Jaipur, Mumbai, Bengaluru)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
                  />
                </>
              )}
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
              />

              {error && <p className="text-xs text-[#C84B31] font-medium">{error}</p>}

              <button
                disabled={busy}
                className="w-full py-3 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              </button>
            </form>

            <p className="text-center text-xs text-[#141413]/65 mt-4">
              {mode === 'login' ? 'New to Meré? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-[#C84B31] font-semibold hover:underline cursor-pointer"
              >
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
