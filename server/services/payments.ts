import crypto from 'crypto';

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID?.trim();
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET?.trim();

export function isRazorpayConfigured(): boolean {
  return Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
}

export async function createPaymentOrder(amountInr: number, receipt: string) {
  const amountPaise = Math.max(100, Math.round(amountInr * 100));

  if (isRazorpayConfigured()) {
    const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Razorpay order error: ${errText}`);
    }
    const data = (await resp.json()) as any;
    return {
      mode: 'razorpay_live' as const,
      keyId: RAZORPAY_KEY_ID,
      razorpayOrderId: data.id,
      amountPaise: data.amount,
      currency: data.currency,
    };
  }

  // Sandbox mode when RAZORPAY_KEY_ID / SECRET are not set
  return {
    mode: 'razorpay_sandbox' as const,
    keyId: 'rzp_test_mere_sandbox',
    razorpayOrderId: `order_mere_${crypto.randomBytes(6).toString('hex')}`,
    amountPaise,
    currency: 'INR',
  };
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  if (!isRazorpayConfigured()) {
    // Sandbox mode: never allow empty IDs, always marked as simulated by caller
    return Boolean(razorpayOrderId && razorpayPaymentId);
  }
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET!)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(razorpaySignature, 'utf8'));
  } catch {
    return false;
  }
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signatureHeader, 'utf8'));
  } catch {
    return false;
  }
}
