// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addCreditsWithReceipt,
  consumeExportCredit,
  DEFAULT_STARTER_CREDITS,
  getAvailableCredits,
  getPurchaseReceipts,
  PRICE_PER_RESUME_INR,
  setAvailableCredits,
} from '../services/creditsService';

describe('creditsService (Days 22-25)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes with starter credits and ₹50 per resume output price', () => {
    expect(PRICE_PER_RESUME_INR).toBe(50);
    expect(getAvailableCredits()).toBe(DEFAULT_STARTER_CREDITS);
  });

  it('adds credits with purchase receipt and consumes credits safely', () => {
    const { credits, receipt } = addCreditsWithReceipt(1, 50, 'Single Resume Output');
    expect(credits).toBe(DEFAULT_STARTER_CREDITS + 1);
    expect(receipt.amountInr).toBe(50);
    expect(getPurchaseReceipts()).toHaveLength(1);

    const consumed = consumeExportCredit();
    expect(consumed.allowed).toBe(true);
    expect(consumed.remaining).toBe(DEFAULT_STARTER_CREDITS);

    setAvailableCredits(0);
    const empty = consumeExportCredit();
    expect(empty.allowed).toBe(false);
    expect(empty.remaining).toBe(0);
  });
});
