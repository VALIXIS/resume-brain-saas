export const PRICE_PER_RESUME_INR = 50;
export const DEFAULT_STARTER_CREDITS = 2;

const CREDITS_KEY = 'resumebrain_export_credits_v1';
const RECEIPTS_KEY = 'resumebrain_purchase_receipts_v1';

export type BillingState = 'idle' | 'processing' | 'pending' | 'failed' | 'cancelled' | 'success';

export interface PurchaseReceipt {
  id: string;
  packName: string;
  creditsAdded: number;
  amountInr: number;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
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

export function addCreditsWithReceipt(
  creditsToAdd: number,
  amountInr: number,
  packName: string,
): { credits: number; receipt: PurchaseReceipt } {
  const current = getAvailableCredits();
  const nextCredits = setAvailableCredits(current + creditsToAdd);

  const receipt: PurchaseReceipt = {
    id: `rcpt_${Date.now()}`,
    packName,
    creditsAdded: creditsToAdd,
    amountInr,
    status: 'completed',
    createdAt: new Date().toISOString(),
  };

  const storage = safeStorage();
  if (storage) {
    const receipts = [receipt, ...getPurchaseReceipts()].slice(0, 20);
    storage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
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
