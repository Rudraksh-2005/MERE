import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, RotateCcw, Download, IndianRupee, Percent, History } from 'lucide-react';
import { apiFetch, formatINR, getToken } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Brand, Order } from '../types';

interface RevenueMetrics {
  totalSellers: number;
  verifiedSellers: number;
  totalProducts: number;
  completedOrders: number;
  gmvInr: number;
  platformCommissionInr: number;
  sellerEarningsInr: number;
  gatewayFeesInr: number;
  refundsInr: number;
  netPlatformRevenueInr: number;
}

interface CommissionPolicy {
  id: string;
  category: string;
  rate_percent: number;
  intro_rate_percent: number;
  notes: string;
}

interface AuditLog {
  id: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string | null;
  created_at: string;
}

export const AdminPage: React.FC = () => {
  const { user, setAuthModalOpen } = useApp();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [metrics, setMetrics] = useState<RevenueMetrics | null>(null);
  const [policies, setPolicies] = useState<CommissionPolicy[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAdmin = () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    apiFetch<{
      brands: Brand[];
      orders: Order[];
      revenueMetrics: RevenueMetrics;
      commissionPolicies: CommissionPolicy[];
      auditLogs: AuditLog[];
    }>('/api/admin/overview')
      .then((res) => {
        setBrands(res.brands);
        setOrders(res.orders);
        setMetrics(res.revenueMetrics);
        setPolicies(res.commissionPolicies || []);
        setAuditLogs(res.auditLogs || []);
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

  const updatePolicy = async (id: string, ratePercent: number, introRatePercent: number) => {
    await apiFetch(`/api/admin/commission/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ratePercent, introRatePercent }),
    });
    loadAdmin();
  };

  const handleExportBackup = async () => {
    const res = await fetch('/api/admin/export', {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mere-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#8E1F24] mx-auto" />
        <h1 className="font-editorial text-3xl font-semibold">Admin Governance &amp; Revenue Console</h1>
        <p className="text-xs text-[#231412]/65">
          Sign in with an administrator account to view real platform revenue, configure commission policies, verify startups, issue refunds, and export backups.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-full bg-[#361014] text-[#F9F2E2] text-xs font-medium cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E1F24]">
            Platform Governance &amp; Business Telemetry
          </span>
          <h1 className="font-editorial text-4xl font-semibold">Admin Revenue &amp; Moderation</h1>
        </div>
        <button
          onClick={handleExportBackup}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#361014] text-[#F9F2E2] hover:bg-[#8E1F24] text-xs font-medium cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON Backup
        </button>
      </div>

      {loading && <p className="text-xs text-[#231412]/60">Refreshing live data...</p>}

      {/* REAL REVENUE & MARKETPLACE METRICS */}
      {metrics && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'GMV (Eligible Orders)', value: formatINR(metrics.gmvInr), icon: IndianRupee },
            { label: 'Platform Commission', value: formatINR(metrics.platformCommissionInr), icon: Percent },
            { label: 'Seller Earnings', value: formatINR(metrics.sellerEarningsInr), icon: CheckCircle2 },
            { label: 'Net Platform Revenue', value: formatINR(metrics.netPlatformRevenueInr), icon: IndianRupee },
            { label: 'Refunds Issued', value: formatINR(metrics.refundsInr), icon: RotateCcw },
            { label: 'Gateway Fees (est.)', value: formatINR(metrics.gatewayFeesInr), icon: IndianRupee },
            { label: 'Verified / Total Sellers', value: `${metrics.verifiedSellers} / ${metrics.totalSellers}`, icon: ShieldCheck },
            { label: 'Live Products', value: String(metrics.totalProducts), icon: CheckCircle2 },
          ].map((m) => (
            <div key={m.label} className="p-5 rounded-2xl bg-[#F9F2E2] border border-[#4A1216]/15 space-y-1.5">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#231412]/60">{m.label}</p>
              <p className="font-editorial text-2xl sm:text-3xl font-semibold text-[#231412]">{m.value}</p>
            </div>
          ))}
        </section>
      )}

      {/* CONFIGURABLE COMMISSION POLICIES */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold">Category Commission Policies</h2>
          <p className="text-xs text-[#231412]/65">
            Calculated on net product subtotal after discounts, excluding shipping and refunded orders.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {policies.map((pol) => (
            <div
              key={pol.id}
              className="p-4 rounded-2xl bg-[#F9F2E2] border border-[#4A1216]/15 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-sm">{pol.category}</p>
                <p className="text-[11px] text-[#231412]/60">
                  Standard: <strong>{pol.rate_percent}%</strong> · Intro: <strong>{pol.intro_rate_percent}%</strong>
                </p>
              </div>
              <button
                onClick={() => updatePolicy(pol.id, pol.rate_percent === 10 ? 12 : 10, pol.intro_rate_percent)}
                className="px-3 py-1.5 rounded-full border border-[#4A1216]/25 text-[11px] font-mono-tech hover:bg-[#361014] hover:text-[#F9F2E2] cursor-pointer"
              >
                Toggle 10/12%
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* STARTUP VERIFICATION */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold">Startup Verification ({brands.length})</h2>
        <div className="space-y-3">
          {brands.map((b) => (
            <div
              key={b.id}
              className="p-5 rounded-2xl bg-[#F9F2E2] border border-[#4A1216]/15 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{b.name}</h3>
                  <span className="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-[#EAE4D8]">
                    {b.verification_status}
                  </span>
                </div>
                <p className="text-xs text-[#231412]/65">
                  {b.origin_city}, {b.origin_state} • Founder: {b.founder_name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setVerification(b.id, 'verified')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4E6E58] text-[#F9F2E2] text-xs font-medium cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                </button>
                <button
                  onClick={() => setVerification(b.id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#8E1F24]/40 text-[#8E1F24] text-xs font-medium cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ORDERS & REFUNDS */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold">Orders &amp; Refund Queue ({orders.length})</h2>
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="p-5 rounded-2xl bg-[#F9F2E2] border border-[#4A1216]/15 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono-tech text-xs font-bold">{o.order_number}</p>
                <p className="text-xs text-[#231412]/70">
                  {o.customer_name} ({o.customer_email}) • {formatINR(o.total_inr)}
                </p>
                <p className="font-mono-tech text-[10px] text-[#231412]/55 mt-1">
                  Status: {o.status} • Refund: {o.refund_status || 'none'}
                </p>
              </div>
              {o.refund_status === 'requested' && (
                <button
                  onClick={() => processRefund(o.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8E1F24] text-[#F9F2E2] text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Approve &amp; Issue Refund
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* AUDIT LOG */}
      {auditLogs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#8E1F24]" />
            <h2 className="font-editorial text-2xl font-semibold">Recent Audit Logs</h2>
          </div>
          <div className="divide-y divide-[#4A1216]/15 rounded-2xl bg-[#F9F2E2] border border-[#4A1216]/15 px-5">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-3 flex flex-wrap justify-between gap-2 text-xs font-mono-tech">
                <span>
                  <strong>{l.action}</strong> ({l.target_type} {l.target_id || ''})
                </span>
                <span className="text-[#231412]/55">
                  {l.actor_role} · {new Date(l.created_at).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
