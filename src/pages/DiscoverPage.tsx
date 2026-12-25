import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  Sparkles,
  ArrowUpRight,
  Search,
  Plus,
  BookOpen,
  X,
  Heart,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Brand, Campaign, Product } from '../types';
import { ArtVisual } from '../components/ArtVisual';
import { useApp } from '../context/AppContext';
import { BookFlipReader, PhotoTrailZone, useFollowText } from '../components/EffectsEngine';
import { DiscoveryGraph } from '../components/DiscoveryGraph';

// Hand-art-directed asymmetric 12-column rhythm for the Discovery Feed
const EDITORIAL_SLOTS = [
  { span: 'md:col-span-7', aspect: 'aspect-[16/10]', offset: '', tilt: '' },
  { span: 'md:col-span-5', aspect: 'aspect-[3/4]', offset: 'md:mt-20', tilt: 'md:rotate-[1deg]' },
  { span: 'md:col-span-4', aspect: 'aspect-square', offset: 'md:-mt-8', tilt: 'md:-rotate-[1.2deg]' },
  { span: 'md:col-span-5', aspect: 'aspect-[4/3]', offset: 'md:mt-10', tilt: '' },
  { span: 'md:col-span-3', aspect: 'aspect-[3/4]', offset: 'md:mt-24', tilt: 'md:rotate-[1.4deg]' },
  { span: 'md:col-span-8', aspect: 'aspect-[16/9]', offset: 'md:-mt-6', tilt: '' },
  { span: 'md:col-span-4', aspect: 'aspect-[4/5]', offset: 'md:mt-14', tilt: 'md:-rotate-[0.8deg]' },
];

