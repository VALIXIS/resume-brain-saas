import { auth } from './firebaseService';

export const PRICE_PER_RESUME_INR = 50;
export const DEFAULT_STARTER_CREDITS = 2;

const CREDITS_KEY = 'resumebrain_export_credits_v1';
const RECEIPTS_KEY = 'resumebrain_purchase_receipts_v1';
const PROCESSED_PAYMENTS_KEY = 'resumebrain_processed_payments_v1';

export const PAYMENT_VERIFY_URL =
  'https://nqmyccksjakwycyedgaj.supabase.co/functions/v1/resume-payment-verify';

export type BillingState = 'idle' | 'processing' | 'pending' | 'failed' | 'cancelled' | 'success';

export interface PurchaseReceipt {
  id: string;
  packName: string;
  creditsAdded: number;
  amountInr: number;
  status: 'completed' | 'pending' | 'failed';
  paymentId?: string;
  orderId?: string;
  createdAt: string;
}

export interface RazorpayOrderResponse {
  mode: 'razorpay' | 'test-fallback';
  keyId?: string;
  orderId?: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  credits: number;
}

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Storage restricted
  }
  return null;
}

export function getAvailableCredits(): number {
  const storage = safeStorage();
  if (!storage) return DEFAULT_STARTER_CREDITS;
  const raw = storage.getItem(CREDITS_KEY);
  if (raw === null) {
    storage.setItem(CREDITS_KEY, String(DEFAULT_STARTER_CREDITS));
    return DEFAULT_STARTER_CREDITS;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_STARTER_CREDITS;
}

export function setAvailableCredits(credits: number): number {
  const safe = Math.max(0, Math.floor(credits));
  const storage = safeStorage();
  if (storage) {
    storage.setItem(CREDITS_KEY, String(safe));
  }
  return safe;
}

export function getPurchaseReceipts(): PurchaseReceipt[] {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PurchaseReceipt[]) : [];
  } catch {
    return [];
  }
}

function getProcessedPaymentIds(): string[] {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(PROCESSED_PAYMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function addCreditsWithReceipt(
  creditsToAdd: number,
  amountInr: number,
  packName: string,
  meta?: { paymentId?: string; orderId?: string },
): { credits: number; receipt: PurchaseReceipt; duplicate?: boolean } {
  // Idempotency guard: never credit the same paymentId twice
  const paymentId = meta?.paymentId?.trim();
  if (paymentId) {
    const processed = getProcessedPaymentIds();
    if (processed.includes(paymentId)) {
      const existing = getPurchaseReceipts().find((r) => r.paymentId === paymentId);
      return {
        credits: getAvailableCredits(),
        duplicate: true,
        receipt: existing ?? {
          id: `rcpt_${paymentId}`,
          packName,
          creditsAdded: creditsToAdd,
          amountInr,
          status: 'completed',
          paymentId,
          orderId: meta?.orderId,
          createdAt: new Date().toISOString(),
        },
      };
    }
  }

  const current = getAvailableCredits();
  const nextCredits = setAvailableCredits(current + creditsToAdd);

  const receipt: PurchaseReceipt = {
    id: `rcpt_${Date.now()}`,
    packName,
    creditsAdded: creditsToAdd,
    amountInr,
    status: 'completed',
    ...(paymentId ? { paymentId } : {}),
    ...(meta?.orderId ? { orderId: meta.orderId } : {}),
    createdAt: new Date().toISOString(),
  };

  const storage = safeStorage();
  if (storage) {
    const receipts = [receipt, ...getPurchaseReceipts()].slice(0, 20);
    storage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
    if (paymentId) {
      const nextProcessed = [paymentId, ...getProcessedPaymentIds()].slice(0, 50);
      storage.setItem(PROCESSED_PAYMENTS_KEY, JSON.stringify(nextProcessed));
    }
  }

  return { credits: nextCredits, receipt };
}

export function consumeExportCredit(): { allowed: boolean; remaining: number } {
  const current = getAvailableCredits();
  if (current <= 0) {
    return { allowed: false, remaining: 0 };
  }
  const remaining = setAvailableCredits(current - 1);
  return { allowed: true, remaining };
}

export async function createRazorpayOrder(credits: number): Promise<RazorpayOrderResponse> {
  const amountInr = credits === 5 ? 200 : credits * PRICE_PER_RESUME_INR;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You appear to be offline.');
  }

  try {
    const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
    const res = await fetch(PAYMENT_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        action: 'razorpay_create_order',
        credits,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.orderId && data.keyId) {
        return {
          mode: 'razorpay',
          keyId: data.keyId,
          orderId: data.orderId,
          amountPaise: data.amountPaise ?? amountInr * 100,
          amountInr: data.amountInr ?? amountInr,
          currency: data.currency || 'INR',
          credits,
        };
      }
    }
  } catch {
    // Edge Function not yet deployed; fall back to local Test Mode checkout
  }

  return {
    mode: 'test-fallback',
    amountPaise: amountInr * 100,
    amountInr,
    currency: 'INR',
    credits,
  };
}

export async function verifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  credits: number;
}): Promise<{ verified: boolean; serverCredits?: number }> {
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
  const res = await fetch(PAYMENT_VERIFY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      action: 'razorpay_verify',
      ...payload,
    }),
  });
  if (!res.ok) {
    throw new Error(`Verification failed (${res.status})`);
  }
  const data = await res.json();
  return {
    verified: Boolean(data.success),
    serverCredits: typeof data.credits === 'number' ? data.credits : undefined,
  };
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
