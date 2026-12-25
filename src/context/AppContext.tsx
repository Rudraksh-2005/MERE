import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product, User } from '../types';
import { apiFetch, getToken, setToken } from '../lib/api';

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; role: 'shopper' | 'seller'; city: string }) => Promise<void>;
  logout: () => void;
  updateSession: (token: string, user: User) => void;
  cart: CartItem[];
  addToCart: (product: Product, variant?: string, quantity?: number) => void;
  updateQty: (productId: string, variant: string, delta: number) => void;
  removeFromCart: (productId: string, variant: string) => void;
  clearCart: () => void;
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  promoCode: string;
  setPromoCode: (code: string) => void;
  promoDiscountPercent: number;
  setPromoDiscountPercent: (pct: number) => void;
  preferredCategories: string[];
  hasChosenPreferences: boolean;
  entrySelectorOpen: boolean;
  setEntrySelectorOpen: (open: boolean) => void;
  saveEntryPreferences: (categories: string[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('mere_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscountPercent, setPromoDiscountPercent] = useState(0);

  const [preferredCategories, setPreferredCategories] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('mere_entry_categories');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [hasChosenPreferences, setHasChosenPreferences] = useState<boolean>(() => {
    return sessionStorage.getItem('mere_entry_chosen') === '1';
  });
  const [entrySelectorOpen, setEntrySelectorOpen] = useState<boolean>(() => {
    return sessionStorage.getItem('mere_entry_chosen') !== '1';
  });

  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem('mere_theme');
  }, []);

  const saveEntryPreferences = (categories: string[]) => {
    setPreferredCategories(categories);
    setHasChosenPreferences(true);
    setEntrySelectorOpen(false);
    sessionStorage.setItem('mere_entry_categories', JSON.stringify(categories));
    sessionStorage.setItem('mere_entry_chosen', '1');
  };

  useEffect(() => {
    localStorage.setItem('mere_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const tok = getToken();
    if (!tok) {
      setAuthLoading(false);
      return;
    }
    apiFetch<User>('/api/auth/me')
      .then((u) => setUser(u))
      .catch(() => setToken(null))
      .finally(() => setAuthLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
  };

  const register = async (payload: { name: string; email: string; password: string; role: 'shopper' | 'seller'; city: string }) => {
    const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const updateSession = (token: string, nextUser: User) => {
    setToken(token);
    setUser(nextUser);
  };

  const addToCart = (product: Product, variant?: string, quantity = 1) => {
    const resolvedVariant = variant || product.variants?.[0]?.options?.[0] || 'Standard';
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.variant === resolvedVariant);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [...prev, { product, variant: resolvedVariant, quantity }];
    });
    setIsBagOpen(true);
  };

  const updateQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId && i.variant === variant
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (productId: string, variant: string) => {
    setCart((prev) => prev.filter((i) => !(i.product.id === productId && i.variant === variant)));
  };

  const clearCart = () => {
    setCart([]);
    setPromoCode('');
    setPromoDiscountPercent(0);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        updateSession,
        cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        isBagOpen,
        setIsBagOpen,
        authModalOpen,
        setAuthModalOpen,
        promoCode,
        setPromoCode,
        promoDiscountPercent,
        setPromoDiscountPercent,
        preferredCategories,
        hasChosenPreferences,
        entrySelectorOpen,
        setEntrySelectorOpen,
        saveEntryPreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
