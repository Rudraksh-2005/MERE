import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowUpRight, Plus, Check, SlidersHorizontal } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Product } from '../types';
import { ArtVisual } from '../components/ArtVisual';
import { useApp } from '../context/AppContext';

const PERSONALITIES = ['Minimalist', 'Creative', 'Grounded', 'Tech-Forward', 'Conscious', 'Mindful', 'Bold'];
const INTERESTS = [
  'Specialty Coffee',
  'Slow Fashion',
  'Ceramics',
  'Ayurveda',
  'Desk Setup',
  'Zero-Waste',
  'Architecture',
  'Culinary',
];
const OCCASIONS = ['Everyday Ritual', 'Housewarming', 'Workwear', 'Desk Upgrade', 'Gifting', 'Travel'];

interface DiscoveryResponse {
  editorialNote: string;
  capsuleName: string;
  matches: Array<{
    product: Product;
    matchScore: number;
    withinBudget: boolean;
    aiReason: string;
  }>;
  recommendedBrands: Array<{
    id: string;
    slug: string;
    name: string;
    origin_city: string;
    tagline: string;
    accent_color: string;
    topScore: number;
  }>;
}

export const AiMusePage: React.FC = () => {
  const { addToCart } = useApp();
  const [personality, setPersonality] = useState<string[]>(['Minimalist', 'Creative']);
  const [interests, setInterests] = useState<string[]>(['Specialty Coffee', 'Architecture']);
  const [occasion, setOccasion] = useState('Housewarming');
  const [budgetMaxInr, setBudgetMaxInr] = useState(5000);
  const [needOrPrompt, setNeedOrPrompt] = useState(
    'Tactile handmade objects with honest Indian materials for my morning ritual and studio desk.'
  );
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const runDiscovery = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<DiscoveryResponse>('/api/ai/discover', {
        method: 'POST',
        body: JSON.stringify({ personality, interests, occasion, budgetMaxInr, needOrPrompt }),
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-24">
      {/* DARK OBSIDIAN AI STUDIO HEADER */}
      <section className="bg-[#141413] text-[#F7F4EE] py-12 sm:py-16 border-b border-[#F7F4EE]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F4EE]/10 text-[#E29D3E] font-mono-tech text-[10px] uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5" />
              Meré Muse • AI Discovery Engine
            </span>
            <h1 className="font-editorial text-4xl sm:text-6xl font-semibold leading-[1.03]">
              Tell us who you are. We’ll find the studios{' '}
              <span className="italic text-[#E29D3E] font-normal">made for you.</span>
            </h1>
            <p className="text-sm text-[#F7F4EE]/70 max-w-2xl leading-relaxed">
              Instead of endless algorithmic ads, Meré Muse matches your personality, values, and ₹ budget directly with emerging Indian makers.
            </p>
          </div>

          <div className="lg:col-span-5 bg-[#1E1E1C] rounded-3xl p-6 border border-[#F7F4EE]/10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono-tech text-[#E29D3E]">
              <SlidersHorizontal className="w-4 h-4" />
              HOW IT MATCHES
            </div>
            <p className="text-xs text-[#F7F4EE]/75 leading-relaxed">
              1. Scores personality & craft provenance vectors across verified Indian studios.
              <br />
              2. Filters for honest ₹ INR value & active launch privileges.
              <br />
              3. Explains why each piece belongs in your life.
            </p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE QUIZ / CONCIERGE FORM */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
        <form
          onSubmit={runDiscovery}
          className="bg-[#FAF8F3] rounded-[2rem] border border-[#141413]/15 p-6 sm:p-8 shadow-xl space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65 mb-2.5">
                1. Your Personality Vibe
              </label>
              <div className="flex flex-wrap gap-2">
                {PERSONALITIES.map((p) => {
                  const active = personality.includes(p);
                  return (
                    <button
                      type="button"
                      key={p}
                      onClick={() => toggleItem(personality, setPersonality, p)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        active ? 'bg-[#141413] text-[#F7F4EE]' : 'bg-[#EAE4D8] text-[#141413]/80 hover:bg-[#E0D7C6]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 text-[#E29D3E]" />}
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65 mb-2.5">
                2. Interests & Craft Worlds
              </label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((i) => {
                  const active = interests.includes(i);
                  return (
                    <button
                      type="button"
                      key={i}
                      onClick={() => toggleItem(interests, setInterests, i)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        active ? 'bg-[#C84B31] text-[#F7F4EE]' : 'bg-[#EAE4D8] text-[#141413]/80 hover:bg-[#E0D7C6]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {i}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-2 border-t border-[#141413]/10">
            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65 mb-2">
                3. Occasion / Need
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65 mb-2">
                <span>4. Max Budget</span>
                <span className="text-[#C84B31] font-semibold">{formatINR(budgetMaxInr)}</span>
              </div>
              <input
                type="range"
                min={700}
                max={10000}
                step={250}
                value={budgetMaxInr}
                onChange={(e) => setBudgetMaxInr(Number(e.target.value))}
                className="w-full accent-[#C84B31] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono-tech text-[#141413]/45 mt-1">
                <span>₹700</span>
                <span>₹5,000</span>
                <span>₹10,000</span>
              </div>
            </div>

            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65 mb-2">
                5. Describe What You’re Seeking
              </label>
              <input
                value={needOrPrompt}
                onChange={(e) => setNeedOrPrompt(e.target.value)}
                placeholder="e.g. breathable handloom jacket or brass desk tool..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-sm font-medium cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#E29D3E]" />
              <span>{loading ? 'Curating Your Capsule...' : 'Curate My Discovery Capsule'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* AI CURATED RESULTS */}
      {result && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 space-y-8"
        >
          <div className="p-6 sm:p-8 rounded-3xl bg-[#EAE4D8]/80 border border-[#141413]/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
                AI Curated Capsule
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">{result.capsuleName}</h2>
              <p className="text-sm text-[#141413]/75 mt-2 max-w-3xl">{result.editorialNote}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {result.recommendedBrands.map((b) => (
                <Link
                  key={b.id}
                  to={`/brand/${b.slug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF8F3] border border-[#141413]/15 text-xs font-medium hover:border-[#141413]"
                >
                  <span>{b.name}</span>
                  <span className="text-[#141413]/50">• {b.origin_city}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {result.matches.map(({ product, matchScore, aiReason }) => (
              <div
                key={product.id}
                className="bg-[#FAF8F3] rounded-3xl border border-[#141413]/12 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative">
                    <ArtVisual
                      motif={product.art_theme?.motif}
                      palette={product.art_theme?.palette}
                      originCity={product.origin_city}
                      className="aspect-[4/3] w-full"
                    />
                    <span className="absolute top-3 right-3 font-mono-tech text-xs font-semibold px-3 py-1 rounded-full bg-[#4E6E58] text-[#F7F4EE]">
                      {matchScore}% Match
                    </span>
                  </div>
                  <div className="p-5 space-y-2.5">
                    <Link
                      to={`/brand/${product.brand_slug}`}
                      className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C84B31] hover:underline"
                    >
                      {product.brand_name}
                    </Link>
                    <Link to={`/product/${product.id}`}>
                      <h3 className="font-editorial text-2xl font-semibold hover:text-[#C84B31]">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#141413]/75 leading-relaxed bg-[#F7F4EE] p-3 rounded-xl border border-[#141413]/8">
                      <strong className="text-[#141413]">Why Muse picked this:</strong> {aiReason}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0 flex items-center justify-between">
                  <span className="font-mono-tech text-base font-semibold">{formatINR(product.price_inr)}</span>
                  <button
                    onClick={() => addToCart(product)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to Bag
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
};
