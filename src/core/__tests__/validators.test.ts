// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  parseFlexibleDate,
  validateDateRange,
  validateEmail,
  validatePhone,
  validateUrl,
} from '../utils/resumeValidators';
import {
  getAnalysisHistory,
  getScoreTrendDelta,
  recordAnalysisSnapshot,
} from '../services/analysisHistoryService';

describe('resumeValidators (Day 4 & Day 7)', () => {
  it('validates email addresses and allows empty optional values', () => {
    expect(validateEmail('').valid).toBe(true);
    expect(validateEmail('alex.vance@valixis.tech').valid).toBe(true);
    expect(validateEmail('invalid-email').valid).toBe(false);
    expect(validateEmail('user@domain').valid).toBe(false);
    expect(validateEmail('user @domain.com').valid).toBe(false);
  });

  it('validates phone numbers with international and formatting characters', () => {
    expect(validatePhone('').valid).toBe(true);
    expect(validatePhone('+1 (555) 019-2834').valid).toBe(true);
    expect(validatePhone('+91 9876543210').valid).toBe(true);
    expect(validatePhone('123').valid).toBe(false);
    expect(validatePhone('abc-123-4567').valid).toBe(false);
  });

  it('validates URLs and rejects unsafe schemes or whitespace', () => {
    expect(validateUrl('').valid).toBe(true);
    expect(validateUrl('https://alexvance.dev').valid).toBe(true);
    expect(validateUrl('github.com/valixis').valid).toBe(true);
    expect(validateUrl('not a url').valid).toBe(false);
    expect(validateUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateUrl('localhost').valid).toBe(false);
  });

  it('parses flexible resume dates and validates date ranges', () => {
    expect(parseFlexibleDate('2022')).toBe(202201);
    expect(parseFlexibleDate('2023-05')).toBe(202305);
    expect(parseFlexibleDate('09/2024')).toBe(202409);
    expect(parseFlexibleDate('Jan 2021')).toBe(202101);
    expect(parseFlexibleDate('3rd Year')).toBeNull();

    expect(validateDateRange('2020', '2024', false).valid).toBe(true);
    expect(validateDateRange('Jan 2024', 'Dec 2022', false).valid).toBe(false);
    expect(validateDateRange('2025', '2020', true).valid).toBe(true);
    expect(validateDateRange('2022', '3rd Year', false).valid).toBe(true);
  });
});

describe('analysisHistoryService (Day 10)', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
  });

  it('records ATS score snapshots and computes trend delta', () => {
    const first = recordAnalysisSnapshot('res_1', { overallScore: 68, grade: 'B' });
    expect(first).toHaveLength(1);
    expect(getScoreTrendDelta(first)).toBeNull();

    // Duplicate identical score is skipped
    const dup = recordAnalysisSnapshot('res_1', { overallScore: 68, grade: 'B' });
    expect(dup).toHaveLength(1);

    const second = recordAnalysisSnapshot('res_1', { overallScore: 82, grade: 'A' });
    expect(second).toHaveLength(2);
    expect(getScoreTrendDelta(second)).toBe(14);
    expect(getAnalysisHistory('res_1')).toHaveLength(2);
  });
});
