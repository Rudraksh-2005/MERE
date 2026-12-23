import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Users, Eye, Plus, Heart, Flame, ArrowLeft } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Brand, Campaign, Product } from '../types';
import { ArtVisual } from '../components/ArtVisual';
import { useApp } from '../context/AppContext';
import { BookFlipReader } from '../components/EffectsEngine';

export const BrandStorefrontPage: React.FC = () => {
  const { slug } = useParams();
  const { user, setAuthModalOpen, addToCart } = useApp();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ brand: Brand; products: Product[]; campaigns: Campaign[]; isFollowing: boolean }>(`/api/brands/${slug}`)
      .then((res) => {
        setBrand(res.brand);
        setProducts(res.products);
        setCampaigns(res.campaigns);
        setFollowing(res.isFollowing);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleFollow = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!brand) return;
    const res = await apiFetch<{ following: boolean }>(`/api/brands/${brand.id}/follow`, { method: 'POST' });
    setFollowing(res.following);
    setBrand((prev) =>
      prev
        ? { ...prev, followers_count: Math.max(0, prev.followers_count + (res.following ? 1 : -1)) }
        : prev
    );
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto p-10 text-center text-sm">Loading studio storefront...</div>;
  }

  if (!brand) {
    return (
      <div className="max-w-7xl mx-auto p-10 text-center space-y-3">
        <p className="font-editorial text-3xl">Studio not found</p>
        <Link to="/" className="text-xs text-[#C84B31] underline">
          Return to Discovery Feed
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-[#141413]/65 hover:text-[#141413]">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Discovery Feed
        </Link>
      </div>

      {/* BRAND HERO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-10">
        <div className="bg-[#141413] text-[#F7F4EE] rounded-[2rem] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4">
            <ArtVisual
              motif={brand.hero_art}
              palette={[brand.accent_color, '#EAE4D8', '#141413']}
              originCity={brand.origin_city}
              className="aspect-square rounded-2xl"
            />
          </div>
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider px-3 py-1 rounded-full bg-[#F7F4EE]/10 text-[#E29D3E]">
                <MapPin className="w-3.5 h-3.5" />
                {brand.origin_city}, {brand.origin_state} • Est. {brand.founded_year}
              </span>
              {brand.values_badges.map((v) => (
                <span
                  key={v}
                  className="font-mono-tech text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border border-[#F7F4EE]/20 text-[#F7F4EE]/80"
                >
                  {v}
                </span>
              ))}
            </div>

            <h1 className="font-editorial text-4xl sm:text-6xl font-semibold">{brand.name}</h1>
            <p className="text-base sm:text-lg text-[#F7F4EE]/80 max-w-2xl">{brand.tagline}</p>

            <blockquote className="p-4 rounded-2xl bg-[#F7F4EE]/6 border-l-2 border-[#E29D3E] text-sm italic text-[#F7F4EE]/85">
              “{brand.founder_quote}”
              <span className="block not-italic font-mono-tech text-[11px] text-[#F7F4EE]/55 mt-1.5">
                — {brand.founder_name}, Founder
              </span>
            </blockquote>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handleFollow}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  following
                    ? 'bg-[#4E6E58] text-[#F7F4EE]'
                    : 'bg-[#F7F4EE] text-[#141413] hover:bg-[#E29D3E]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${following ? 'fill-current' : ''}`} />
                <span>{following ? 'Following Studio' : 'Follow Studio'}</span>
              </button>

              <div className="flex items-center gap-4 font-mono-tech text-xs text-[#F7F4EE]/65">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> {brand.followers_count.toLocaleString('en-IN')} followers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" /> {brand.discovery_views.toLocaleString('en-IN')} views
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LAUNCH CAMPAIGNS */}
      {campaigns.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#C84B31]/30 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#C84B31]">
                    <Flame className="w-3.5 h-3.5" /> Active Launch Drop
                  </span>
                  <h3 className="font-editorial text-2xl font-semibold mt-0.5">{c.title}</h3>
                  <p className="text-xs text-[#141413]/70">{c.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block font-mono-tech text-sm font-bold px-3 py-1.5 rounded-xl bg-[#141413] text-[#E29D3E]">
                    {c.promo_code}
                  </span>
                  <span className="block font-mono-tech text-[10px] text-[#141413]/60 mt-1">
                    {c.discount_percent}% OFF
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* STORY CHAPTERS — 3D BOOK FLIP */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 mb-14">
        <h2 className="font-editorial text-3xl font-semibold mb-5">Studio Monograph & Craft</h2>
        <BookFlipReader
          brandName={brand.name}
          originCity={brand.origin_city}
          founderQuote={brand.founder_quote}
          chapters={brand.story_chapters}
        />
      </section>

      {/* COLLECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-editorial text-3xl font-semibold mb-6">
          Studio Collection ({products.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-[#FAF8F3] rounded-3xl border border-[#141413]/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <Link to={`/product/${product.id}`}>
                  <ArtVisual
                    motif={product.art_theme?.motif}
                    palette={product.art_theme?.palette}
                    badge={product.art_theme?.badge}
                    className="aspect-[4/3] w-full"
                  />
                </Link>
                <div className="p-5">
                  <Link to={`/product/${product.id}`}>
                    <h3 className="font-editorial text-2xl font-semibold hover:text-[#C84B31]">
                      {product.name}
                    </h3>
                  </Link>
                  <p className="text-xs text-[#141413]/65 mt-1">{product.subtitle}</p>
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
      </section>
    </div>
  );
};
