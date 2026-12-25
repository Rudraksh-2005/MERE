import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Check, ArrowRight, Compass } from 'lucide-react';
import { useApp } from '../context/AppContext';

const PRODUCT_TYPES = [
  { id: 'Home & Living', label: 'Home & Living', desc: 'Hand-thrown ceramics, vessels & tactile rituals' },
  { id: 'Apparel & Textile', label: 'Apparel & Textile', desc: 'Ahimsa silk, Kutch kala cotton & handloom' },
  { id: 'Botanical Skincare', label: 'Botanical Skincare', desc: 'Single-estate serums & plastic-free care' },
  { id: 'Craft Tech', label: 'Craft Tech', desc: 'CNC brass instruments & analog desk tools' },
  { id: 'Artisanal Pantry', label: 'Artisanal Pantry', desc: 'Himalayan wildflower honeys & micro-season spice' },
  { id: 'Objects & Accessories', label: 'Objects & Accessories', desc: 'Sculptural incense monoliths & studio objects' },
];

export const EntrySelectorModal: React.FC = () => {
  const { entrySelectorOpen, preferredCategories, saveEntryPreferences } = useApp();
  const [selected, setSelected] = useState<string[]>(preferredCategories);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <AnimatePresence>
      {entrySelectorOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 20, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl bg-red-stripe p-3 sm:p-5 rounded-[2.25rem] border-2 border-[#141413] shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="bg-[#F7F4EE] p-6 sm:p-9 rounded-[1.5rem] border border-[#141413]/20">
            <div className="flex items-center justify-between gap-4 mb-2">
              <span className="inline-flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
                <Compass className="w-3.5 h-3.5" />
                Welcome to MERÉ • Personalize This Visit
              </span>
            </div>

            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold leading-tight">
              What kind of products are you looking to buy today?
            </h2>
            <p className="text-xs sm:text-sm text-[#141413]/65 mt-2 mb-6">
              Choose one or more categories — we’ll introduce you to the independent Indian startups crafting them and their product lineups.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
              {PRODUCT_TYPES.map((pt) => {
                const isSelected = selected.includes(pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => toggle(pt.id)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#141413] text-[#F7F4EE] border-[#141413] shadow-lg'
                        : 'bg-[#FAF8F3] border-[#141413]/12 hover:border-[#141413]/40'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm">{pt.label}</p>
                      <p className={`text-xs mt-1 ${isSelected ? 'text-[#F7F4EE]/70' : 'text-[#141413]/60'}`}>
                        {pt.desc}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'bg-[#E29D3E] text-[#141413]' : 'border border-[#141413]/25'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#141413]/10">
              <button
                type="button"
                onClick={() => saveEntryPreferences([])}
                className="text-xs font-medium text-[#141413]/65 hover:text-[#141413] cursor-pointer"
              >
                Show me all startups & categories
              </button>

              <button
                type="button"
                onClick={() => saveEntryPreferences(selected)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#C84B31] text-[#F7F4EE] hover:bg-[#141413] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {selected.length > 0
                    ? `Introduce Me (${selected.length} Selected)`
                    : 'Explore All Startups'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
