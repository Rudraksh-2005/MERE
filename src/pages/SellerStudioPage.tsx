import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Sparkles,
  BarChart3,
  Package,
  Flame,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Rocket,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Brand, Campaign, Product } from '../types';

interface StudioData {
  brands: Brand[];
  products: Product[];
  campaigns: Campaign[];
  orders: any[];
  analytics: {
    totalRevenueInr: number;
    totalOrders: number;
    totalViews: number;
    totalFollowers: number;
    weeklyTrend: Array<{ day: string; views: number; revenue: number }>;
  } | null;
}

export const SellerStudioPage: React.FC = () => {
  const { user, setAuthModalOpen, updateSession } = useApp();
  const [studio, setStudio] = useState<StudioData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'overview' | 'inventory' | 'orders' | 'campaigns' | 'ai'>('overview');

  // Onboarding form
  const [obName, setObName] = useState('');
  const [obTagline, setObTagline] = useState('');
  const [obCity, setObCity] = useState('Pune');
  const [obState, setObState] = useState('Maharashtra');
  const [obQuote, setObQuote] = useState('');
  const [obProdName, setObProdName] = useState('');
  const [obProdCat, setObProdCat] = useState('Home & Living');
  const [obProdPrice, setObProdPrice] = useState('1850');
  const [obBusy, setObBusy] = useState(false);

  // Add Product form
  const [newProdOpen, setNewProdOpen] = useState(false);
  const [npName, setNpName] = useState('');
  const [npSub, setNpSub] = useState('');
  const [npCat, setNpCat] = useState('Home & Living');
  const [npPrice, setNpPrice] = useState('1950');
  const [npStock, setNpStock] = useState('25');
  const [npDesc, setNpDesc] = useState('');
  const [npWhy, setNpWhy] = useState('');

  // Campaign form
  const [cmpTitle, setCmpTitle] = useState('');
  const [cmpCode, setCmpCode] = useState('');
  const [cmpPct, setCmpPct] = useState('12');

  // AI Co-Pilot
  const [aiMode, setAiMode] = useState<'description' | 'positioning' | 'launch_strategy' | 'growth_insights'>('description');
  const [aiProductInput, setAiProductInput] = useState('');
  const [aiRawNotes, setAiRawNotes] = useState('');
  const [aiOutput, setAiOutput] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadStudio = () => {
    if (!user) return;
    setLoading(true);
    apiFetch<StudioData>('/api/seller/studio')
      .then((res) => setStudio(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStudio();
  }, [user]);

  const activeBrand = studio?.brands?.[0];

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setObBusy(true);
    try {
      const res = await apiFetch<{ brandId: string; slug: string; token: string; user: any }>('/api/seller/onboard', {
        method: 'POST',
        body: JSON.stringify({
          name: obName,
          tagline: obTagline,
          originCity: obCity,
          originState: obState,
          founderQuote: obQuote || obTagline,
          firstProduct: obProdName
            ? { name: obProdName, category: obProdCat, priceInr: Number(obProdPrice) }
            : undefined,
        }),
      });
      updateSession(res.token, res.user);
      loadStudio();
    } finally {
      setObBusy(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;
    await apiFetch('/api/seller/products', {
      method: 'POST',
      body: JSON.stringify({
        brandId: activeBrand.id,
        name: npName,
        subtitle: npSub,
        category: npCat,
        priceInr: Number(npPrice),
        stock: Number(npStock),
        description: npDesc,
        whyItExists: npWhy,
      }),
    });
    setNewProdOpen(false);
    setNpName('');
    setNpSub('');
    setNpDesc('');
    setNpWhy('');
    loadStudio();
  };

  const adjustStock = async (prod: Product, delta: number) => {
    await apiFetch(`/api/seller/products/${prod.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: Math.max(0, prod.stock + delta) }),
    });
    loadStudio();
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    await apiFetch(`/api/seller/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadStudio();
  };

  const launchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;
    await apiFetch('/api/seller/campaigns', {
      method: 'POST',
      body: JSON.stringify({
        brandId: activeBrand.id,
        title: cmpTitle,
        promoCode: cmpCode,
        discountPercent: Number(cmpPct),
      }),
    });
    setCmpTitle('');
    setCmpCode('');
    loadStudio();
  };

  const runAiCopilot = async (modeOverride?: typeof aiMode) => {
    if (!activeBrand) return;
    const modeToUse = modeOverride || aiMode;
    setAiLoading(true);
    try {
      const res = await apiFetch<any>('/api/ai/seller-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode: modeToUse,
          brandId: activeBrand.id,
          brandName: activeBrand.name,
          originCity: activeBrand.origin_city,
          category: npCat || 'Home & Living',
          productName: aiProductInput || npName || 'Signature Edition',
          rawNotes: aiRawNotes,
          priceInr: Number(npPrice) || 2200,
        }),
      });
      setAiOutput(res);
    } finally {
      setAiLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-6">
        <span className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#C84B31]">
          Meré Seller Ecosystem
        </span>
        <h1 className="font-editorial text-4xl sm:text-6xl font-semibold leading-tight">
          Launch your brand nationwide. Zero code, zero ad-spend barrier.
        </h1>
        <p className="text-sm text-[#141413]/70 max-w-xl mx-auto">
          Create an editorial storefront, manage inventory & orders, launch limited drops, and get AI-powered positioning & growth insights.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#C84B31] text-[#F7F4EE] hover:bg-[#141413] text-sm font-medium transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>Sign In or Register Your Startup</span>
          </button>
        </div>
      </div>
    );
  }

  if (loading && !studio) {
    return <div className="max-w-6xl mx-auto p-10 text-center text-sm">Loading Seller Studio...</div>;
  }

  // ONBOARDING WIZARD IF USER HAS NO BRAND YET
  if (!activeBrand) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 pb-24">
        <div className="bg-[#FAF8F3] rounded-[2rem] border border-[#141413]/12 p-6 sm:p-10 space-y-6">
          <div>
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
              Zero-Code Brand Onboarding
            </span>
            <h1 className="font-editorial text-4xl font-semibold mt-1">Launch Your Studio on Meré</h1>
            <p className="text-xs text-[#141413]/65 mt-1">
              Your editorial storefront goes live immediately in the Discovery Feed.
            </p>
          </div>

          <form onSubmit={handleOnboard} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={obName}
                onChange={(e) => setObName(e.target.value)}
                placeholder="Brand / Studio Name (e.g. Sahyadri Press)"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm sm:col-span-2"
              />
              <input
                required
                value={obTagline}
                onChange={(e) => setObTagline(e.target.value)}
                placeholder="One-line Manifesto / Tagline"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm sm:col-span-2"
              />
              <input
                required
                value={obCity}
                onChange={(e) => setObCity(e.target.value)}
                placeholder="Origin City"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <input
                required
                value={obState}
                onChange={(e) => setObState(e.target.value)}
                placeholder="State"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <textarea
                rows={2}
                value={obQuote}
                onChange={(e) => setObQuote(e.target.value)}
                placeholder="Founder Quote (Why did you start this brand?)"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm sm:col-span-2"
              />
            </div>

            <div className="pt-4 border-t border-[#141413]/10 space-y-3">
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#141413]/60">
                First Hero Product (Optional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={obProdName}
                  onChange={(e) => setObProdName(e.target.value)}
                  placeholder="Product Name"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
                />
                <select
                  value={obProdCat}
                  onChange={(e) => setObProdCat(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
                >
                  <option>Home & Living</option>
                  <option>Apparel & Textile</option>
                  <option>Botanical Skincare</option>
                  <option>Craft Tech</option>
                  <option>Artisanal Pantry</option>
                </select>
                <input
                  type="number"
                  value={obProdPrice}
                  onChange={(e) => setObProdPrice(e.target.value)}
                  placeholder="Price (₹)"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm font-mono-tech"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={obBusy}
              className="w-full py-3.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Rocket className="w-4 h-4" />
              <span>{obBusy ? 'Creating Storefront...' : 'Publish Brand Storefront'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const analytics = studio?.analytics;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141413] text-[#F7F4EE] p-6 sm:p-8 rounded-3xl">
        <div>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E29D3E]">
            Seller Studio • {activeBrand.origin_city}
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">{activeBrand.name}</h1>
          <p className="text-xs text-[#F7F4EE]/70 mt-1">{activeBrand.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to={`/brand/${activeBrand.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7F4EE]/12 hover:bg-[#F7F4EE]/20 text-xs font-medium"
          >
            View Live Storefront <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={() => {
              setTab('ai');
              runAiCopilot('growth_insights');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E29D3E] text-[#141413] text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Growth Brief
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
          { id: 'inventory', label: `Inventory (${studio?.products.length || 0})`, icon: Package },
          { id: 'orders', label: `Orders (${studio?.orders.length || 0})`, icon: CheckCircle2 },
          { id: 'campaigns', label: 'Launch Campaigns', icon: Flame },
          { id: 'ai', label: 'AI Co-Pilot', icon: Sparkles },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium shrink-0 cursor-pointer transition-colors ${
              tab === id ? 'bg-[#141413] text-[#F7F4EE]' : 'bg-[#EAE4D8] text-[#141413]/80 hover:bg-[#E0D7C6]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Studio Revenue', val: formatINR(analytics.totalRevenueInr) },
              { label: 'Total Orders', val: analytics.totalOrders },
              { label: 'Discovery Views', val: analytics.totalViews.toLocaleString('en-IN') },
              { label: 'Brand Followers', val: analytics.totalFollowers.toLocaleString('en-IN') },
            ].map((stat) => (
              <div key={stat.label} className="p-5 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#141413]/55">
                  {stat.label}
                </span>
                <p className="font-mono-tech text-2xl sm:text-3xl font-bold mt-2">{stat.val}</p>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10">
            <h2 className="font-editorial text-2xl font-semibold mb-4">7-Day Discovery Momentum</h2>
            <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
              {analytics.weeklyTrend.map((d) => {
                const maxV = Math.max(...analytics.weeklyTrend.map((x) => x.views), 1);
                const pct = Math.max(12, Math.round((d.views / maxV) * 100));
                return (
                  <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-[42px] rounded-t-xl bg-[#C84B31] transition-all"
                      title={`${d.views} views`}
                    />
                    <span className="font-mono-tech text-[10px] text-[#141413]/65">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY */}
      {tab === 'inventory' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl font-semibold">Studio Inventory</h2>
            <button
              onClick={() => setNewProdOpen(!newProdOpen)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </div>

          {newProdOpen && (
            <form
              onSubmit={handleCreateProduct}
              className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/15 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={npName}
                  onChange={(e) => setNpName(e.target.value)}
                  placeholder="Product Name"
                  className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
                />
                <input
                  value={npSub}
                  onChange={(e) => setNpSub(e.target.value)}
                  placeholder="Short Editorial Subtitle"
                  className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
                />
                <select
                  value={npCat}
                  onChange={(e) => setNpCat(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
                >
                  <option>Home & Living</option>
                  <option>Apparel & Textile</option>
                  <option>Botanical Skincare</option>
                  <option>Craft Tech</option>
                  <option>Artisanal Pantry</option>
                  <option>Objects & Accessories</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    value={npPrice}
                    onChange={(e) => setNpPrice(e.target.value)}
                    placeholder="Price (₹)"
                    className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs font-mono-tech"
                  />
                  <input
                    required
                    type="number"
                    value={npStock}
                    onChange={(e) => setNpStock(e.target.value)}
                    placeholder="Stock"
                    className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs font-mono-tech"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={npDesc}
                onChange={(e) => setNpDesc(e.target.value)}
                placeholder="Product Description"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
              />
              <input
                value={npWhy}
                onChange={(e) => setNpWhy(e.target.value)}
                placeholder="Why It Exists (1-line maker story)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium cursor-pointer"
                >
                  Save & Publish
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {studio?.products.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-sm">{p.name}</p>
                  <p className="text-xs text-[#141413]/60">
                    {p.category} • <span className="font-mono-tech">{formatINR(p.price_inr)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-xs px-3 py-1 rounded-full bg-[#EAE4D8]">
                    Stock: {p.stock}
                  </span>
                  <button
                    onClick={() => adjustStock(p, 5)}
                    className="px-3 py-1 rounded-full border border-[#141413]/20 text-xs hover:bg-[#141413] hover:text-[#F7F4EE] cursor-pointer"
                  >
                    +5
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {studio?.orders.length === 0 ? (
            <p className="text-sm text-[#141413]/60">No orders yet.</p>
          ) : (
            studio?.orders.map((o) => (
              <div
                key={o.id}
                className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono-tech text-xs font-bold text-[#C84B31]">{o.order_number}</p>
                  <p className="text-sm font-semibold">
                    {o.product_name} × {o.quantity}
                  </p>
                  <p className="text-xs text-[#141413]/60">
                    {o.customer_name} • {o.shipping_address?.city}, {o.shipping_address?.pincode}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-sm font-semibold">
                    {formatINR(o.unit_price_inr * o.quantity)}
                  </span>
                  <select
                    value={o.order_status}
                    onChange={(e) => updateOrderStatus(o.order_id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/20 text-xs font-mono-tech"
                  >
                    {['Confirmed', 'Crafted & Packed', 'Shipped', 'Out for Delivery', 'Delivered'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: CAMPAIGNS */}
      {tab === 'campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={launchCampaign}
            className="lg:col-span-5 p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/12 space-y-3 h-fit"
          >
            <h3 className="font-editorial text-2xl font-semibold">Launch New Drop Campaign</h3>
            <input
              required
              value={cmpTitle}
              onChange={(e) => setCmpTitle(e.target.value)}
              placeholder="Campaign Title (e.g. Winter Kiln Edition)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={cmpCode}
                onChange={(e) => setCmpCode(e.target.value.toUpperCase())}
                placeholder="Promo Code (e.g. KILN15)"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs font-mono-tech"
              />
              <input
                required
                type="number"
                value={cmpPct}
                onChange={(e) => setCmpPct(e.target.value)}
                placeholder="Discount %"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs font-mono-tech"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#C84B31] text-[#F7F4EE] text-xs font-semibold cursor-pointer"
            >
              Activate Launch Campaign
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {studio?.campaigns.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10 flex justify-between items-center">
                <div>
                  <h4 className="font-semibold text-sm">{c.title}</h4>
                  <p className="text-xs text-[#141413]/60">{c.subtitle}</p>
                </div>
                <span className="font-mono-tech text-xs px-3 py-1 rounded-full bg-[#141413] text-[#E29D3E]">
                  {c.promo_code} • {c.discount_percent}% OFF
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SELLER AI CO-PILOT */}
      {tab === 'ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/12 space-y-4 h-fit">
            <div className="flex items-center gap-2 text-[#C84B31]">
              <Sparkles className="w-4 h-4" />
              <span className="font-mono-tech text-xs uppercase tracking-wider font-semibold">
                Seller AI Co-Pilot
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'description', label: 'Product Copy' },
                { id: 'positioning', label: 'Brand Positioning' },
                { id: 'launch_strategy', label: '14-Day Launch Plan' },
                { id: 'growth_insights', label: 'Growth & Pricing' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAiMode(m.id as any)}
                  className={`p-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                    aiMode === m.id
                      ? 'bg-[#141413] text-[#F7F4EE] border-[#141413]'
                      : 'bg-[#F7F4EE] border-[#141413]/15'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <input
              value={aiProductInput}
              onChange={(e) => setAiProductInput(e.target.value)}
              placeholder="Product name (optional for positioning/growth)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
            />
            <textarea
              rows={3}
              value={aiRawNotes}
              onChange={(e) => setAiRawNotes(e.target.value)}
              placeholder="Materials, craft technique, or audience notes..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-xs"
            />

            <button
              onClick={() => runAiCopilot()}
              disabled={aiLoading}
              className="w-full py-3 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-semibold cursor-pointer"
            >
              {aiLoading ? 'Generating Strategy...' : 'Generate AI Insights'}
            </button>
          </div>

          <div className="lg:col-span-7 p-6 rounded-3xl bg-[#141413] text-[#F7F4EE] space-y-4">
            {!aiOutput ? (
              <div className="py-16 text-center text-xs text-[#F7F4EE]/55">
                Select a mode and click “Generate AI Insights” to get tailored copy, positioning, or growth recommendations.
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-editorial text-3xl text-[#E29D3E]">{aiOutput.headline}</h3>
                {aiOutput.description && (
                  <div className="space-y-2 text-xs leading-relaxed">
                    <p className="text-[#F7F4EE]/90">{aiOutput.description}</p>
                    <p className="text-[#E29D3E] italic">Why It Exists: {aiOutput.whyItExists}</p>
                    <p className="text-[#F7F4EE]/70">{aiOutput.pricingGuidance}</p>
                  </div>
                )}
                {aiOutput.positioningStatement && (
                  <div className="space-y-3 text-xs">
                    <p className="p-3 rounded-xl bg-[#F7F4EE]/10">{aiOutput.positioningStatement}</p>
                    <p className="text-[#E29D3E]">{aiOutput.antiCommodityAngle}</p>
                  </div>
                )}
                {aiOutput.phases && (
                  <div className="space-y-3">
                    {aiOutput.phases.map((ph: any) => (
                      <div key={ph.phase} className="p-4 rounded-2xl bg-[#F7F4EE]/8 space-y-1 text-xs">
                        <p className="font-mono-tech text-[#E29D3E] font-semibold">{ph.phase}</p>
                        <p>{ph.action}</p>
                        <p className="text-[#4E6E58] font-medium">{ph.kpi}</p>
                      </div>
                    ))}
                  </div>
                )}
                {aiOutput.recommendations && (
                  <div className="space-y-3">
                    {aiOutput.recommendations.map((rec: any) => (
                      <div key={rec.title} className="p-4 rounded-2xl bg-[#F7F4EE]/8 space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="font-semibold">{rec.title}</span>
                          <span className="font-mono-tech text-[#E29D3E]">{rec.impact}</span>
                        </div>
                        <p className="text-[#F7F4EE]/75">{rec.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
