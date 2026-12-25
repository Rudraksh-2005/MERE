import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ArrowRight, Tag, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, formatINR } from '../lib/api';
import { ArtVisual } from './ArtVisual';

export const BagDrawer: React.FC = () => {
  const {
    cart,
    isBagOpen,
    setIsBagOpen,
    updateQty,
    removeFromCart,
    promoCode,
    setPromoCode,
    promoDiscountPercent,
    setPromoDiscountPercent,
  } = useApp();
  const navigate = useNavigate();
  const [codeInput, setCodeInput] = useState(promoCode);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const subtotal = cart.reduce((sum, i) => sum + i.product.price_inr * i.quantity, 0);
  const discount = Math.round((subtotal * promoDiscountPercent) / 100);
  const shipping = subtotal === 0 || subtotal >= 1999 ? 0 : 99;
  const total = Math.max(0, subtotal - discount + shipping);
  const freeShippingRemaining = Math.max(0, 1999 - subtotal);

  const handleApplyPromo = async () => {
    setPromoMsg(null);
    try {
      const res = await apiFetch<{ code: string; discountPercent: number; title: string }>('/api/promo/validate', {
        method: 'POST',
        body: JSON.stringify({ code: codeInput }),
      });
      setPromoCode(res.code);
      setPromoDiscountPercent(res.discountPercent);
      setPromoMsg(`Applied ${res.code} (${res.discountPercent}% off)`);
    } catch (e: any) {
      setPromoMsg(e.message || 'Invalid code');
    }
  };

  return (
    <AnimatePresence>
      {isBagOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsBagOpen(false)}
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-xs z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-[#F7F4EE] z-50 flex flex-col border-l border-[#141413]/15 shadow-2xl"
          >
            <div className="p-5 border-b border-[#141413]/15 bg-sage-hearts flex items-center justify-between">
              <div className="bg-[#F7F4EE]/92 px-3.5 py-2 rounded-2xl border border-[#141413]/12">
                <h2 className="font-editorial text-2xl font-semibold">Discovery Bag</h2>
                <p className="text-xs text-[#141413]/60">Ships directly from independent Indian studios</p>
              </div>
              <button
                onClick={() => setIsBagOpen(false)}
                className="p-2 rounded-full hover:bg-[#141413]/8 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="px-5 py-3 bg-[#EAE4D8]/70 border-b border-[#141413]/10 text-xs flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#4E6E58] shrink-0" />
                {freeShippingRemaining === 0 ? (
                  <span className="text-[#4E6E58] font-medium">Unlocked free pan-India studio shipping!</span>
                ) : (
                  <span>
                    Add <strong>{formatINR(freeShippingRemaining)}</strong> more for free pan-India shipping
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <p className="font-editorial text-2xl text-[#141413]/70">Your bag is empty</p>
                  <p className="text-xs text-[#141413]/55 max-w-xs mx-auto">
                    Explore our editorial discovery feed or ask Meré Scout to find objects for your personality.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.product.id}-${item.variant}`}
                    className="flex gap-3.5 p-3 rounded-2xl bg-[#FAF8F3] border border-[#141413]/10"
                  >
                    <ArtVisual
                      motif={item.product.art_theme?.motif}
                      palette={item.product.art_theme?.palette}
                      className="w-20 h-20 rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C84B31]">
                        {item.product.brand_name} • {item.product.origin_city}
                      </p>
                      <h3 className="text-sm font-semibold truncate">{item.product.name}</h3>
                      <p className="text-xs text-[#141413]/60 mb-2">{item.variant}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 border border-[#141413]/15 rounded-full px-2 py-0.5">
                          <button
                            onClick={() => updateQty(item.product.id, item.variant, -1)}
                            className="p-0.5 hover:text-[#C84B31] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-mono-tech w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.product.id, item.variant, 1)}
                            className="p-0.5 hover:text-[#C84B31] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech text-xs font-semibold">
                            {formatINR(item.product.price_inr * item.quantity)}
                          </span>
                          <button
                            onClick={() => removeFromCart(item.product.id, item.variant)}
                            className="text-[#141413]/40 hover:text-[#C84B31] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#141413]/10 bg-[#FAF8F3] space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#141413]/45" />
                    <input
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Launch code (try MERE10)"
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#141413]/15 bg-[#F7F4EE] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <button
                    onClick={handleApplyPromo}
                    className="px-4 py-2 rounded-xl bg-[#141413] text-[#F7F4EE] text-xs font-medium hover:bg-[#C84B31] transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMsg && <p className="text-xs text-[#4E6E58] font-medium">{promoMsg}</p>}

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#141413]/70">
                    <span>Subtotal</span>
                    <span className="font-mono-tech">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#4E6E58]">
                      <span>Launch Privilege ({promoCode})</span>
                      <span className="font-mono-tech">-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#141413]/70">
                    <span>Studio Shipping</span>
                    <span className="font-mono-tech">{shipping === 0 ? 'FREE' : formatINR(shipping)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#141413]/10">
                    <span>Total</span>
                    <span className="font-mono-tech">{formatINR(total)}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsBagOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-3.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] transition-colors text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
