import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { FollowTextProvider, PondRippleLayer, PourScroll } from './components/EffectsEngine';
import { Navbar } from './components/Navbar';
import { BagDrawer } from './components/BagDrawer';
import { AuthModal } from './components/AuthModal';
import { EntrySelectorModal } from './components/EntrySelectorModal';
import { IntroSplash } from './components/IntroSplash';
import { DiscoverPage } from './pages/DiscoverPage';
import { AiMusePage } from './pages/AiMusePage';
import { BrandStorefrontPage } from './pages/BrandStorefrontPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { SellerStudioPage } from './pages/SellerStudioPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  return (
    <AppProvider>
      <FollowTextProvider>
        <BrowserRouter>
          <IntroSplash />
          <PourScroll />
          <PondRippleLayer />
          <div className="min-h-screen bg-[var(--mere-cream)] text-[var(--mere-ink)] paper-grain flex flex-col transition-colors duration-300">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<DiscoverPage />} />
              <Route path="/scout" element={<AiMusePage />} />
              <Route path="/brand/:slug" element={<BrandStorefrontPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/seller" element={<SellerStudioPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <footer className="mt-28 sm:mt-36 border-t border-[#4A1216]/18 bg-[#F3E8D4]/75 mb-20 md:mb-0">
            <div className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-20">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
                <div className="md:col-span-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <img
                      src="/mere-logo.png"
                      alt="MERÉ logo"
                      className="w-10 h-10 rounded-full object-cover border border-[#4A1216]/20 shadow-sm shrink-0"
                    />
                    <span className="font-editorial text-4xl font-semibold tracking-[-0.02em] text-[#231412]">
                      MERÉ
                    </span>
                  </div>
                  <p className="text-sm text-[#231412]/70 max-w-sm leading-relaxed">
                    A discovery-first marketplace helping independent brands and small creators get found across India &amp; around the world.
                  </p>
                </div>

                <div className="md:col-span-3 space-y-3">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E1F24]">
                    Navigate
                  </p>
                  <nav className="flex flex-col gap-2.5 text-sm text-[#231412]/80">
                    <a href="/" className="hover:text-[#8E1F24] transition-colors">Discover</a>
                    <a href="/scout" className="hover:text-[#8E1F24] transition-colors">MERÉ Scout</a>
                    <a href="/orders" className="hover:text-[#8E1F24] transition-colors">Orders</a>
                    <a href="/seller" className="hover:text-[#8E1F24] transition-colors">Startup Studio</a>
                  </nav>
                </div>

                <div className="md:col-span-4 space-y-4">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E1F24]">
                    Start a Studio
                  </p>
                  <p className="text-sm text-[#231412]/70 leading-relaxed">
                    No website or ad budget needed. Share your story and publish your products in minutes.
                  </p>
                  <a
                    href="/seller"
                    className="inline-flex items-center gap-2 rounded-full bg-[#231412] text-[#F9F2E2] hover:bg-[#8E1F24] px-6 py-3 text-xs font-mono-tech uppercase tracking-[0.14em] transition-colors"
                  >
                    Launch Your Startup →
                  </a>
                </div>
              </div>

              <div className="mt-14 pt-6 border-t border-[#4A1216]/12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#231412]/55 font-mono-tech">
                <span>© 2026 MERÉ</span>
                <span>Independent Makers · India &amp; Beyond</span>
              </div>
            </div>
          </footer>
          <BagDrawer />
          <AuthModal />
          <EntrySelectorModal />
        </div>
      </BrowserRouter>
      </FollowTextProvider>
    </AppProvider>
  );
}

export default App;
