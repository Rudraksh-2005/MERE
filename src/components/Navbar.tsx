import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, ShoppingBag, Store, Package, Compass, User as UserIcon, LogOut, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { user, cart, setIsBagOpen, setAuthModalOpen, logout } = useApp();
  const location = useLocation();
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const navLinks = [
    { to: '/', label: 'Discover', icon: Compass },
    { to: '/scout', label: 'MERÉ Scout', icon: Sparkles },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/seller', label: 'Startup Studio', icon: Store },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#141413]/20 liquid-glass">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/mere-logo.png"
            alt="MERÉ logo"
            className="w-9 h-9 rounded-full object-cover border border-[#4A1216]/20 shadow-sm shrink-0"
          />
          <span className="font-editorial text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#141413]">
            MERÉ
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map(({ to, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`relative py-1 text-xs font-mono-tech uppercase tracking-[0.14em] transition-colors ${
                  active ? 'text-[#C84B31] font-semibold' : 'text-[#141413]/75 hover:text-[#141413]'
                }`}
              >
                {label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C84B31]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline font-mono-tech text-[11px] text-[#141413]/75 border-b border-[#141413]/25 pb-0.5">
                {user.name}
              </span>
              <button
                onClick={logout}
                title="Sign out"
                className="p-1.5 text-[#141413]/70 hover:text-[#C84B31] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1.5 text-xs font-mono-tech uppercase tracking-[0.12em] border-b border-[#141413] pb-0.5 hover:text-[#C84B31] hover:border-[#C84B31] transition-colors cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            onClick={() => setIsBagOpen(true)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-xs font-mono-tech uppercase tracking-[0.1em] cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag [{cartCount}]</span>
          </button>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 liquid-glass border-t border-[#141413]/15 flex justify-around items-center py-2 px-1">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 text-[9px] font-mono-tech uppercase px-1.5 py-1 min-w-0 truncate ${
                active ? 'text-[#8E1F24] font-semibold' : 'text-[#231412]/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label.replace('Startup ', '')}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
};
