import { describe, expect, it } from 'vitest';
import { generateCoverLetterDraft } from '../engines/heuristicAi';
import { evaluateStarAnswer } from '../../components/ai/MockInterviewModal';
import { SAMPLE_RESUME } from '../constants/sampleResume';

describe('Cover Letter & Mock Interview STAR evaluator (Days 13-14)', () => {
  it('generates tone-specific cover letters and concise LinkedIn DMs', () => {
    const letter = generateCoverLetterDraft(SAMPLE_RESUME, {
      tone: 'Executive',
      mode: 'cover_letter',
      companyName: 'Stripe',
      targetRole: 'Staff Engineer',
    });
    expect(letter).toContain('Stripe');
    expect(letter).toContain('Staff Engineer');
    expect(letter).toContain(SAMPLE_RESUME.personalInfo.fullName);

    const dm = generateCoverLetterDraft(SAMPLE_RESUME, {
      tone: 'Startup',
      mode: 'linkedin_dm',
      companyName: 'Vercel',
      targetRole: 'Frontend Lead',
    });
    expect(dm).toContain('Vercel');
    expect(dm.length).toBeLessThan(400);
  });

  it('scores STAR answers across Situation, Task, Action, and Result', () => {
    const empty = evaluateStarAnswer('');
    expect(empty.total).toBe(0);

    const strong = evaluateStarAnswer(
      'During a high-traffic checkout outage at Acme Corp, my goal was to stabilize p99 latency. I engineered a Redis caching layer and refactored the database queries, which reduced latency by 62% and saved $40k/month.',
    );
    expect(strong.situation).toBeGreaterThanOrEqual(18);
    expect(strong.task).toBeGreaterThanOrEqual(18);
    expect(strong.action).toBeGreaterThanOrEqual(19);
    expect(strong.result).toBeGreaterThanOrEqual(20);
    expect(strong.total).toBeGreaterThanOrEqual(80);
  });
});
