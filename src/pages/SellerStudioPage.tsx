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
import { apiFetch, formatINR, getToken } from '../lib/api';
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
  const { user, login, register, updateSession } = useApp();
  const [studio, setStudio] = useState<StudioData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'overview' | 'inventory' | 'orders' | 'campaigns' | 'ai'>('overview');

  // Dedicated Startup Sign-In / Register state
  const [sAuthMode, setSAuthMode] = useState<'register' | 'login'>('register');
  const [sName, setSName] = useState('');
  const [sCity, setSCity] = useState('Bengaluru');
  const [sEmail, setSEmail] = useState('');
  const [sPassword, setSPassword] = useState('');
  const [sAuthError, setSAuthError] = useState<string | null>(null);
  const [sAuthBusy, setSAuthBusy] = useState(false);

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
  const [obError, setObError] = useState<string | null>(null);

  // Add Product form
  const [newProdOpen, setNewProdOpen] = useState(false);
  const [npName, setNpName] = useState('');
  const [npSub, setNpSub] = useState('');
  const [npCat, setNpCat] = useState('Home & Living');
  const [npPrice, setNpPrice] = useState('1950');
  const [npStock, setNpStock] = useState('25');
  const [npDesc, setNpDesc] = useState('');
  const [npWhy, setNpWhy] = useState('');
  const [npImageUrl, setNpImageUrl] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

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
    setObError(null);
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
    } catch (err: any) {
      setObError(err.message || 'Could not publish brand storefront. Please try again.');
    } finally {
      setObBusy(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const data = await res.json();
      if (data.imageUrl) setNpImageUrl(data.imageUrl);
    } finally {
      setUploadingImg(false);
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
        imageUrl: npImageUrl,
      }),
    });
    setNewProdOpen(false);
    setNpName('');
    setNpSub('');
    setNpDesc('');
    setNpWhy('');
    setNpImageUrl(null);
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

  const handleStartupAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSAuthError(null);
    setSAuthBusy(true);
    try {
      if (sAuthMode === 'login') {
        await login(sEmail, sPassword);
      } else {
        await register({ name: sName, email: sEmail, password: sPassword, role: 'seller', city: sCity });
      }
    } catch (err: any) {
      setSAuthError(err.message || 'Could not authenticate startup account');
    } finally {
      setSAuthBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="relative min-h-[84vh] overflow-hidden flex items-center justify-center py-14 px-4 sm:px-6">
        {/* Layered Oxblood Wavy Stripes + warm buttercream radial reading glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-oxblood-waves opacity-[0.32] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 78% 72% at 50% 48%, rgba(249,242,226,0.72) 0%, rgba(249,242,226,0.34) 58%, rgba(54,16,20,0.18) 100%)',
          }}
        />
        {/* Decorative floating corner sage-hearts swatch */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute -top-10 -left-10 w-64 h-64 rounded-[3rem] bg-sage-hearts opacity-50 rotate-[12deg] border border-[#231412]/15 shadow-xl pointer-events-none"
        />
        {/* Decorative bottom-right gingham-stars swatch */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute -bottom-12 -right-8 w-64 h-64 rounded-[3rem] bg-gingham-stars opacity-45 -rotate-[10deg] border border-[#4A1216]/25 shadow-xl pointer-events-none"
        />

        <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          {/* Left Founder Manifesto Card */}
          <div className="lg:col-span-6 space-y-6 bg-[#F9F2E2]/94 backdrop-blur-sm p-8 sm:p-9 rounded-[2rem] border border-[#4A1216]/18 shadow-2xl relative">
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -top-3 left-10 w-20 h-5 bg-red-stripe washi-tape -rotate-[5deg]"
            />
            <div className="flex items-center gap-3">
              <img
                src="/mere-logo.png"
                alt="MERÉ"
                className="w-10 h-10 rounded-full object-cover border border-[#4A1216]/20 shadow-sm shrink-0"
              />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#8E1F24]">
                MERÉ Startup Studio
              </span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.02] text-[#231412]">
              Bring your craft to <span className="italic text-[#8E1F24]">curious eyes.</span>
            </h1>

            <div className="divide-y divide-[#4A1216]/15 text-xs text-[#231412]/80">
              <p className="py-2.5 flex items-baseline gap-3">
                <span className="font-mono-tech text-[10px] text-[#8E1F24]">01</span>
                <span>Zero-code editorial brand storefront &amp; story monograph.</span>
              </p>
              <p className="py-2.5 flex items-baseline gap-3">
                <span className="font-mono-tech text-[10px] text-[#8E1F24]">02</span>
                <span>Real product photo uploads, stock validation &amp; order tracking.</span>
              </p>
              <p className="py-2.5 flex items-baseline gap-3">
                <span className="font-mono-tech text-[10px] text-[#8E1F24]">03</span>
                <span>AI Seller Co-Pilot for copy, positioning &amp; 14-day launches.</span>
              </p>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center -space-x-2.5">
                <span aria-hidden="true" className="w-9 h-10 rounded-lg bg-oxblood-plaid border-2 border-[#F9F2E2] shadow-sm -rotate-6" />
                <span aria-hidden="true" className="w-9 h-10 rounded-lg bg-sage-hearts border-2 border-[#F9F2E2] shadow-sm rotate-3" />
                <span aria-hidden="true" className="w-9 h-10 rounded-lg bg-red-stripe border-2 border-[#F9F2E2] shadow-sm rotate-12" />
              </div>
              <span className="font-editorial italic text-sm text-[#231412]/70">
                Built for small studios across India &amp; beyond
              </span>
            </div>
          </div>

          {/* Right Pinned Auth Card with Offset Backing */}
          <div className="lg:col-span-6 relative">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -bottom-3 -right-3 top-4 left-4 rounded-[2rem] bg-oxblood-polka opacity-85 border border-[#4A1216]/30 -rotate-[2deg] shadow-xl"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -top-3 right-10 z-20 w-18 h-5 bg-sage-hearts washi-tape rotate-[5deg]"
            />
            <form
              onSubmit={handleStartupAuth}
              className="relative z-10 bg-[#F9F2E2] p-7 sm:p-9 rounded-[2rem] border border-[#4A1216]/20 shadow-2xl space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#EAE4D8]">
                <button
                  type="button"
                  onClick={() => setSAuthMode('register')}
                  className={`py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    sAuthMode === 'register' ? 'bg-[#361014] text-[#F9F2E2]' : 'text-[#231412]/75'
                  }`}
                >
                  Register Startup
                </button>
                <button
                  type="button"
                  onClick={() => setSAuthMode('login')}
                  className={`py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    sAuthMode === 'login' ? 'bg-[#361014] text-[#F9F2E2]' : 'text-[#231412]/75'
                  }`}
                >
                  Startup Sign In
                </button>
              </div>

              {sAuthMode === 'register' && (
                <>
                  <input
                    required
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    placeholder="Founder full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#4A1216]/15 text-sm"
                  />
                  <input
                    required
                    value={sCity}
                    onChange={(e) => setSCity(e.target.value)}
                    placeholder="Studio city (e.g. Jaipur, Kochi, Bengaluru)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#4A1216]/15 text-sm"
                  />
                </>
              )}
              <input
                required
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
                placeholder="Startup / founder email"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#4A1216]/15 text-sm"
              />
              <input
                required
                type="password"
                value={sPassword}
                onChange={(e) => setSPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#4A1216]/15 text-sm"
              />
              {sAuthError && <p className="text-xs text-[#8E1F24] font-medium">{sAuthError}</p>}
              <button
                type="submit"
                disabled={sAuthBusy}
                className="w-full py-3.5 rounded-full bg-[#361014] text-[#F9F2E2] hover:bg-[#8E1F24] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Store className="w-4 h-4" />
                <span>
                  {sAuthBusy
                    ? 'Please wait...'
                    : sAuthMode === 'register'
                    ? 'Create Startup Account'
                    : 'Enter Startup Studio'}
                </span>
              </button>
            </form>
          </div>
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
      <div className="relative min-h-[84vh] overflow-hidden flex items-center justify-center py-14 px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-oxblood-waves opacity-[0.30] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 78% 72% at 50% 48%, rgba(249,242,226,0.74) 0%, rgba(249,242,226,0.34) 58%, rgba(54,16,20,0.16) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute -top-10 -left-10 w-64 h-64 rounded-[3rem] bg-sage-hearts opacity-50 rotate-[12deg] border border-[#231412]/15 shadow-xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute -bottom-12 -right-8 w-64 h-64 rounded-[3rem] bg-gingham-stars opacity-45 -rotate-[10deg] border border-[#4A1216]/25 shadow-xl pointer-events-none"
        />

        <div className="max-w-3xl w-full mx-auto relative z-10">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -bottom-3 -right-3 top-4 left-4 rounded-[2.25rem] bg-oxblood-polka opacity-85 border border-[#4A1216]/30 -rotate-[1.8deg] shadow-xl"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -top-3 left-12 z-20 w-20 h-5 bg-red-stripe washi-tape -rotate-[5deg]"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -top-3 right-12 z-20 w-18 h-5 bg-sage-hearts washi-tape rotate-[5deg]"
          />
          <div className="relative z-10 bg-[#F9F2E2] rounded-[2rem] border border-[#4A1216]/20 p-7 sm:p-10 shadow-2xl space-y-6">
            <div className="flex items-center gap-3">
              <img
                src="/mere-logo.png"
                alt="MERÉ"
                className="w-10 h-10 rounded-full object-cover border border-[#4A1216]/20 shadow-sm shrink-0"
              />
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E1F24] block">
                  Zero-Code Brand Onboarding
                </span>
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#231412]">
                  Launch Your Studio on <span className="italic text-[#8E1F24]">Meré</span>
                </h1>
              </div>
            </div>
            <p className="text-xs text-[#231412]/70">
              Your editorial storefront goes live immediately in the Discovery Feed.
            </p>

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

            {obError && <p className="text-xs text-[#8E1F24] font-medium">{obError}</p>}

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
      </div>
    );
  }

  const analytics = studio?.analytics;

  return (
    <div className="relative min-h-[80vh] overflow-hidden">
      {/* UNIQUE TAB 3: OXBLOOD WAVY STRIPES (RICHER OPACITY) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-oxblood-waves opacity-[0.22] pointer-events-none"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 relative z-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-oxblood-waves relative overflow-hidden text-[#F9F2E2] p-6 sm:p-8 rounded-3xl border border-[#4A1216]/30 shadow-xl">
        <div aria-hidden="true" className="absolute inset-0 bg-[#3E1115]/40 pointer-events-none" />
        <div className="relative z-10">
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E29D3E]">
            Seller Studio • {activeBrand.origin_city}
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">{activeBrand.name}</h1>
          <p className="text-xs text-[#F7F4EE]/70 mt-1">{activeBrand.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-2.5 relative z-10">
          <button
            onClick={() => {
              setTab('inventory');
              setNewProdOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F9F2E2] text-[#361014] hover:bg-[#E8C99B] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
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
          {(studio?.products.length || 0) === 0 && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#F9F2E2] border-2 border-dashed border-[#8E1F24]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#231412]">
                  Introduce your first product to MERÉ
                </h2>
                <p className="text-xs text-[#231412]/70 mt-1">
                  Your storefront <strong>{activeBrand.name}</strong> is live! Upload a photo, set your ₹ price &amp; stock, and publish your first object.
                </p>
              </div>
              <button
                onClick={() => {
                  setTab('inventory');
                  setNewProdOpen(true);
                }}
                className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#361014] text-[#F9F2E2] hover:bg-[#8E1F24] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Your First Product
              </button>
            </div>
          )}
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
              <div className="flex flex-wrap items-center gap-3">
                <label className="px-3.5 py-2 rounded-xl bg-[#EAE4D8] text-xs font-medium cursor-pointer hover:bg-[#141413] hover:text-[#F7F4EE] transition-colors">
                  {uploadingImg ? 'Uploading...' : npImageUrl ? 'Photo Uploaded ✓' : 'Upload Product Photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
                </label>
                {npImageUrl && <span className="font-mono-tech text-[10px] text-[#4E6E58]">{npImageUrl}</span>}
              </div>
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
    </div>
  );
};