export const DiscoverPage: React.FC = () => {
  const { addToCart, preferredCategories, setEntrySelectorOpen, user, setAuthModalOpen } = useApp();
  const { setFollowLabel } = useFollowText();
  const { scrollYProgress } = useScroll();
  const sunsetBg = useTransform(
    scrollYProgress,
    [0, 0.35, 0.7, 1],
    ['#F9F2E2', '#F5E4D4', '#EED4C4', '#3A1216']
  );
  const sunY = useTransform(scrollYProgress, [0, 1], ['8%', '76%']);
  const sunColor = useTransform(scrollYProgress, [0, 0.5, 1], ['#E8C99B', '#D9A794', '#8E1F24']);
  const heroFloatY = useTransform(scrollYProgress, [0, 0.25], [0, -48]);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [hiddenGems, setHiddenGems] = useState<Brand[]>([]);
  const [newAndNoticed, setNewAndNoticed] = useState<Brand[]>([]);
  const [weeklyDrops, setWeeklyDrops] = useState<Product[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [graphNodes, setGraphNodes] = useState<any[]>([]);
  const [aesthetics, setAesthetics] = useState<string[]>(['All']);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedAesthetic, setSelectedAesthetic] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [storyBrand, setStoryBrand] = useState<Brand | null>(null);
  const [colOpen, setColOpen] = useState(false);
  const [colTitle, setColTitle] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colMood, setColMood] = useState('Slow Craft');
  const [colProductIds, setColProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDiscover = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedAesthetic !== 'All') params.set('aesthetic', selectedAesthetic);
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    apiFetch<{
      brands: Brand[];
      products: Product[];
      campaigns: Campaign[];
      hiddenGems: Brand[];
      newAndNoticed: Brand[];
      weeklyDrops: Product[];
      collections: any[];
      followedBrandIds: string[];
      graph: any[];
      aesthetics: string[];
      categories: string[];
    }>(`/api/discover?${params.toString()}`)
      .then((res) => {
        setBrands(res.brands);
        setProducts(res.products);
        setCampaigns(res.campaigns);
        setHiddenGems(res.hiddenGems || []);
        setNewAndNoticed(res.newAndNoticed || []);
        setWeeklyDrops(res.weeklyDrops || []);
        setCollections(res.collections || []);
        setFollowedIds(res.followedBrandIds || []);
        setGraphNodes(res.graph || []);
        setAesthetics(res.aesthetics);
        setCategories(res.categories);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDiscover();
  }, [selectedAesthetic, selectedCategory, searchQuery, user]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    await apiFetch('/api/collections', {
      method: 'POST',
      body: JSON.stringify({
        title: colTitle,
        description: colDesc,
        moodTag: colMood,
        productIds: colProductIds,
      }),
    });
    setColOpen(false);
    setColTitle('');
    setColDesc('');
    setColProductIds([]);
    fetchDiscover();
  };

  const toggleFollow = async (brandId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const res = await apiFetch<{ following: boolean }>(`/api/brands/${brandId}/follow`, { method: 'POST' });
    setFollowedIds((prev) => (res.following ? [...prev, brandId] : prev.filter((id) => id !== brandId)));
  };

  const spotlightBrand = brands[spotlightIndex % Math.max(brands.length, 1)];
  const activeProducts =
    preferredCategories.length > 0 && selectedCategory === 'All'
      ? products.filter((p) => preferredCategories.includes(p.category))
      : products;

  const startupsWithProducts = brands
    .map((brand) => ({
      brand,
      items: activeProducts.filter((p) => p.brand_id === brand.id),
    }))
    .filter((entry) => entry.items.length > 0);

  return (
    <motion.div style={{ backgroundColor: sunsetBg }} className="pb-28 relative overflow-hidden">
      {/* SUNSET SCROLL — Setting Sun Orb */}
      <motion.div
        aria-hidden="true"
        style={{ top: sunY, backgroundColor: sunColor }}
        className="fixed left-1/2 -translate-x-1/2 w-[18rem] h-[18rem] sm:w-[38rem] sm:h-[38rem] rounded-full blur-3xl opacity-45 pointer-events-none z-0"
      />

      <div className="relative z-10">
        {/* 1. UNBOXED ASYMMETRIC MAGAZINE COVER WITH LOW-OPACITY TEXTILE MIXTURE */}
        <section className="relative pt-10 sm:pt-14 pb-16 overflow-hidden">
          {/* Richer low-opacity gingham-stars + sage-hearts radial wash */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gingham-stars opacity-[0.26] pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse 92% 88% at 60% 44%, black 22%, transparent 86%)',
              WebkitMaskImage: 'radial-gradient(ellipse 92% 88% at 60% 44%, black 22%, transparent 86%)',
            }}
          />
          {/* Soft buttercream reading halo strictly under the headline so text stays razor sharp */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-full lg:w-[62%] pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 75% 70% at 32% 45%, rgba(249,242,226,0.82) 0%, rgba(249,242,226,0.42) 55%, transparent 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -top-20 -left-20 w-[30rem] h-[30rem] rounded-full bg-sage-hearts opacity-[0.34] pointer-events-none"
            style={{
              maskImage: 'radial-gradient(circle, black 32%, transparent 74%)',
              WebkitMaskImage: 'radial-gradient(circle, black 32%, transparent 74%)',
            }}
          />
          {/* Floating vintage postage stamp tucked between headline & spotlight print */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col items-center justify-center absolute top-16 left-[53%] -rotate-[6deg] w-24 h-28 bg-[#F9F2E2] p-1.5 border-2 border-dashed border-[#8E1F24]/45 shadow-lg rounded-md pointer-events-none z-10"
          >
            <div className="w-full h-full bg-cream-polka border border-[#8E1F24]/25 flex flex-col items-center justify-center text-center p-1">
              <span className="font-mono-tech text-[8px] uppercase tracking-[0.14em] text-[#8E1F24]">Air Mail</span>
              <span className="font-editorial italic text-lg font-semibold text-[#4A1216] leading-none my-0.5">2026</span>
              <span className="font-mono-tech text-[7px] uppercase tracking-[0.12em] text-[#4A1216]/75">Global</span>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
          <PhotoTrailZone>
            <div
              onMouseEnter={() => setFollowLabel('Sweep for Studio Trail')}
              onMouseLeave={() => setFollowLabel(null)}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-start lg:pr-6"
            >
              {/* Left open-canvas typography */}
              <div className="lg:col-span-8 pt-2">
                <div className="flex items-center gap-3.5 mb-5">
                  <img
                    src="/mere-logo.png"
                    alt="MERÉ logo"
                    className="w-11 h-11 rounded-full object-cover border border-[#4A1216]/25 shadow-sm shrink-0"
                  />
                  <p className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[#8E1F24]">
                    Independent Makers · India &amp; Beyond
                  </p>
                </div>

                <h1 className="font-editorial text-[2.6rem] sm:text-[4.8rem] lg:text-[6.2rem] font-medium leading-[0.96] tracking-[-0.03em] text-[#231412]">
                  Things made <br />
                  by <span className="italic font-normal text-[#8E1F24] underline decoration-[#8E1F24]/30 decoration-2 underline-offset-8">real hands,</span>{' '}
                  <span aria-hidden="true" className="hidden sm:inline-block text-[#8E1F24] text-3xl lg:text-4xl align-top -ml-1">✦</span>
                  <br />
                  before everyone knows.
                </h1>

                <div className="mt-10 max-w-lg flex items-center gap-3 border-b border-[#141413] pb-2">
                  <Search className="w-4 h-4 text-[#141413]/55 shrink-0" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find a city (Jaipur, Shillong, Kochi), craft, or maker..."
                    className="w-full bg-transparent text-sm placeholder:text-[#141413]/45 focus:outline-none"
                  />
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-7">
                  <Link
                    to="/scout"
                    className="inline-flex items-center gap-2 rounded-full text-xs font-mono-tech uppercase tracking-[0.16em] bg-[#231412] text-[#F9F2E2] px-6 py-3.5 hover:bg-[#8E1F24] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E8C99B]" />
                    Ask MERÉ Scout
                  </Link>
                  <Link
                    to="/seller"
                    className="inline-flex items-center gap-1.5 text-xs font-mono-tech uppercase tracking-[0.16em] border-b border-[#231412] pb-1 hover:text-[#8E1F24] hover:border-[#8E1F24] transition-colors"
                  >
                    Add your startup <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Creative Studio-Table Collage Filling Hero Breathing Space */}
                <div className="mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                  <div className="flex items-center gap-4">
                    {/* Overlapping mini textile swatches */}
                    <div className="flex items-center -space-x-3 shrink-0">
                      <span
                        aria-hidden="true"
                        className="w-12 h-14 rounded-xl bg-gingham-stars border-2 border-[#F9F2E2] shadow-md -rotate-[8deg]"
                      />
                      <span
                        aria-hidden="true"
                        className="w-12 h-14 rounded-xl bg-sage-hearts border-2 border-[#F9F2E2] shadow-md rotate-[3deg] translate-y-1"
                      />
                      <span
                        aria-hidden="true"
                        className="w-12 h-14 rounded-xl bg-oxblood-polka border-2 border-[#F9F2E2] shadow-md rotate-[10deg]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E1F24]">
                        {brands.length || 6} studios • {products.length || 10} objects
                      </p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-editorial italic text-[#231412]/75">
                        {['Jaipur', 'Shillong', 'Kochi', 'Bengaluru', 'Dehradun', 'Ahmedabad'].map((city) => (
                          <button
                            key={city}
                            type="button"
                            onClick={() => setSearchQuery(city)}
                            className="hover:text-[#8E1F24] hover:underline underline-offset-2 cursor-pointer"
                          >
                            {city}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Hand-drawn margin note + Spinning Circular Postage Stamp Seal */}
                  <div className="hidden xl:flex items-center gap-4 text-[#8E1F24] pb-1 pr-2">
                    <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 100 100" className="w-full h-full animate-slow-spin text-[#4A1216]">
                        <defs>
                          <path id="mereSealPath" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
                        </defs>
                        <text fontSize="8.5" fontFamily="monospace" letterSpacing="2.4" fill="currentColor">
                          <textPath href="#mereSealPath">• INDIE INDIA INDEX • 2026 •</textPath>
                        </text>
                      </svg>
                      <img
                        src="/mere-logo.png"
                        alt="MERÉ seal"
                        className="w-10 h-10 rounded-full object-cover border border-[#F9F2E2] shadow-sm absolute"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-editorial italic text-lg leading-tight text-right">
                        pinned fresh <br /> this week
                      </span>
                      <svg viewBox="0 0 64 36" className="w-14 h-9 fill-none stroke-current" strokeWidth="1.4" strokeLinecap="round">
                        <path d="M4 28 Q 28 28, 56 8" />
                        <path d="M47 7 L 57 7.5 L 54 17" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right pinned studio print — layered oxblood-polka backing + ribbon tag + washi tape */}
              {spotlightBrand && (
                <motion.div style={{ y: heroFloatY }} className="lg:col-span-4 lg:mt-14 relative lg:mr-2">
                  {/* Layered tilted backing print for 3D depth */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute -bottom-3 -right-3 top-4 left-4 rounded-[1.85rem] bg-oxblood-polka opacity-85 border border-[#4A1216]/30 -rotate-[2.5deg] shadow-xl"
                  />
                  {/* Tucked ribbon badge spaced cleanly away from the tape & backing */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-flex absolute -top-6 right-4 z-30 bg-[#5C746E] text-[#F9F2E2] font-mono-tech text-[9px] uppercase tracking-[0.18em] px-3.5 py-1.5 rounded-full shadow-md rotate-[5deg] border border-[#F9F2E2]/80"
                  >
                    New Drop
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute -top-3 left-6 z-30 w-18 h-5 bg-red-stripe washi-tape -rotate-[7deg]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-2.5 right-8 z-30 w-20 h-6 bg-sage-hearts washi-tape rotate-[7deg]"
                  />
                  <div className="relative lg:rotate-[0.8deg] hover:rotate-0 transition-transform duration-500">
                    <div className="bg-[#F9F2E2] p-4 rounded-[1.75rem] border border-[#231412]/15 shadow-[0_24px_50px_-20px_rgba(74,18,22,0.28)]">
                    <ArtVisual
                      motif={spotlightBrand.hero_art}
                      palette={[spotlightBrand.accent_color, '#EAE4D8', '#141413']}
                      originCity={spotlightBrand.origin_city}
                      imageUrl={spotlightBrand.image_url}
                      className="aspect-[3/4] w-full rounded-[1.25rem]"
                    />
                    <div className="pt-4 pb-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
                          On the bench
                        </span>
                        <div className="flex gap-1.5">
                          {brands.slice(0, 4).map((b, idx) => (
                            <button
                              key={b.id}
                              onClick={() => setSpotlightIndex(idx)}
                              className={`w-5 h-[2px] cursor-pointer transition-colors ${
                                idx === spotlightIndex % Math.max(brands.length, 1)
                                  ? 'bg-[#C84B31]'
                                  : 'bg-[#141413]/20'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <h2 className="font-editorial text-3xl font-semibold leading-none">
                        {spotlightBrand.name}
                      </h2>
                      <p className="text-xs italic text-[#141413]/75 leading-relaxed">
                        “{spotlightBrand.founder_quote}”
                      </p>
                      <div className="pt-2 flex items-center justify-between text-[11px] font-mono-tech uppercase tracking-wider">
                        <button
                          onClick={() => setStoryBrand(spotlightBrand)}
                          className="border-b border-[#141413]/40 hover:text-[#C84B31] cursor-pointer inline-flex items-center gap-1"
                        >
                          <BookOpen className="w-3 h-3" /> Read
                        </button>
                        <Link
                          to={`/brand/${spotlightBrand.slug}`}
                          className="text-[#C84B31] hover:underline inline-flex items-center gap-1"
                        >
                          Visit <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                  </div>
                </motion.div>
              )}
            </div>
          </PhotoTrailZone>
          </div>
        </section>

        {/* INFINITE EDITORIAL CRAFT MARQUEE */}
        <div className="border-y border-[#4A1216]/20 bg-[#F3E8D4]/60 py-3.5 mb-12 overflow-hidden">
          <div className="animate-mere-marquee items-center gap-10 text-[#4A1216]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 pr-10 whitespace-nowrap">
                <span className="font-editorial italic text-xl">Jaipur Wood-Ash Stoneware</span>
                <img src="/mere-logo.png" alt="" className="w-5 h-5 rounded-full object-cover inline-block" />
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em]">Shillong Ahimsa Eri Silk</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#8EA09B] inline-block" />
                <span className="font-editorial italic text-xl">Kochi Cold-Pressed Botanicals</span>
                <img src="/mere-logo.png" alt="" className="w-5 h-5 rounded-full object-cover inline-block" />
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em]">Bengaluru CNC Brass</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#8EA09B] inline-block" />
                <span className="font-editorial italic text-xl">Garhwal Buransh Honey</span>
                <img src="/mere-logo.png" alt="" className="w-5 h-5 rounded-full object-cover inline-block" />
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em]">Bhujodi Rain-Fed Kala Cotton</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#8EA09B] inline-block" />
              </div>
            ))}
          </div>
        </div>

        {/* 2. NEWSPAPER-STYLE RULED DROP STRIP */}
        {campaigns.length > 0 && (
          <div className="border-y border-[#141413]/25 py-3 mb-16 overflow-x-auto no-scrollbar">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center gap-8 whitespace-nowrap">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#C84B31] font-semibold">
                Live Drops
              </span>
              {campaigns.map((c) => (
                <Link
                  key={c.id}
                  to={`/brand/${c.brand_slug}`}
                  className="text-xs hover:text-[#C84B31] transition-colors flex items-center gap-2"
                >
                  <span className="font-editorial italic text-base">{c.brand_name}</span>
                  <span className="font-mono-tech text-[11px] text-[#141413]/65">
                    — {c.promo_code} ({c.discount_percent}% off)
                  </span>
                  <span className="text-[#141413]/25 pl-4">|</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* 3. RAW LEDGER — STARTUPS & THEIR PRODUCTS WITH RICHER OXBLOOD-PLAID & COLOR GLOW */}
        <section className="max-w-[92rem] mx-auto px-3 sm:px-6 mb-28">
          <div className="relative rounded-[2.5rem] overflow-hidden border border-[#4A1216]/25 shadow-xl">
            <div aria-hidden="true" className="h-6 bg-oxblood-plaid border-b border-[#4A1216]/25" />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-oxblood-plaid opacity-[0.34] pointer-events-none"
              style={{ filter: 'saturate(1.1) contrast(1.05)' }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(135deg, rgba(249,242,226,0.82) 0%, rgba(249,242,226,0.68) 60%, rgba(220,228,224,0.65) 100%)',
              }}
            />
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-12 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b-2 border-[#141413]">
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#C84B31] mb-1">
                Directory &amp; Catalogue
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-medium">
                Startups <span className="italic font-normal">&amp;</span> their objects
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {brands.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStoryBrand(brands[Math.floor(Math.random() * brands.length)])}
                  className="inline-flex items-center gap-2 rounded-full bg-[#4A1216] text-[#F9F2E2] px-4 py-2 text-[11px] font-mono-tech uppercase tracking-[0.14em] hover:bg-[#8E1F24] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E8C99B]" />
                  Surprise Me
                </button>
              )}
              <button
                onClick={() => setEntrySelectorOpen(true)}
                className="self-start sm:self-auto text-xs font-mono-tech uppercase tracking-[0.14em] border-b border-[#231412] pb-1 hover:text-[#8E1F24] hover:border-[#8E1F24] cursor-pointer"
              >
                {preferredCategories.length > 0
                  ? `Showing: ${preferredCategories.join(', ')} — Change`
                  : 'Filter by what you want to buy'}
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#141413]/20">
            {startupsWithProducts.map(({ brand, items }, idx) => (
              <div
                key={brand.id}
                onMouseEnter={() => setFollowLabel(`Meet ${brand.name}`)}
                onMouseLeave={() => setFollowLabel(null)}
                className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-1 pt-1">
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-mono-tech text-[11px] font-semibold border border-[#4A1216]/25 text-[#4A1216] ${
                      idx % 3 === 0 ? 'bg-cream-polka -rotate-6' : idx % 3 === 1 ? 'bg-sage-hearts rotate-3' : 'bg-[#F3E8D4] -rotate-2'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                </div>
                <div className="lg:col-span-4 space-y-1.5">
                  <Link to={`/brand/${brand.slug}`} className="group">
                    <h3 className="font-editorial text-3xl sm:text-4xl font-semibold group-hover:text-[#C84B31] transition-colors">
                      {brand.name}
                    </h3>
                  </Link>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#141413]/60">
                    {brand.origin_city}, {brand.origin_state} — {brand.founder_name}
                  </p>
                  <p className="text-xs text-[#141413]/70 max-w-xs pt-1">{brand.tagline}</p>
                </div>
                <div className="lg:col-span-7 space-y-2.5">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-baseline gap-2 sm:gap-3 group min-w-0">
                      <Link
                        to={`/product/${item.id}`}
                        className="text-sm font-medium group-hover:text-[#8E1F24] transition-colors min-w-0 truncate sm:shrink-0 sm:overflow-visible sm:whitespace-normal"
                      >
                        {item.name}
                      </Link>
                      <span className="flex-1 min-w-[16px] border-b border-dotted border-[#231412]/30 translate-y-[-3px]" />
                      <span className="font-mono-tech text-xs font-semibold shrink-0">
                        {formatINR(item.price_inr)}
                      </span>
                      <button
                        onClick={() => addToCart(item)}
                        title="Add to bag"
                        className="text-[#231412]/60 hover:text-[#8E1F24] cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 translate-y-[2px]" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
            </div>
          </div>
        </section>

        {/* 4. FILTER TEXT STRIP (NO PILL CLUTTER) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 mb-10 space-y-4">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar pb-2 border-b border-[#141413]/15">
            {aesthetics.map((a) => (
              <button
                key={a}
                onClick={() => setSelectedAesthetic(a)}
                className={`text-xs font-mono-tech uppercase tracking-[0.14em] shrink-0 pb-1 transition-colors cursor-pointer ${
                  selectedAesthetic === a
                    ? 'text-[#C84B31] border-b-2 border-[#C84B31] font-semibold'
                    : 'text-[#141413]/60 hover:text-[#141413]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`text-xs italic font-editorial text-lg shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === c ? 'text-[#141413] underline decoration-[#C84B31] underline-offset-4' : 'text-[#141413]/50 hover:text-[#141413]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </section>

        {/* 5. HAND-LAID ASYMMETRIC DISCOVERY WALL WITH GINGHAM-STARS BACKDROP WASH */}
        <section className="max-w-[92rem] mx-auto px-2 sm:px-6 mb-24">
          <div className="relative rounded-[2.5rem] overflow-hidden bg-[#F9F2E2]/80 border border-[#4A1216]/10 py-12 sm:py-16">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gingham-stars opacity-[0.14] pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#F9F2E2]/85 via-[#F9F2E2]/55 to-[#F9F2E2]/90 pointer-events-none"
            />
            <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
          {loading ? (
            <div className="py-20 text-center font-mono-tech text-xs text-[#141413]/50">
              Curating studio floor...
            </div>
          ) : activeProducts.length === 0 ? (
            <div className="py-20 border-y border-[#141413]/20 text-center space-y-4">
              <p className="font-editorial text-3xl italic">Nothing on this shelf matches that filter.</p>
              <button
                onClick={() => {
                  setSelectedAesthetic('All');
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="text-xs font-mono-tech uppercase tracking-[0.16em] border-b border-[#141413] pb-1 cursor-pointer"
              >
                Show everything
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-12 items-start">
              {activeProducts.map((product, idx) => {
                const slot = EDITORIAL_SLOTS[idx % EDITORIAL_SLOTS.length];
                return (
                  <motion.article
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
                    onMouseEnter={() => setFollowLabel(`${product.brand_name} • ${product.origin_city}`)}
                    onMouseLeave={() => setFollowLabel(null)}
                    className={`${slot.span} ${slot.offset} ${slot.tilt} hover:rotate-0 transition-transform duration-500 group`}
                  >
                    <Link to={`/product/${product.id}`} className="block relative">
                      {idx === 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-2.5 left-10 z-20 w-24 h-6 bg-sage-hearts washi-tape -rotate-[4deg]"
                        />
                      )}
                      {idx === 2 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-2.5 right-8 z-20 w-16 h-6 bg-cream-polka washi-tape rotate-[6deg]"
                        />
                      )}
                      {idx === 3 && (
                        <img
                          src="/mere-logo.png"
                          alt="MERÉ stamp"
                          className="absolute -bottom-3 -right-3 z-20 w-12 h-12 rounded-full object-cover border-2 border-[#F9F2E2] shadow-md"
                        />
                      )}
                      {idx === 5 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-2.5 left-12 z-20 w-24 h-6 bg-corduroy-gingham washi-tape rotate-[3deg]"
                        />
                      )}
                      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#EAE4D8] shadow-md">
                        <ArtVisual
                          motif={product.art_theme?.motif}
                          palette={product.art_theme?.palette}
                          badge={product.art_theme?.badge}
                          originCity={product.origin_city}
                          imageUrl={product.image_url}
                          className={`${slot.aspect} w-full group-hover:scale-[1.03] transition-transform duration-700`}
                        />
                      </div>
                    </Link>

                    <div className="pt-3.5 flex items-start justify-between gap-4 border-b border-[#141413]/15 pb-3">
                      <div>
                        <Link
                          to={`/brand/${product.brand_slug}`}
                          className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31] hover:underline"
                        >
                          {product.brand_name} / {product.origin_city}
                        </Link>
                        <Link to={`/product/${product.id}`}>
                          <h3 className="font-editorial text-2xl sm:text-3xl font-medium leading-tight mt-0.5 group-hover:italic">
                            {product.name}
                          </h3>
                        </Link>
                        <p className="text-xs text-[#141413]/65 mt-1 max-w-sm">
                          {product.subtitle}
                        </p>
                      </div>

                      <div className="text-right shrink-0 space-y-1.5">
                        <p className="font-mono-tech text-sm font-semibold">{formatINR(product.price_inr)}</p>
                        <button
                          onClick={() => addToCart(product)}
                          className="text-[10px] font-mono-tech uppercase tracking-[0.14em] border-b border-[#141413] hover:text-[#C84B31] hover:border-[#C84B31] cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
            </div>
          </div>
        </section>

        {/* 6. 3D BOOK FLIP MONOGRAPH (CLEAN OXBLOOD + BOOK-CLOTH SPINE ACCENT) */}
        {spotlightBrand && (
          <section
            className="mb-24 max-w-[92rem] mx-auto px-2 sm:px-6"
            onMouseEnter={() => setFollowLabel('Turn the Pages')}
            onMouseLeave={() => setFollowLabel(null)}
          >
            <div className="bg-[#3E1115] rounded-[2.5rem] relative py-14 sm:py-20 overflow-hidden shadow-2xl flex">
              {/* Thin creative book-cloth corduroy spine strip */}
              <div aria-hidden="true" className="hidden md:block w-8 bg-corduroy-gingham opacity-90 shrink-0" />
              <div className="flex-1 max-w-7xl mx-auto px-5 sm:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-3 text-[#F9F2E2]">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#8EA09B]">
                    Reading Room
                  </p>
                  <h2 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.02]">
                    Flip through a studio’s <span className="italic text-[#F3D5B5]">actual story.</span>
                  </h2>
                  <p className="text-xs text-[#F9F2E2]/75 leading-relaxed">
                    Every brand on MERÉ publishes chapters — materials, kiln failures, weavers, and why they built it.
                  </p>
                </div>
                <div className="lg:col-span-8">
                  <BookFlipReader
                    brandName={spotlightBrand.name}
                    originCity={spotlightBrand.origin_city}
                    founderQuote={spotlightBrand.founder_quote}
                    chapters={spotlightBrand.story_chapters}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 7. HIDDEN GEMS (5) & NEW & NOTICED (7) — BOLD POLKA RIBBON + CORNER WATERMARK */}
        <section className="max-w-[92rem] mx-auto px-2 sm:px-6 mb-24">
          <div className="bg-[#F9F2E2] rounded-[2.5rem] relative overflow-hidden border border-[#4A1216]/15 shadow-lg">
            {/* Full-dot visible polka ribbon centered cleanly */}
            <div
              aria-hidden="true"
              className="h-10 sm:h-12 bg-cream-polka border-b border-[#4A1216]/15"
              style={{ backgroundSize: '180px auto', backgroundPosition: 'center center' }}
            />
            {/* Floating circular polka art watermark behind Hidden Gems */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -bottom-16 -right-12 w-72 h-72 rounded-full bg-cream-polka opacity-55 border-4 border-[#F9F2E2] shadow-inner pointer-events-none"
              style={{ backgroundSize: '160px auto' }}
            />
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-14 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5 space-y-4">
            <h3 className="font-editorial text-3xl font-medium border-b border-[#141413] pb-2">
              Hidden Gems
            </h3>
            <div className="divide-y divide-[#141413]/15">
              {hiddenGems.map((b) => (
                <div key={b.id} className="py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <Link to={`/brand/${b.slug}`} className="font-editorial text-2xl hover:text-[#8E1F24]">
                      {b.name}
                    </Link>
                    <p className="font-mono-tech text-[10px] uppercase text-[#231412]/55">
                      {b.origin_city} — {b.craft_tradition}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleFollow(b.id)}
                    className={`text-[11px] font-mono-tech uppercase inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                      followedIds.includes(b.id) ? 'text-[#4E6E58] font-semibold' : 'text-[#231412]/70 hover:text-[#8E1F24]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${followedIds.includes(b.id) ? 'fill-current' : ''}`} />
                    {followedIds.includes(b.id) ? 'Following' : 'Follow'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 lg:mt-10 space-y-4">
            <h3 className="font-editorial text-3xl font-medium border-b border-[#141413] pb-2">
              New &amp; Noticed — <span className="italic font-normal">Meet the Maker</span>
            </h3>
            <div className="divide-y divide-[#141413]/15">
              {newAndNoticed.map((b) => (
                <div key={b.id} className="py-4 flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-2 sm:gap-4">
                  <div className="min-w-0">
                    <Link to={`/brand/${b.slug}`} className="font-editorial text-2xl hover:text-[#8E1F24]">
                      {b.name}
                    </Link>
                    <span className="block sm:inline sm:ml-3 text-xs italic text-[#231412]/65">
                      with {b.founder_name}, {b.origin_city}
                    </span>
                  </div>
                  <button
                    onClick={() => toggleFollow(b.id)}
                    className={`text-[11px] font-mono-tech uppercase cursor-pointer shrink-0 ${
                      followedIds.includes(b.id) ? 'text-[#4E6E58] font-semibold' : 'border-b border-[#141413]/40'
                    }`}
                  >
                    {followedIds.includes(b.id) ? 'Following ✓' : 'Follow Maker'}
                  </button>
                </div>
              ))}
            </div>
          </div>
          </div>
          </div>
        </section>

        {/* 8. WEEKLY DROPS — CALM DUSTY SAGE WITH RED-STRIPE AWNING TRIM */}
        {weeklyDrops.length > 0 && (
          <section className="mb-24 max-w-[92rem] mx-auto px-2 sm:px-6">
            <div className="bg-[#DCE4E0] rounded-[2.5rem] overflow-hidden border border-[#231412]/12 shadow-xl">
              <div aria-hidden="true" className="h-4 bg-red-stripe border-b border-[#231412]/15" />
              <div className="py-12 sm:py-16 max-w-7xl mx-auto px-5 sm:px-8">
                <div className="mb-8">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#8E1F24]">
                    Fresh This Week
                  </p>
                  <h2 className="font-editorial text-4xl font-medium text-[#231412]">Weekly Curated Drops</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 items-start">
                  {weeklyDrops.map((wd, i) => (
                    <Link
                      key={wd.id}
                      to={`/product/${wd.id}`}
                      className={`block bg-[#F9F2E2] p-3.5 rounded-3xl border border-[#231412]/10 shadow-md group ${i % 2 === 1 ? 'lg:mt-10' : ''}`}
                    >
                      <ArtVisual
                        motif={wd.art_theme?.motif}
                        palette={wd.art_theme?.palette}
                        imageUrl={wd.image_url}
                        className={`${i % 2 === 0 ? 'aspect-[4/5]' : 'aspect-square'} w-full mb-3 rounded-2xl`}
                      />
                      <p className="font-mono-tech text-[10px] uppercase text-[#8E1F24]">{wd.brand_name}</p>
                      <p className="font-editorial text-xl group-hover:italic leading-snug text-[#231412]">{wd.name}</p>
                      <p className="font-mono-tech text-xs mt-0.5 text-[#231412]/80">{formatINR(wd.price_inr)}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 9. COMMUNITY COLLECTIONS — CLEAN BUTTERCREAM + WASHI TAPE SCRAPBOOK */}
        <section className="mb-24 max-w-[92rem] mx-auto px-2 sm:px-6">
          <div className="bg-[#F9F2E2] rounded-[2.5rem] py-14 sm:py-16 border border-[#231412]/12 shadow-xl relative overflow-hidden">
            <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-3 bg-sage-hearts border-b border-[#231412]/10" />
            <div className="max-w-7xl mx-auto px-5 sm:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-[#231412]/15">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
                  Scrapbooks
                </p>
                <h2 className="font-editorial text-4xl font-medium">Community Collections</h2>
              </div>
              <button
                onClick={() => (user ? setColOpen(!colOpen) : setAuthModalOpen(true))}
                className="self-start sm:self-auto text-xs font-mono-tech uppercase tracking-[0.14em] border-b border-[#141413] pb-1 hover:text-[#C84B31] cursor-pointer"
              >
                + Curate your own
              </button>
            </div>

          {colOpen && (
            <form onSubmit={handleCreateCollection} className="mb-10 p-6 liquid-glass space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={colTitle}
                  onChange={(e) => setColTitle(e.target.value)}
                  placeholder="Collection Title (e.g. Weekend Chai & Clay)"
                  className="px-3.5 py-2 bg-[#F7F4EE] border-b border-[#141413] text-xs focus:outline-none"
                />
                <select
                  value={colMood}
                  onChange={(e) => setColMood(e.target.value)}
                  className="px-3.5 py-2 bg-[#F7F4EE] border-b border-[#141413] text-xs"
                >
                  {aesthetics.filter((a) => a !== 'All').map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <input
                required
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                placeholder="Short curator note..."
                className="w-full px-3.5 py-2 bg-[#F7F4EE] border-b border-[#141413] text-xs focus:outline-none"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {products.slice(0, 8).map((p) => {
                  const picked = colProductIds.includes(p.id);
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() =>
                        setColProductIds((prev) =>
                          picked ? prev.filter((id) => id !== p.id) : [...prev.slice(0, 5), p.id]
                        )
                      }
                      className={`px-3 py-1 text-[11px] font-mono-tech border cursor-pointer ${
                        picked ? 'bg-[#141413] text-[#F7F4EE] border-[#141413]' : 'bg-[#F7F4EE] border-[#141413]/25'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
              <button type="submit" className="px-5 py-2 bg-[#C84B31] text-[#F7F4EE] text-xs font-mono-tech uppercase cursor-pointer">
                Publish Scrapbook
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {collections.map((col, idx) => (
              <div key={col.id} className={`space-y-4 ${idx % 2 === 1 ? 'md:mt-10' : ''}`}>
                <div className="flex items-center -space-x-4 pt-2">
                  {col.items?.slice(0, 3).map((item: any, k: number) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.id}`}
                      className={`w-28 sm:w-32 rounded-2xl overflow-hidden shadow-lg border-2 border-[#F7F4EE] transition-transform hover:scale-105 hover:z-10 ${
                        k === 0 ? '-rotate-3' : k === 1 ? 'rotate-1 translate-y-2' : 'rotate-3'
                      }`}
                    >
                      <ArtVisual
                        motif={item.art_theme?.motif}
                        palette={item.art_theme?.palette}
                        imageUrl={item.image_url}
                        className="aspect-square"
                      />
                    </Link>
                  ))}
                </div>
                <div className="pt-2 bg-[#F7F4EE]/90 p-5 rounded-3xl border border-[#141413]/12 shadow-sm">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
                    {col.mood_tag} — Curated by {col.curator_name}
                  </span>
                  <h3 className="font-editorial text-3xl font-medium mt-1">{col.title}</h3>
                  <p className="text-xs text-[#141413]/70 mt-1 max-w-md">{col.description}</p>
                </div>
              </div>
            ))}
          </div>
          </div>
          </div>
        </section>

        {/* 10. INTERACTIVE DISCOVERY GRAPH */}
        <DiscoveryGraph nodes={graphNodes} />
      </div>

      {/* INTERACTIVE BRAND STORY MODAL (BOOK FLIP) */}
      <AnimatePresence>
        {storyBrand && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#141413]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setStoryBrand(null)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#F7F4EE] rounded-[2rem] p-6 sm:p-8 max-h-[85vh] overflow-y-auto relative border border-[#141413]/15 shadow-2xl"
            >
              <button
                onClick={() => setStoryBrand(null)}
                className="absolute top-5 right-5 p-2 hover:text-[#C84B31] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <BookFlipReader
                brandName={storyBrand.name}
                originCity={storyBrand.origin_city}
                founderQuote={storyBrand.founder_quote}
                chapters={storyBrand.story_chapters}
              />
              <div className="mt-6 flex justify-end">
                <Link
                  to={`/brand/${storyBrand.slug}`}
                  onClick={() => setStoryBrand(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-mono-tech uppercase"
                >
                  Explore {storyBrand.name} <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
