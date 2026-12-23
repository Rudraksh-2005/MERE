import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { FollowTextProvider, PondRippleLayer, PourScroll } from './components/EffectsEngine';
import { Navbar } from './components/Navbar';
import { BagDrawer } from './components/BagDrawer';
import { AuthModal } from './components/AuthModal';
import { EntrySelectorModal } from './components/EntrySelectorModal';
import { DiscoverPage } from './pages/DiscoverPage';
import { AiMusePage } from './pages/AiMusePage';
import { BrandStorefrontPage } from './pages/BrandStorefrontPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { SellerStudioPage } from './pages/SellerStudioPage';

export function App() {
  return (
    <AppProvider>
      <FollowTextProvider>
        <BrowserRouter>
          <PourScroll />
          <PondRippleLayer />
          <div className="min-h-screen bg-[#F7F4EE] text-[#141413] paper-grain flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<DiscoverPage />} />
              <Route path="/ai-muse" element={<AiMusePage />} />
              <Route path="/brand/:slug" element={<BrandStorefrontPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/seller" element={<SellerStudioPage />} />
            </Routes>
          </main>
          <footer className="border-t border-[#141413]/10 py-8 px-6 text-center text-xs text-[#141413]/55 mb-14 md:mb-0">
            <span className="font-editorial text-base text-[#141413] font-semibold">MERÉ</span> — Built for India’s Emerging Independent Brands • Jaipur · Shillong · Kochi · Bengaluru · Dehradun · Ahmedabad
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
