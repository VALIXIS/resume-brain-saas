import { beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error JS Cloudflare Worker module has no .d.ts declaration
import worker, { DAILY_RATE_LIMIT, resetInMemoryRateLimits } from '../../../gateway/worker.js';

describe('Cloudflare Worker AI Gateway rate limiter & CORS (Day 14)', () => {
  beforeEach(() => {
    resetInMemoryRateLimits();
  });

  it('rejects disallowed origins with HTTP 403', async () => {
    const req = new Request('https://worker.test/api/enhance', {
      method: 'POST',
      headers: {
        Origin: 'https://evil-site.example',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'bullet', text: 'Built APIs' }),
    });
    const res = await worker.fetch(req, { GEMINI_API_KEY: 'test-key' });
    expect(res.status).toBe(403);
  });

  it('enforces the 5/day IP-hashed rate limit and returns HTTP 429 on 6th request', async () => {
    const env = { GEMINI_API_KEY: 'test-key' };

    for (let i = 0; i < DAILY_RATE_LIMIT; i++) {
      const req = new Request('https://worker.test/api/enhance', {
        method: 'POST',
        headers: {
          Origin: 'https://resumebrain.valixis.tech',
          'CF-Connecting-IP': '203.0.113.42',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'bullet' }), // triggers 400 after rate check consumes quota
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(400);
      expect(res.headers.get('X-RateLimit-Remaining')).toBe(String(DAILY_RATE_LIMIT - i - 1));
    }

    const blockedReq = new Request('https://worker.test/api/enhance', {
      method: 'POST',
      headers: {
        Origin: 'https://resumebrain.valixis.tech',
        'CF-Connecting-IP': '203.0.113.42',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'bullet', text: 'Built APIs' }),
    });
    const blockedRes = await worker.fetch(blockedReq, env);
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get('X-RateLimit-Remaining')).toBe('0');
  });
});
