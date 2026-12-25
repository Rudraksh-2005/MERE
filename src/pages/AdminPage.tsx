import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Brand, Order } from '../types';

export const AdminPage: React.FC = () => {
  const { user, setAuthModalOpen } = useApp();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAdmin = () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    apiFetch<{ brands: Brand[]; orders: Order[] }>('/api/admin/overview')
      .then((res) => {
        setBrands(res.brands);
        setOrders(res.orders);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAdmin();
  }, [user]);

  const setVerification = async (brandId: string, verificationStatus: 'verified' | 'rejected' | 'pending') => {
    await apiFetch(`/api/admin/brands/${brandId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    loadAdmin();
  };

  const processRefund = async (orderId: string) => {
    await apiFetch(`/api/admin/orders/${orderId}/refund`, { method: 'PATCH' });
    loadAdmin();
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#C84B31] mx-auto" />
        <h1 className="font-editorial text-3xl font-semibold">Admin Moderation Console</h1>
        <p className="text-xs text-[#141413]/65">
          Sign in with an administrator account to verify emerging startups and manage customer refunds.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-full bg-[#141413] text-[#F7F4EE] text-xs font-medium cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-10">
      <div>
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#C84B31]">
          Platform Governance
        </span>
        <h1 className="font-editorial text-4xl font-semibold">Admin Moderation & Refunds</h1>
      </div>

      {loading && <p className="text-xs text-[#141413]/60">Refreshing governance data...</p>}

      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold">Startup Verification ({brands.length})</h2>
        <div className="space-y-3">
          {brands.map((b) => (
            <div
              key={b.id}
              className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/12 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{b.name}</h3>
                  <span className="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-[#EAE4D8]">
                    {b.verification_status}
                  </span>
                </div>
                <p className="text-xs text-[#141413]/65">
                  {b.origin_city}, {b.origin_state} • Founder: {b.founder_name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setVerification(b.id, 'verified')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4E6E58] text-[#F7F4EE] text-xs font-medium cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                </button>
                <button
                  onClick={() => setVerification(b.id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#C84B31]/40 text-[#C84B31] text-xs font-medium cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold">Orders & Refund Queue ({orders.length})</h2>
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#141413]/12 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono-tech text-xs font-bold">{o.order_number}</p>
                <p className="text-xs text-[#141413]/70">
                  {o.customer_name} ({o.customer_email}) • {formatINR(o.total_inr)}
                </p>
                <p className="font-mono-tech text-[10px] text-[#141413]/55 mt-1">
                  Status: {o.status} • Refund: {o.refund_status || 'none'}
                </p>
              </div>
              {o.refund_status === 'requested' && (
                <button
                  onClick={() => processRefund(o.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C84B31] text-[#F7F4EE] text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Approve & Issue Refund
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
