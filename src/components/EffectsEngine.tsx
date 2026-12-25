import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform, useMotionValue, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { StoryChapter } from '../types';
import { ArtVisual } from './ArtVisual';

/* =========================================================
   1. POUR SCROLL — Intense liquid pour stream + top pour bar
   ========================================================= */
export const PourScroll: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 20, restDelta: 0.001 });
  const pourWidth = useTransform(smoothProgress, [0, 1], ['4%', '100%']);

  return (
    <div aria-hidden="true" className="fixed top-0 left-0 right-0 h-1.5 z-50 pointer-events-none bg-[#141413]/10">
      <motion.div
        style={{ width: pourWidth }}
        className="h-full bg-gradient-to-r from-[#E8C99B] via-[#8E1F24] to-[#4A1216] shadow-[0_0_12px_rgba(142,31,36,0.6)]"
      />
    </div>
  );
};

/* =========================================================
   2. CLICK BURST — Delicate editorial sparkle & diamond burst
   ========================================================= */
interface Burst {
  id: number;
  x: number;
  y: number;
}

const BURST_ANGLES = [
  { dx: -26, dy: -22, rot: -18, char: '✦', color: '#8E1F24', size: 'text-sm' },
  { dx: 28, dy: -18, rot: 22, char: '✧', color: '#E8C99B', size: 'text-xs' },
  { dx: -18, dy: 26, rot: 14, char: '•', color: '#4A1216', size: 'text-base' },
  { dx: 24, dy: 24, rot: -20, char: '✦', color: '#8EA09B', size: 'text-xs' },
  { dx: 0, dy: -32, rot: 0, char: '◆', color: '#8E1F24', size: 'text-[10px]' },
];

export const PondRippleLayer: React.FC = () => {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const id = nextId.current++;
      setBursts((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 650);
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-[65] overflow-hidden">
      <AnimatePresence>
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            {BURST_ANGLES.map((p, idx) => (
              <motion.span
                key={`${b.id}-${idx}`}
                initial={{ opacity: 0.95, scale: 0.5, x: b.x - 4, y: b.y - 6, rotate: 0 }}
                animate={{ opacity: 0, scale: 1.15, x: b.x + p.dx, y: b.y + p.dy, rotate: p.rot }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                style={{ color: p.color }}
                className={`absolute leading-none select-none ${p.size}`}
              >
                {p.char}
              </motion.span>
            ))}
          </React.Fragment>
        ))}
      </AnimatePresence>
    </div>
  );
};

/* =========================================================
   3. FOLLOW TEXT — Always-alive magnetic cursor pill
   ========================================================= */
interface FollowTextContextValue {
  setFollowLabel: (label: string | null) => void;
}

const FollowTextContext = createContext<FollowTextContextValue>({
  setFollowLabel: () => {},
});

export const useFollowText = () => useContext(FollowTextContext);

export const FollowTextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <FollowTextContext.Provider value={{ setFollowLabel: () => {} }}>
      {children}
    </FollowTextContext.Provider>
  );
};

/* =========================================================
   4. PHOTO TRAIL — Intense drifting studio art cards
   ========================================================= */
interface TrailItem {
  id: number;
  x: number;
  y: number;
  rotate: number;
  motif: string;
  palette: string[];
}

const TRAIL_MOTIFS = [
  { motif: 'carafe', palette: ['#C84B31', '#E7D8C9', '#141413'] },
  { motif: 'overshirt', palette: ['#3D5A80', '#EAE6DF', '#1D2D44'] },
  { motif: 'serum', palette: ['#4E6E58', '#F2EFE9', '#B8860B'] },
  { motif: 'dial', palette: ['#18181B', '#D97706', '#F4F4F5'] },
  { motif: 'honey', palette: ['#B45309', '#FEF3C7', '#451A03'] },
  { motif: 'coat', palette: ['#1F2937', '#E5E0D8', '#C84B31'] },
];

