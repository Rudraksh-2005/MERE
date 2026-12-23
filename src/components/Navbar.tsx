import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, ShoppingBag, Store, Package, Compass, User as UserIcon, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { user, cart, setIsBagOpen, setAuthModalOpen, logout } = useApp();
  const location = useLocation();
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const navLinks = [
    { to: '/', label: 'Discover', icon: Compass },
    { to: '/ai-muse', label: 'AI Muse', icon: Sparkles },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/seller', label: 'Startup Studio', icon: Store },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#141413]/10 liquid-glass">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-baseline gap-2.5 group">
          <span className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413]">
            MERÉ
          </span>
          <span className="hidden md:inline-block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31] border border-[#C84B31]/30 px-2 py-0.5 rounded-full">
            Indie India
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 bg-[#EAE4D8]/65 p-1 rounded-full border border-[#141413]/8">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  active
                    ? 'bg-[#141413] text-[#F7F4EE] shadow-sm'
                    : 'text-[#141413]/75 hover:text-[#141413] hover:bg-[#F7F4EE]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EAE4D8]/80 border border-[#141413]/10 text-xs">
                <span className="w-2 h-2 rounded-full bg-[#4E6E58]" />
                <span className="font-medium truncate max-w-[110px]">{user.name}</span>
                <span className="font-mono-tech text-[10px] uppercase text-[#141413]/55">
                  {user.role}
                </span>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-full hover:bg-[#141413]/8 text-[#141413]/70 hover:text-[#141413] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#141413]/20 hover:border-[#141413] text-xs font-medium transition-colors cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            onClick={() => setIsBagOpen(true)}
            className="relative flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-xs font-medium cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Bag</span>
            <span className="font-mono-tech text-[11px] bg-[#F7F4EE] text-[#141413] px-1.5 py-0.2 rounded-full">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 liquid-glass border-t border-[#141413]/10 flex justify-around py-2 px-2">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-medium px-3 py-1 rounded-xl ${
                active ? 'text-[#C84B31]' : 'text-[#141413]/65'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </div>
    </header>
  );
};
