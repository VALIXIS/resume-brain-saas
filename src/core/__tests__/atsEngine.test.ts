// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { calculateAtsScore } from '../engines/atsEngine';
import {
  getAnalysisHistory,
  getScoreTrendDelta,
  recordAnalysisSnapshot,
} from '../services/analysisHistoryService';
import { SAMPLE_RESUME } from '../constants/sampleResume';

describe('atsEngine & analysisHistoryService (Day 11)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('evaluates all 4 ATS dimensions with valid weights and ranges', () => {
    const res = calculateAtsScore(SAMPLE_RESUME);
    expect(res.overallScore).toBeGreaterThanOrEqual(0);
    expect(res.overallScore).toBeLessThanOrEqual(100);
    expect(res.dimensions.impactVerbs.weight).toBeGreaterThan(0);
    expect(res.dimensions.formatting.weight).toBeGreaterThan(0);
    expect(res.dimensions.contactCompleteness.weight).toBeGreaterThan(0);
    expect(res.dimensions.keywordDensity.weight).toBeGreaterThan(0);
  });

  it('penalizes missing contact details and flags recommendations', () => {
    const bareResume = {
      ...SAMPLE_RESUME,
      personalInfo: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        website: '',
      },
      skills: [],
      experiences: [],
    };
    const res = calculateAtsScore(bareResume);
    expect(res.overallScore).toBeLessThan(65);
    expect(res.recommendations.length).toBeGreaterThan(0);
  });

  it('persists ATS score snapshots in localStorage and computes trend delta', () => {
    const low = { ...calculateAtsScore(SAMPLE_RESUME), overallScore: 70 };
    const high = { ...calculateAtsScore(SAMPLE_RESUME), overallScore: 88 };

    recordAnalysisSnapshot('res_1', low);
    const second = recordAnalysisSnapshot('res_1', high);

    expect(second.length).toBe(2);
    expect(getScoreTrendDelta(second)).toBe(18);
    expect(getAnalysisHistory('res_1').length).toBe(2);
  });
});