export const PhotoTrailZone: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const [trails, setTrails] = useState<TrailItem[]>([]);
  const lastSpawn = useRef(0);
  const idxRef = useRef(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    if (now - lastSpawn.current < 48) return;
    lastSpawn.current = now;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const preset = TRAIL_MOTIFS[idxRef.current % TRAIL_MOTIFS.length];
    const id = now + idxRef.current++;
    const rotate = (idxRef.current % 2 === 0 ? 1 : -1) * (6 + (idxRef.current % 14));

    setTrails((prev) => [...prev.slice(-10), { id, x, y, rotate, ...preset }]);
    setTimeout(() => {
      setTrails((prev) => prev.filter((t) => t.id !== id));
    }, 950);
  };

  return (
    <div onMouseMove={handleMouseMove} className={`relative ${className}`}>
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden rounded-[2rem] z-30">
        <AnimatePresence>
          {trails.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0.95, scale: 0.55, rotate: t.rotate, x: t.x - 56, y: t.y - 68 }}
              animate={{ opacity: 0, scale: 1.15, rotate: t.rotate * 1.6, y: t.y - 115 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-28 h-36 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/90"
            >
              <ArtVisual motif={t.motif} palette={t.palette} className="w-full h-full" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="relative z-20 h-full">{children}</div>
    </div>
  );
};

/* =========================================================
   5. BOOK FLIP — Dramatic 3D Page-Turning Story Reader
   ========================================================= */
export const BookFlipReader: React.FC<{
  brandName: string;
  originCity: string;
  founderQuote: string;
  chapters: StoryChapter[];
}> = ({ brandName, originCity, founderQuote, chapters }) => {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const totalPages = chapters.length + 1;

  const go = (next: number) => {
    if (next < 0 || next >= totalPages) return;
    setDirection(next > page ? 1 : -1);
    setPage(next);
  };

  const activeChapter = page > 0 ? chapters[page - 1] : null;

  return (
    <div className="space-y-4">
      <div className="book-perspective relative min-h-[270px]">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={page}
            custom={direction}
            initial={{
              rotateY: direction > 0 ? 105 : -105,
              scale: 0.92,
              opacity: 0,
              transformOrigin: direction > 0 ? 'left center' : 'right center',
            }}
            animate={{
              rotateY: 0,
              scale: 1,
              opacity: 1,
            }}
            exit={{
              rotateY: direction > 0 ? -105 : 105,
              scale: 0.92,
              opacity: 0,
              transformOrigin: direction > 0 ? 'left center' : 'right center',
            }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl liquid-glass p-6 sm:p-9 shadow-[0_28px_60px_-20px_rgba(20,20,19,0.32)] relative overflow-hidden"
          >
            {/* Book Spine Fold */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-[#141413]/18 via-[#141413]/6 to-transparent pointer-events-none"
            />

            {page === 0 ? (
              <div className="space-y-4 pl-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31] inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Studio Monograph • {originCity}
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#141413]/55">COVER</span>
                </div>
                <h3 className="font-editorial text-3xl sm:text-5xl font-semibold">{brandName}</h3>
                <p className="text-sm sm:text-base italic text-[#141413]/85 leading-relaxed border-l-2 border-[#C84B31] pl-4">
                  “{founderQuote}”
                </p>
                <p className="text-xs font-mono-tech text-[#C84B31] pt-2">
                  Click “Next Page” to flip through {chapters.length} studio chapters →
                </p>
              </div>
            ) : (
              activeChapter && (
                <div className="space-y-3 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs uppercase tracking-wider text-[#C84B31] font-semibold">
                      {activeChapter.title}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#141413]/55">
                      PAGE {page} / {chapters.length}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-[#141413]/90 leading-relaxed">
                    {activeChapter.body}
                  </p>
                  <p className="text-xs font-medium text-[#4E6E58] bg-[#4E6E58]/15 px-3 py-1.5 rounded-lg inline-block">
                    {activeChapter.highlight}
                  </p>
                </div>
              )
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Page controls */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full liquid-glass text-xs font-medium disabled:opacity-35 hover:border-[#141413] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev Page
        </button>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => go(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                page === idx ? 'w-7 bg-[#C84B31]' : 'w-2 bg-[#141413]/25'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page === totalPages - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium disabled:opacity-35 hover:bg-[#C84B31] transition-colors cursor-pointer"
        >
          Next Page
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
