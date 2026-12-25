import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, ShieldCheck, Truck, Plus, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Product, Review } from '../types';
import { ArtVisual } from '../components/ArtVisual';
import { useApp } from '../context/AppContext';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const { addToCart, user } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [pincode, setPincode] = useState('400050');
  const [deliveryEstimate, setDeliveryEstimate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [revCity, setRevCity] = useState('Bengaluru');
  const [revSubmitted, setRevSubmitted] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);

  const loadProduct = () => {
    setLoading(true);
    apiFetch<{ product: Product; reviews: Review[] }>(`/api/products/${id}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews);
        const firstOpt = res.product.variants?.[0]?.options?.[0] || 'Standard';
        setSelectedVariant(firstOpt);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  const checkPincode = async () => {
    if (!/^\d{6}$/.test(pincode.trim())) {
      setDeliveryEstimate('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    try {
      const info = await apiFetch<{ courierName: string; estimatedDays: string; rateInr: number }>(
        `/api/shipping/serviceability?pincode=${pincode.trim()}`
      );
      setDeliveryEstimate(
        `Serviceable via ${info.courierName} • Estimated arrival in ${info.estimatedDays} days to ${pincode} (₹${info.rateInr} or FREE over ₹1,999).`
      );
    } catch (e: any) {
      setDeliveryEstimate(e.message || 'Could not verify PIN code.');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevError(null);
    try {
      await apiFetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          authorCity: revCity,
          rating: revRating,
          title: revTitle,
          body: revBody,
        }),
      });
      setRevTitle('');
      setRevBody('');
      setRevSubmitted(true);
      loadProduct();
    } catch (err: any) {
      setRevError(err.message || 'Sign in as a verified buyer to submit a review.');
    }
  };

  if (loading) return <div className="max-w-7xl mx-auto p-10 text-center text-sm">Loading object...</div>;
  if (!product) return <div className="max-w-7xl mx-auto p-10 text-center">Object not found.</div>;

  return (
    <div className="pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-[#141413]/65 hover:text-[#141413] mb-6">
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Discovery
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* LEFT: VISUAL */}
        <div className="lg:col-span-6 space-y-4">
          <ArtVisual
            motif={product.art_theme?.motif}
            palette={product.art_theme?.palette}
            badge={product.art_theme?.badge}
            originCity={product.origin_city}
            imageUrl={product.image_url}
            className="aspect-square rounded-[2rem] border border-[#141413]/12"
          />
          <div className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 space-y-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C84B31]">
              Why It Exists
            </span>
            <p className="text-sm italic text-[#141413]/85 leading-relaxed">“{product.why_it_exists}”</p>
          </div>
        </div>

        {/* RIGHT: DETAILS & COMMERCE */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <Link
              to={`/brand/${product.brand_slug}`}
              className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#C84B31] hover:underline"
            >
              {product.brand_name} • {product.craft_origin}
            </Link>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold mt-1">{product.name}</h1>
            <p className="text-sm text-[#141413]/70 mt-2">{product.subtitle}</p>

            <div className="flex items-center gap-4 mt-4">
              <span className="font-mono-tech text-2xl font-bold">{formatINR(product.price_inr)}</span>
              {product.compare_at_inr && (
                <span className="font-mono-tech text-sm text-[#141413]/40 line-through">
                  {formatINR(product.compare_at_inr)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-mono-tech px-2.5 py-1 rounded-full bg-[#EAE4D8]">
                <Star className="w-3.5 h-3.5 fill-[#E29D3E] text-[#E29D3E]" />
                {product.rating} ({product.reviews_count})
              </span>
            </div>
          </div>

          <p className="text-sm text-[#141413]/80 leading-relaxed">{product.description}</p>

          <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 text-xs space-y-1">
            <span className="font-mono-tech uppercase text-[10px] text-[#141413]/55">Materials & Provenance</span>
            <p className="font-medium text-[#141413]">{product.materials}</p>
          </div>

          {/* VARIANTS */}
          {product.variants?.map((v) => (
            <div key={v.name} className="space-y-2">
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#141413]/65">
                {v.name}
              </label>
              <div className="flex flex-wrap gap-2">
                {v.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setSelectedVariant(opt)}
                    className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      selectedVariant === opt
                        ? 'bg-[#141413] text-[#F7F4EE] border-[#141413]'
                        : 'bg-[#FAF8F3] border-[#141413]/15 hover:border-[#141413]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <button
            onClick={() => addToCart(product, selectedVariant)}
            className="w-full py-4 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add to Discovery Bag — {formatINR(product.price_inr)}</span>
          </button>

          {/* PIN CODE SHIPPING CHECK */}
          <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Truck className="w-4 h-4 text-[#4E6E58]" />
              <span>Check Pan-India Studio Dispatch</span>
            </div>
            <div className="flex gap-2">
              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength={6}
                placeholder="Enter 6-digit PIN"
                className="flex-1 px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs font-mono-tech"
              />
              <button
                onClick={checkPincode}
                className="px-4 py-2 rounded-xl bg-[#EAE4D8] hover:bg-[#141413] hover:text-[#F7F4EE] text-xs font-medium transition-colors cursor-pointer"
              >
                Check
              </button>
            </div>
            {deliveryEstimate && <p className="text-xs text-[#4E6E58]">{deliveryEstimate}</p>}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#141413]/65">
            <ShieldCheck className="w-4 h-4 text-[#4E6E58]" />
            <span>Meré Buyer Protection • 7-day easy studio returns • Direct maker payout</span>
          </div>
        </div>
      </div>

      {/* REVIEWS */}
      <section className="mt-16 pt-10 border-t border-[#141413]/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-3xl font-semibold">
            Verified Discoverer Notes ({reviews.length})
          </h2>
          {reviews.map((r) => (
            <div key={r.id} className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-[#E29D3E]">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span className="font-mono-tech text-[10px] text-[#4E6E58] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              </div>
              <h3 className="font-semibold text-sm">{r.title}</h3>
              <p className="text-xs text-[#141413]/75 leading-relaxed">{r.body}</p>
              <p className="font-mono-tech text-[10px] text-[#141413]/50">
                {r.author_name} • {r.author_city}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={submitReview}
          className="lg:col-span-5 p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/12 space-y-3 h-fit"
        >
          <h3 className="font-editorial text-2xl font-semibold">Leave a Verified Review</h3>
          {!user && (
            <p className="text-xs text-[#C84B31]">Sign in required — only verified buyers can publish reviews.</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              value={revCity}
              onChange={(e) => setRevCity(e.target.value)}
              placeholder="City"
              className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <input
            required
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Headline"
            className="w-full px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
          />
          <textarea
            required
            rows={3}
            value={revBody}
            onChange={(e) => setRevBody(e.target.value)}
            placeholder="Share how this object feels in daily use..."
            className="w-full px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-medium cursor-pointer"
          >
            Publish Review
          </button>
          {revError && <p className="text-xs text-[#C84B31]">{revError}</p>}
          {revSubmitted && <p className="text-xs text-[#4E6E58]">Thank you! Your verified review is live.</p>}
        </form>
      </section>
    </div>
  );
};
