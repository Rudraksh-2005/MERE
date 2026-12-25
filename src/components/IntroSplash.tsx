import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const IntroSplash: React.FC = () => {
  const [show, setShow] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('mere_intro_seen') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => {
      setShow(false);
      try {
        sessionStorage.setItem('mere_intro_seen', '1');
      } catch {
        // ignore storage errors
      }
    }, 1850);
    return () => clearTimeout(timer);
  }, [show]);

  const dismiss = () => {
    setShow(false);
    try {
      sessionStorage.setItem('mere_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="mere-intro-curtain"
          initial={{ y: 0 }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.78, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] bg-[#361014] flex flex-col items-center justify-center px-6 overflow-hidden"
        >
          {/* Subtle woven oxblood-plaid texture matching the site */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-oxblood-plaid opacity-[0.25] pointer-events-none"
          />
          {/* Soft warm buttercream-gold glow behind logo */}
          <div
            aria-hidden="true"
            className="absolute w-96 h-96 rounded-full bg-[#F3D5B5]/12 blur-3xl pointer-events-none"
          />
          {/* Bottom sage-hearts curtain hem */}
          <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-3 bg-sage-hearts opacity-85" />

          <div className="relative z-10 flex flex-col items-center text-center gap-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="relative p-2.5 rounded-full bg-[#F9F2E2]/10 border border-[#F3D5B5]/45 shadow-2xl"
            >
              <img
                src="/mere-logo.png"
                alt="MERÉ"
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border border-[#F9F2E2]/35"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25 }}
              className="space-y-1.5"
            >
              <p className="font-editorial italic text-xl sm:text-2xl text-[#F9F2E2]">
                discover what’s next
              </p>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.26em] text-[#F3D5B5]">
                Independent Makers · India &amp; Beyond
              </p>
            </motion.div>

            {/* Hairline champagne loading trace */}
            <div className="w-40 h-[1.5px] bg-[#F9F2E2]/20 rounded-full overflow-hidden mt-2">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-[#F3D5B5]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="absolute bottom-7 right-7 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#F9F2E2]/65 hover:text-[#F3D5B5] transition-colors cursor-pointer"
          >
            Skip →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
