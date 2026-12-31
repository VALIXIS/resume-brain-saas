import { describe, expect, it } from 'vitest';
import { extractTargetKeywords, matchJobDescription } from '../engines/jobMatcher';
import { SAMPLE_RESUME } from '../constants/sampleResume';

describe('jobMatcher (Days 11-12)', () => {
  it('returns 0% match and prompt recommendation for empty JD', () => {
    const res = matchJobDescription(SAMPLE_RESUME, '   ');
    expect(res.matchPercentage).toBe(0);
    expect(res.matchingKeywords).toEqual([]);
    expect(res.missingKeywords).toEqual([]);
    expect(res.recommendations.length).toBeGreaterThan(0);
  });

  it('extracts compound n-gram phrases such as machine learning and system design', () => {
    const jd =
      'Looking for an engineer with Machine Learning, System Design, and CI/CD experience.';
    const keywords = extractTargetKeywords(jd);
    expect(keywords).toContain('machine learning');
    expect(keywords).toContain('system design');
    expect(keywords).toContain('ci/cd');
  });

  it('identifies missing keywords and increases match when injected into skills', () => {
    const jd = 'Seeking a Senior Engineer skilled in Kubernetes, Terraform, GraphQL, Rust, and TypeScript.';
    const initial = matchJobDescription(SAMPLE_RESUME, jd);
    expect(initial.missingKeywords.length).toBeGreaterThan(0);

    const updatedResume = {
      ...SAMPLE_RESUME,
      skills: [
        ...SAMPLE_RESUME.skills,
        ...initial.missingKeywords.map((kw, i) => ({
          id: `test_kw_${i}`,
          name: kw,
          level: 'Intermediate',
        })),
      ],
    };

    const after = matchJobDescription(updatedResume, jd);
    expect(after.matchPercentage).toBeGreaterThan(initial.matchPercentage);
    expect(after.missingKeywords).toEqual([]);
    expect(after.matchPercentage).toBe(100);
  });
});
