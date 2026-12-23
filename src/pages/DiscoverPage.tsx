import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  Sparkles,
  ArrowUpRight,
  Search,
  MapPin,
  Plus,
  Star,
  Flame,
  BookOpen,
  X,
  ChevronRight,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Brand, Campaign, Product } from '../types';
import { ArtVisual } from '../components/ArtVisual';
import { useApp } from '../context/AppContext';
import { BookFlipReader, PhotoTrailZone, useFollowText } from '../components/EffectsEngine';

export const DiscoverPage: React.FC = () => {
  const { addToCart, preferredCategories, setEntrySelectorOpen } = useApp();
  const { setFollowLabel } = useFollowText();
  const { scrollYProgress } = useScroll();
  const sunsetBg = useTransform(
    scrollYProgress,
    [0, 0.3, 0.65, 1],
    ['#F7F4EE', '#FCE3BE', '#ECA683', '#2A1D29']
  );
  const sunY = useTransform(scrollYProgress, [0, 1], ['8%', '78%']);
  const sunColor = useTransform(scrollYProgress, [0, 0.5, 1], ['#F5C16C', '#E86A3B', '#7A203A']);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [aesthetics, setAesthetics] = useState<string[]>(['All']);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedAesthetic, setSelectedAesthetic] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [storyBrand, setStoryBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedAesthetic !== 'All') params.set('aesthetic', selectedAesthetic);
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    apiFetch<{
      brands: Brand[];
      products: Product[];
      campaigns: Campaign[];
      aesthetics: string[];
      categories: string[];
    }>(`/api/discover?${params.toString()}`)
      .then((res) => {
        setBrands(res.brands);
        setProducts(res.products);
        setCampaigns(res.campaigns);
        setAesthetics(res.aesthetics);
        setCategories(res.categories);
      })
      .finally(() => setLoading(false));
  }, [selectedAesthetic, selectedCategory, searchQuery]);

  const spotlightBrand = brands[spotlightIndex % Math.max(brands.length, 1)];

  // Filter products & startups by entry-selected product categories (unless 'All' or empty)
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
    <motion.div style={{ backgroundColor: sunsetBg }} className="pb-24 relative overflow-hidden">
      {/* SUNSET SCROLL — Setting Sun Orb */}
      <motion.div
        aria-hidden="true"
        style={{ top: sunY, backgroundColor: sunColor }}
        className="fixed left-1/2 -translate-x-1/2 w-[36rem] h-[36rem] rounded-full blur-3xl opacity-45 pointer-events-none z-0"
      />
      <div className="relative z-10">
      {/* HERO EDITORIAL SPREAD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-12">
        <PhotoTrailZone>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              onMouseEnter={() => setFollowLabel('Sweep for Studio Trail')}
              onMouseLeave={() => setFollowLabel(null)}
              className="lg:col-span-7 h-full flex flex-col justify-between liquid-glass rounded-[2rem] p-7 sm:p-10 relative overflow-hidden"
            >
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#E29D3E]/12 blur-2xl pointer-events-none" />
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE4D8] text-[#141413] text-[11px] font-mono-tech uppercase tracking-[0.16em] mb-6">
                <span className="w-2 h-2 rounded-full bg-[#C84B31] animate-pulse" />
                Curated Indie Discovery • Issue 014
              </div>

              <h1 className="font-editorial text-4xl sm:text-6xl font-semibold leading-[1.02] tracking-tight text-[#141413]">
                Discover India’s{' '}
                <span className="italic text-[#C84B31] font-normal">next iconic</span>{' '}
                brands today.
              </h1>

              <p className="mt-5 text-sm sm:text-base text-[#141413]/70 max-w-xl leading-relaxed">
                A discovery-first marketplace built for emerging Indian creators, regional studios, and bootstrapped makers—zero ad-spend gatekeeping, pure craft & story.
              </p>
            </div>

            <div className="mt-8 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#141413]/45" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search craft, city (Jaipur, Shillong, Kochi), or maker..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[#F7F4EE] border border-[#141413]/15 text-sm focus:outline-none focus:border-[#141413] transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/ai-muse"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-xs sm:text-sm font-medium"
                >
                  <Sparkles className="w-4 h-4 text-[#E29D3E]" />
                  <span>Ask Meré Muse AI</span>
                </Link>
                <Link
                  to="/seller"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#141413]/20 hover:border-[#141413] text-xs sm:text-sm font-medium transition-colors"
                >
                  <span>Launch Your Brand</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            </motion.div>

          {/* RIGHT: INTERACTIVE SPOTLIGHT BRAND CARD */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-5 bg-[#141413] text-[#F7F4EE] rounded-[2rem] p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden"
          >
            {spotlightBrand ? (
              <>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E29D3E]">
                    Studio Spotlight
                  </span>
                  <div className="flex items-center gap-1.5">
                    {brands.slice(0, 4).map((b, idx) => (
                      <button
                        key={b.id}
                        onClick={() => setSpotlightIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === spotlightIndex % Math.max(brands.length, 1)
                            ? 'w-6 bg-[#E29D3E]'
                            : 'w-2 bg-[#F7F4EE]/25 hover:bg-[#F7F4EE]/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center my-auto">
                  <ArtVisual
                    motif={spotlightBrand.hero_art}
                    palette={[spotlightBrand.accent_color, '#EAE4D8', '#141413']}
                    originCity={spotlightBrand.origin_city}
                    className="aspect-square rounded-2xl"
                  />
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#F7F4EE]/65">
                      <MapPin className="w-3.5 h-3.5 text-[#E29D3E]" />
                      <span>
                        {spotlightBrand.origin_city}, {spotlightBrand.origin_state}
                      </span>
                    </div>
                    <h2 className="font-editorial text-3xl font-semibold leading-tight">
                      {spotlightBrand.name}
                    </h2>
                    <p className="text-xs text-[#F7F4EE]/75 leading-relaxed italic">
                      “{spotlightBrand.founder_quote}”
                    </p>
                    <p className="font-mono-tech text-[10px] text-[#F7F4EE]/50">
                      — {spotlightBrand.founder_name}, Founder
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#F7F4EE]/12 flex items-center justify-between gap-3">
                  <button
                    onClick={() => setStoryBrand(spotlightBrand)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#F7F4EE]/80 hover:text-[#E29D3E] transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Read Story</span>
                  </button>
                  <Link
                    to={`/brand/${spotlightBrand.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7F4EE] text-[#141413] hover:bg-[#E29D3E] text-xs font-semibold transition-colors"
                  >
                    <span>Visit Storefront</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-[#F7F4EE]/50">
                Loading spotlight...
              </div>
            )}
          </motion.div>
        </div>
        </PhotoTrailZone>
      </section>

      {/* ACTIVE LAUNCH CAMPAIGNS TICKER */}
      {campaigns.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-10">
          <div className="bg-[#141413] text-[#F7F4EE] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 shrink-0">
              <Flame className="w-4 h-4 text-[#E29D3E]" />
              <span className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#E29D3E]">
                Live Indie Drops
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {campaigns.map((c) => (
                <Link
                  key={c.id}
                  to={`/brand/${c.brand_slug}`}
                  className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#F7F4EE]/10 hover:bg-[#F7F4EE]/20 border border-[#F7F4EE]/10 text-xs transition-colors"
                >
                  <span className="font-medium">{c.brand_name}</span>
                  <span className="text-[#F7F4EE]/60">•</span>
                  <span className="text-[#E29D3E] font-mono-tech font-semibold">
                    {c.promo_code} ({c.discount_percent}% OFF)
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MEET THE STARTUPS & THEIR PRODUCTS INTRODUCTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
              Startup Introductions
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">
              Meet the Startups & Their Products
            </h2>
            {preferredCategories.length > 0 && (
              <p className="text-xs text-[#141413]/70 mt-1">
                Tailored to your selection: <strong>{preferredCategories.join(', ')}</strong>
              </p>
            )}
          </div>
          <button
            onClick={() => setEntrySelectorOpen(true)}
            className="self-start sm:self-auto px-4 py-2 rounded-full liquid-glass text-xs font-medium hover:border-[#141413] cursor-pointer"
          >
            Change Product Types
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {startupsWithProducts.map(({ brand, items }) => (
            <div
              key={brand.id}
              onMouseEnter={() => setFollowLabel(`Meet ${brand.name}`)}
              onMouseLeave={() => setFollowLabel(null)}
              className="p-6 rounded-3xl liquid-glass flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C84B31]">
                    {brand.origin_city}, {brand.origin_state} • Founded by {brand.founder_name}
                  </span>
                  <Link to={`/brand/${brand.slug}`}>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-semibold hover:text-[#C84B31] transition-colors">
                      {brand.name}
                    </h3>
                  </Link>
                  <p className="text-xs text-[#141413]/70 mt-1">{brand.tagline}</p>
                </div>
                <Link
                  to={`/brand/${brand.slug}`}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-[11px] font-medium transition-colors"
                >
                  Storefront <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#141413]/10">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#141413]/55">
                  Products by {brand.name}:
                </span>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F7F4EE]/80 border border-[#141413]/8"
                  >
                    <Link to={`/product/${item.id}`} className="min-w-0 flex-1 group">
                      <p className="text-xs font-semibold truncate group-hover:text-[#C84B31]">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#141413]/55 truncate">{item.category}</p>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tech text-xs font-semibold">
                        {formatINR(item.price_inr)}
                      </span>
                      <button
                        onClick={() => addToCart(item)}
                        className="p-1.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] cursor-pointer"
                        title="Add to Bag"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED 3D BOOK FLIP MONOGRAPH */}
      {spotlightBrand && (
        <section
          className="max-w-5xl mx-auto px-4 sm:px-6 mb-12"
          onMouseEnter={() => setFollowLabel('Flip 3D Monograph')}
          onMouseLeave={() => setFollowLabel(null)}
        >
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
                Interactive 3D Book Flip
              </span>
              <h2 className="font-editorial text-3xl font-semibold">Featured Studio Monograph</h2>
            </div>
          </div>
          <BookFlipReader
            brandName={spotlightBrand.name}
            originCity={spotlightBrand.origin_city}
            founderQuote={spotlightBrand.founder_quote}
            chapters={spotlightBrand.story_chapters}
          />
        </section>
      )}

      {/* AESTHETIC MOOD & CATEGORY FILTERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-8 space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#141413]/50 shrink-0 mr-1">
            Aesthetic:
          </span>
          {aesthetics.map((a) => (
            <button
              key={a}
              onClick={() => setSelectedAesthetic(a)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer ${
                selectedAesthetic === a
                  ? 'bg-[#141413] text-[#F7F4EE]'
                  : 'bg-[#EAE4D8]/80 text-[#141413]/80 hover:bg-[#EAE4D8]'
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#141413]/50 shrink-0 mr-1">
            Category:
          </span>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-3.5 py-1 rounded-full text-xs shrink-0 border transition-all cursor-pointer ${
                selectedCategory === c
                  ? 'border-[#C84B31] bg-[#C84B31]/10 text-[#C84B31] font-semibold'
                  : 'border-[#141413]/12 text-[#141413]/70 hover:border-[#141413]/35'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* EDITORIAL BENTO DISCOVERY FEED */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">
            The Discovery Feed
          </h2>
          <span className="font-mono-tech text-xs text-[#141413]/55">
            {activeProducts.length} small-batch objects • {startupsWithProducts.length} studios
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 rounded-3xl bg-[#EAE4D8]/60 animate-pulse" />
            ))}
          </div>
        ) : activeProducts.length === 0 ? (
          <div className="text-center py-16 bg-[#FAF8F3] rounded-3xl border border-[#141413]/10">
            <p className="font-editorial text-2xl">No studios match that exact filter yet.</p>
            <button
              onClick={() => {
                setSelectedAesthetic('All');
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2 rounded-full bg-[#141413] text-[#F7F4EE] text-xs cursor-pointer"
            >
              Reset Discovery Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeProducts.map((product, index) => (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
                onMouseEnter={() => setFollowLabel(`Inspect • ${product.origin_city}`)}
                onMouseLeave={() => setFollowLabel(null)}
                className="group liquid-glass rounded-3xl overflow-hidden flex flex-col hover:border-[#141413]/30 hover:shadow-xl transition-all"
              >
                <Link to={`/product/${product.id}`} className="block relative">
                  <ArtVisual
                    motif={product.art_theme?.motif}
                    palette={product.art_theme?.palette}
                    badge={product.art_theme?.badge}
                    originCity={product.origin_city}
                    className="aspect-[4/3] w-full group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </Link>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Link
                        to={`/brand/${product.brand_slug}`}
                        className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#C84B31] hover:underline"
                      >
                        {product.brand_name}
                      </Link>
                      <span className="inline-flex items-center gap-1 text-xs font-mono-tech text-[#141413]/70">
                        <Star className="w-3 h-3 fill-[#E29D3E] text-[#E29D3E]" />
                        {product.rating}
                      </span>
                    </div>

                    <Link to={`/product/${product.id}`}>
                      <h3 className="font-editorial text-2xl font-semibold leading-snug group-hover:text-[#C84B31] transition-colors">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#141413]/65 mt-1 line-clamp-2">{product.subtitle}</p>

                    <div className="mt-3 p-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/8 text-[11px] text-[#141413]/75 italic line-clamp-2">
                      “{product.why_it_exists}”
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#141413]/8">
                    <div>
                      <span className="font-mono-tech text-base font-semibold">
                        {formatINR(product.price_inr)}
                      </span>
                      {product.compare_at_inr && (
                        <span className="ml-2 font-mono-tech text-xs text-[#141413]/40 line-through">
                          {formatINR(product.compare_at_inr)}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => addToCart(product)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* EMERGING BRANDS DIRECTORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
              Origin Stories
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">
              Independent Studios Across India
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {brands.map((brand) => (
            <div
              key={brand.id}
              onMouseEnter={() => setFollowLabel(`Enter ${brand.name}`)}
              onMouseLeave={() => setFollowLabel(null)}
              className="p-6 rounded-3xl liquid-glass flex flex-col justify-between gap-4 hover:border-[#141413]/30 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#EAE4D8]">
                    <MapPin className="w-3 h-3 text-[#C84B31]" />
                    {brand.origin_city}, {brand.origin_state}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#141413]/55">
                    Est. {brand.founded_year}
                  </span>
                </div>
                <h3 className="font-editorial text-2xl font-semibold">{brand.name}</h3>
                <p className="text-xs text-[#141413]/70 mt-1">{brand.tagline}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {brand.values_badges.map((v) => (
                    <span
                      key={v}
                      className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full border border-[#141413]/15 text-[#141413]/75"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#141413]/10">
                <button
                  onClick={() => setStoryBrand(brand)}
                  className="text-xs font-medium text-[#141413]/75 hover:text-[#C84B31] inline-flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read Chapters
                </button>
                <Link
                  to={`/brand/${brand.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] hover:text-[#C84B31]"
                >
                  Enter Storefront <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE BRAND STORY MODAL */}
      <AnimatePresence>
        {storyBrand && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#141413]/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setStoryBrand(null)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#F7F4EE] rounded-3xl border border-[#141413]/15 p-6 sm:p-8 max-h-[85vh] overflow-y-auto relative"
            >
              <button
                onClick={() => setStoryBrand(null)}
                className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#141413]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
                Brand Origin Story • {storyBrand.origin_city}
              </span>
              <h2 className="font-editorial text-4xl font-semibold mt-1">{storyBrand.name}</h2>
              <p className="text-sm italic text-[#141413]/75 mt-2">“{storyBrand.founder_quote}”</p>

              <div className="mt-5">
                <BookFlipReader
                  brandName={storyBrand.name}
                  originCity={storyBrand.origin_city}
                  founderQuote={storyBrand.founder_quote}
                  chapters={storyBrand.story_chapters}
                />
              </div>

              <div className="mt-6 flex justify-end">
                <Link
                  to={`/brand/${storyBrand.slug}`}
                  onClick={() => setStoryBrand(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-medium"
                >
                  <span>Explore {storyBrand.name} Collection</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </motion.div>
  );
};
