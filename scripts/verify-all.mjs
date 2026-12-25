import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:3001';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, json, text };
}

async function main() {
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` — ${detail}` : ''}`);
    if (!ok) throw new Error(`Check failed: ${name} (${detail})`);
  };

  // 1. Health
  const h = await req('/api/health');
  check('Health endpoint', h.status === 200 && h.json?.ok === true, `driver=${h.json?.dbDriver}`);

  // 2. Auth multi-role
  const badLogin = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin@mere.in', password: 'wrong' }) });
  check('Reject invalid password', badLogin.status === 401);

  const shopper = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'aarav@mere.in', password: 'shopper123' }) });
  check('Shopper login', shopper.status === 200 && shopper.json?.user?.role === 'shopper');
  const shopperHdr = { Authorization: `Bearer ${shopper.json.token}` };

  const seller = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'meera@koraandclay.in', password: 'seller123' }) });
  check('Seller login', seller.status === 200 && seller.json?.user?.role === 'seller');
  const sellerHdr = { Authorization: `Bearer ${seller.json.token}` };

  const admin = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin@mere.in', password: 'admin123' }) });
  check('Admin login', admin.status === 200 && admin.json?.user?.role === 'admin');
  const adminHdr = { Authorization: `Bearer ${admin.json.token}` };

  // 3. RBAC & Privacy
  const privGuest = await req('/api/orders');
  check('Guest orders blocked (401)', privGuest.status === 401);

  const shopperAdm = await req('/api/admin/overview', { headers: shopperHdr });
  check('Shopper blocked from admin (403)', shopperAdm.status === 403);

  const sellerAdm = await req('/api/admin/overview', { headers: sellerHdr });
  check('Seller blocked from admin (403)', sellerAdm.status === 403);

  // Seller 1 (Kora & Clay) tries updating ord_2 (owned by Akshara Labs)
  const crossSeller = await req('/api/seller/orders/ord_2/status', {
    method: 'PATCH',
    headers: sellerHdr,
    body: JSON.stringify({ status: 'Delivered' }),
  });
  check('Cross-seller order update blocked (403)', crossSeller.status === 403);

  // Review verification
  const unauthRev = await req('/api/products/prd_1/reviews', {
    method: 'POST',
    body: JSON.stringify({ rating: 5, title: 'Bad', body: 'Should fail unauth' }),
  });
  check('Unauthenticated review blocked (401)', unauthRev.status === 401);

  const unpurchasedRev = await req('/api/products/prd_3/reviews', {
    method: 'POST',
    headers: shopperHdr,
    body: JSON.stringify({ rating: 5, title: 'Fake', body: 'Never bought this' }),
  });
  check('Unpurchased review blocked (403)', unpurchasedRev.status === 403);

  // 4. Backup export strips password hashes
  const exp = await req('/api/admin/export', { headers: adminHdr });
  const leakedHashes = (exp.json?.data?.users || []).filter((u) => 'password_hash' in u).length;
  check('Admin export strips password_hash', exp.status === 200 && leakedHashes === 0, `users=${exp.json?.data?.users?.length}`);

  // 5. Webhook invalid signature rejected
  const badWh = await req('/api/payments/razorpay/webhook', {
    method: 'POST',
    headers: { 'x-razorpay-signature': 'invalid_sig' },
    body: JSON.stringify({ event: 'payment.captured' }),
  });
  check('Webhook rejects invalid HMAC (400)', badWh.status === 400);

  // 6. Commission & Idempotent checkout
  const key = `verify_idem_${Date.now()}`;
  const orderBody = {
    items: [{ productId: 'prd_9', quantity: 1 }],
    customerName: 'Verify Buyer',
    customerEmail: 'verify@mere.in',
    customerPhone: '+91 90000 00001',
    shippingAddress: { line1: '10 Test Lane', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    paymentMethod: 'COD',
    idempotencyKey: key,
  };
  const o1 = await req('/api/orders', { method: 'POST', body: JSON.stringify(orderBody) });
  const o2 = await req('/api/orders', { method: 'POST', body: JSON.stringify(orderBody) });
  check(
    'Idempotent checkout + 10% commission',
    o1.status === 201 && o1.json?.order?.commission_inr === 89 && o2.json?.idempotentReplay === true && o1.json.order.id === o2.json.order.id,
    `comm=₹${o1.json?.order?.commission_inr}`
  );

  // 7. Refund restores stock & blocks double-refund
  const prodBefore = await req('/api/products/prd_9');
  const stockBefore = prodBefore.json.product.stock;
  const ref1 = await req(`/api/admin/orders/${o1.json.order.id}/refund`, { method: 'PATCH', headers: adminHdr });
  const prodAfter = await req('/api/products/prd_9');
  const ref2 = await req(`/api/admin/orders/${o1.json.order.id}/refund`, { method: 'PATCH', headers: adminHdr });
  check(
    'Refund restores stock & blocks double-refund',
    ref1.status === 200 && prodAfter.json.product.stock === stockBefore + 1 && ref2.status === 409,
    `stock ${stockBefore}->${prodAfter.json.product.stock}, 2nd refund=${ref2.status}`
  );

  // 8. AI Scout grounding check
  const disc = await req('/api/discover');
  const realIds = new Set(disc.json.products.map((p) => p.id));
  const ai = await req('/api/ai/discover', {
    method: 'POST',
    body: JSON.stringify({ personality: ['Minimalist'], interests: ['Specialty Coffee'], budgetMaxInr: 5000 }),
  });
  const hallucinated = (ai.json.matches || []).filter((m) => !realIds.has(m.product.id)).length;
  check('AI Scout grounded in real catalog', ai.status === 200 && hallucinated === 0, `engine=${ai.json.aiPoweredBy}, matches=${ai.json.matches.length}`);

  // 9. Basic load test: 40 concurrent GET /api/discover
  const t0 = Date.now();
  const loadRes = await Promise.all(Array.from({ length: 40 }, () => req('/api/discover')));
  const elapsed = Date.now() - t0;
  const okCount = loadRes.filter((r) => r.status === 200).length;
  check('Load test (40 concurrent /api/discover)', okCount === 40, `${okCount}/40 OK in ${elapsed}ms (${Math.round(elapsed / 40)}ms avg)`);

  console.log(`\nALL ${results.length} VERIFICATION CHECKS PASSED.`);
}

main().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err.message);
  process.exit(1);
});
