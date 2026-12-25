import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Smartphone, Landmark, Banknote, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, formatINR } from '../lib/api';

export const CheckoutPage: React.FC = () => {
  const { cart, user, promoCode, promoDiscountPercent, clearCart } = useApp();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('+91 98201 44120');
  const [line1, setLine1] = useState('402 Seaface Residency, Bandra West');
  const [city, setCity] = useState(user?.city || 'Mumbai');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('400050');
  const [paymentMethod, setPaymentMethod] = useState<'Razorpay UPI' | 'Razorpay Card' | 'NetBanking' | 'COD'>('Razorpay UPI');
  const [upiId, setUpiId] = useState('aarav@okhdfcbank');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);
  const [idempotencyKey] = useState(() => `chk_${Math.random().toString(36).slice(2)}_${Date.now()}`);

  const subtotal = cart.reduce((s, i) => s + i.product.price_inr * i.quantity, 0);
  const discount = Math.round((subtotal * promoDiscountPercent) / 100);
  const shipping = subtotal === 0 || subtotal >= 1999 ? 0 : 99;
  const total = Math.max(0, subtotal - discount + shipping);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    try {
      let rzpData: { razorpayOrderId?: string; razorpayPaymentId?: string; razorpaySignature?: string } = {};
      if (paymentMethod !== 'COD') {
        const rzpOrder = await apiFetch<{ razorpayOrderId: string; mode: string }>('/api/payments/razorpay/order', {
          method: 'POST',
          body: JSON.stringify({ amountInr: total }),
        });
        rzpData = {
          razorpayOrderId: rzpOrder.razorpayOrderId,
          razorpayPaymentId: `pay_mere_${Date.now()}`,
          razorpaySignature: 'verified_client_receipt',
        };
      }

      const res = await apiFetch<{ order: any }>('/api/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.product.id, variant: i.variant, quantity: i.quantity })),
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: { line1, city, state, pincode },
          paymentMethod,
          ...rzpData,
          promoCode: promoCode || undefined,
          idempotencyKey,
        }),
      });
      setConfirmedOrder(res.order);
      clearCart();
    } catch (err: any) {
      setError(err.message || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-[#4E6E58]/15 text-[#4E6E58] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <span className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#C84B31]">
          Order Confirmed
        </span>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold">
          Thank you for backing independent India.
        </h1>
        <p className="text-sm text-[#141413]/70">
          Order <strong className="font-mono-tech">{confirmedOrder.order_number}</strong> is confirmed and routed directly to the maker’s studio.
        </p>
        <div className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/12 text-xs space-y-2 text-left max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-[#141413]/60">Total Paid</span>
            <span className="font-mono-tech font-semibold">{formatINR(confirmedOrder.total_inr)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#141413]/60">Logistics Partner</span>
            <span className="font-mono-tech">{confirmedOrder.tracking_partner}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#141413]/60">Tracking ID</span>
            <span className="font-mono-tech text-[#C84B31]">{confirmedOrder.tracking_id}</span>
          </div>
          {(confirmedOrder.is_simulated_payment || confirmedOrder.is_simulated_tracking) && (
            <p className="text-[11px] text-[#8E1F24] bg-[#8E1F24]/10 p-2 rounded-lg mt-2">
              {confirmedOrder.is_simulated_payment ? 'Sandbox payment mode. ' : ''}
              {confirmedOrder.is_simulated_tracking ? 'Manual / sandbox shipment tracking.' : ''}
            </p>
          )}
        </div>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => navigate('/orders')}
            className="px-6 py-3 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-xs font-medium cursor-pointer"
          >
            Track Order Live
          </button>
          <Link
            to="/"
            className="px-6 py-3 rounded-full border border-[#141413]/20 text-xs font-medium hover:border-[#141413]"
          >
            Keep Discovering
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl font-semibold">Your Discovery Bag is empty</h1>
        <Link to="/" className="inline-block px-6 py-3 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium">
          Explore Emerging Studios
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24">
      <h1 className="font-editorial text-4xl font-semibold mb-8">Studio Checkout</h1>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10 space-y-4">
            <h2 className="font-editorial text-2xl font-semibold">1. Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <input
                required
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (+91)"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm sm:col-span-2"
              />
              <input
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Street Address / Apartment"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm sm:col-span-2"
              />
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <input
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="State"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm"
              />
              <input
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="6-Digit PIN Code"
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm font-mono-tech"
              />
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10 space-y-4">
            <h2 className="font-editorial text-2xl font-semibold">2. Integrated Indian Payment</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'Razorpay UPI', label: 'Razorpay UPI', icon: Smartphone },
                { id: 'Razorpay Card', label: 'Razorpay Card', icon: CreditCard },
                { id: 'NetBanking', label: 'NetBanking', icon: Landmark },
                { id: 'COD', label: 'Pay on Delivery', icon: Banknote },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => setPaymentMethod(id as any)}
                  className={`p-3 rounded-2xl border text-xs font-medium flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                    paymentMethod === id
                      ? 'bg-[#141413] text-[#F7F4EE] border-[#141413]'
                      : 'bg-[#F7F4EE] border-[#141413]/15 hover:border-[#141413]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {paymentMethod === 'Razorpay UPI' && (
              <input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="Enter UPI ID (e.g. name@okicici)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#141413]/15 text-sm font-mono-tech"
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/12 space-y-4 sticky top-24">
            <h2 className="font-editorial text-2xl font-semibold">Order Summary</h2>
            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {cart.map((i) => (
                <div key={`${i.product.id}-${i.variant}`} className="flex justify-between text-xs">
                  <div>
                    <p className="font-semibold">{i.product.name}</p>
                    <p className="text-[#141413]/55">
                      {i.product.brand_name} • {i.variant} × {i.quantity}
                    </p>
                  </div>
                  <span className="font-mono-tech">{formatINR(i.product.price_inr * i.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#141413]/10 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono-tech">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#4E6E58]">
                  <span>Promo ({promoCode})</span>
                  <span className="font-mono-tech">-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono-tech">{shipping === 0 ? 'FREE' : formatINR(shipping)}</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-[#141413]/10">
                <span>Total Payable</span>
                <span className="font-mono-tech">{formatINR(total)}</span>
              </div>
            </div>

            {error && <p className="text-xs text-[#C84B31]">{error}</p>}

            <button
              type="submit"
              disabled={placing}
              className="w-full py-3.5 rounded-full bg-[#141413] text-[#F7F4EE] hover:bg-[#C84B31] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{placing ? 'Processing...' : `Pay ${formatINR(total)} & Confirm`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
