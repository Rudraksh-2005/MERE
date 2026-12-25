import React, { useEffect, useState } from 'react';
import { Package, Truck, RotateCcw, Search, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Order } from '../types';
import { useApp } from '../context/AppContext';

const STAGES = ['Confirmed', 'Crafted & Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

export const OrdersPage: React.FC = () => {
  const { user, setAuthModalOpen } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [authRequiredMsg, setAuthRequiredMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [returningId, setReturningId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('Sizing / Finish did not match expectation');

  const fetchOrders = (orderNumber?: string, email?: string) => {
    setLoading(true);
    setAuthRequiredMsg(null);
    const params = new URLSearchParams();
    if (orderNumber) params.set('orderNumber', orderNumber);
    if (email) params.set('email', email);
    const qs = params.toString() ? `?${params.toString()}` : '';
    apiFetch<{ orders: Order[] }>(`/api/orders${qs}`)
      .then((res) => setOrders(res.orders))
      .catch((err) => {
        setOrders([]);
        setAuthRequiredMsg(err.message || 'Sign in to view your orders.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const submitReturn = async (orderId: string) => {
    await apiFetch(`/api/orders/${orderId}/return`, {
      method: 'POST',
      body: JSON.stringify({ reason: returnReason }),
    });
    setReturningId(null);
    fetchOrders();
  };

  return (
    <div className="relative min-h-[80vh] overflow-hidden">
      {/* UNIQUE TAB 2: SAGE STRIPES & HEARTS (RICHER OPACITY) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-sage-hearts opacity-[0.30] pointer-events-none"
        style={{
          maskImage: 'radial-gradient(ellipse 96% 92% at 50% 42%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 96% 92% at 50% 42%, black 35%, transparent 100%)',
        }}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-sage-hearts p-6 rounded-3xl border border-[#141413]/15 shadow-sm">
        <div>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C84B31]">
            Logistics & Care
          </span>
          <h1 className="font-editorial text-4xl font-semibold">Orders, Tracking & Returns</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#141413]/45" />
            <input
              value={lookupNumber}
              onChange={(e) => setLookupNumber(e.target.value)}
              placeholder="Order MERE-2026-..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-xs font-mono-tech"
            />
          </div>
          {!user && (
            <input
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Order email"
              className="px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#141413]/15 text-xs"
            />
          )}
          <button
            onClick={() => fetchOrders(lookupNumber, lookupEmail)}
            className="px-4 py-2 rounded-xl bg-[#141413] text-[#F7F4EE] text-xs font-medium cursor-pointer"
          >
            Track
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#141413]/60">Loading orders...</p>
      ) : authRequiredMsg ? (
        <div className="p-10 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10 text-center space-y-3">
          <p className="font-editorial text-2xl">Your orders are private</p>
          <p className="text-xs text-[#141413]/65">{authRequiredMsg}</p>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium cursor-pointer"
          >
            Sign In to View Orders
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#FAF8F3] border border-[#141413]/10 text-center">
          <p className="font-editorial text-2xl">No orders found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const stageIdx = STAGES.indexOf(order.status);
            return (
              <div key={order.id} className="p-6 rounded-3xl bg-[#FAF8F3] border border-[#141413]/12 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141413]/10">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Package className="w-4 h-4 text-[#C84B31]" />
                      <span className="font-mono-tech text-sm font-bold">{order.order_number}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech uppercase bg-[#EAE4D8]">
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#141413]/60 mt-1">
                      {order.tracking_partner} • Tracking ID:{' '}
                      <span className="font-mono-tech text-[#141413]">{order.tracking_id}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tech text-base font-bold">{formatINR(order.total_inr)}</span>
                    <p className="text-[11px] text-[#141413]/55">
                      {order.payment_method} ({order.payment_status})
                    </p>
                  </div>
                </div>

                {/* LIVE TIMELINE */}
                {order.status !== 'Return Requested' && order.status !== 'Returned' && (
                  <div className="grid grid-cols-5 gap-2">
                    {STAGES.map((st, idx) => {
                      const done = idx <= (stageIdx === -1 ? 0 : stageIdx);
                      return (
                        <div key={st} className="space-y-1.5">
                          <div className={`h-1.5 rounded-full ${done ? 'bg-[#4E6E58]' : 'bg-[#141413]/12'}`} />
                          <p className={`text-[10px] font-mono-tech ${done ? 'text-[#141413] font-semibold' : 'text-[#141413]/45'}`}>
                            {st}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs bg-[#F7F4EE] p-3 rounded-xl">
                      <div>
                        <span className="font-semibold">{item.product_name}</span>
                        <span className="text-[#141413]/60"> — {item.brand_name} ({item.variant}) × {item.quantity}</span>
                      </div>
                      <span className="font-mono-tech">{formatINR(item.unit_price_inr * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-[#141413]/60 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    <span>
                      Delivering to {order.shipping_address?.city}, {order.shipping_address?.pincode}
                    </span>
                  </div>

                  {order.status === 'Return Requested' ? (
                    <span className="inline-flex items-center gap-1 text-xs text-[#C84B31] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Return Requested: {order.return_reason}
                    </span>
                  ) : (
                    <button
                      onClick={() => setReturningId(returningId === order.id ? null : order.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413]/70 hover:text-[#C84B31] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Request Return / Exchange
                    </button>
                  )}
                </div>

                {returningId === order.id && (
                  <div className="p-4 rounded-2xl bg-[#F7F4EE] border border-[#141413]/15 flex flex-col sm:flex-row gap-2">
                    <input
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#141413]/15 text-xs"
                    />
                    <button
                      onClick={() => submitReturn(order.id)}
                      className="px-4 py-2 rounded-xl bg-[#C84B31] text-[#F7F4EE] text-xs font-medium cursor-pointer"
                    >
                      Confirm Return
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
