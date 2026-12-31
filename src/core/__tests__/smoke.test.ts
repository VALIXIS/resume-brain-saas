// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock pdfjs-dist before importing resumeParserEngine so tests don't require canvas/worker globals
vi.mock('pdfjs-dist', () => ({
  version: '4.10.38',
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

import {
  getPendingCloudSyncQueue,
  loadSavedResume,
  migrateResumeSchema,
  queuePendingCloudSync,
  removePendingCloudSync,
  saveResume,
} from '../services/storageService';
import { calculateAtsScore } from '../engines/atsEngine';
import { parseResumeText } from '../engines/resumeParserEngine';
import { CURRENT_RESUME_SCHEMA_VERSION } from '../types/resume';
import { SAMPLE_RESUME } from '../constants/sampleResume';

describe('storageService & schema migration (Days 4-5)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates legacy unversioned v0 drafts and string skills to schema v1', () => {
    const legacyDraft = {
      id: 'legacy_1',
      title: 'Old Web Draft',
      templateId: 'unknown_template',
      personalInfo: {
        fullName: 'Priya Nair',
        email: 'priya@example.com',
      },
      summary: 'Experienced backend engineer.',
      experiences: [
        {
          company: 'Acme Corp',
          position: 'SWE',
          bullets: ['Built distributed APIs', 'Reduced latency by 35%'],
        },
      ],
      skills: ['TypeScript', 'PostgreSQL'],
    };

    const migrated = migrateResumeSchema(legacyDraft);
    expect(migrated.schemaVersion).toBe(CURRENT_RESUME_SCHEMA_VERSION);
    expect(migrated.templateId).toBe('modern_classic');
    expect(migrated.summary.summaryText).toBe('Experienced backend engineer.');
    expect(migrated.experiences[0].description).toContain('• Built distributed APIs');
    expect(migrated.skills.map((s) => s.name)).toEqual(['TypeScript', 'PostgreSQL']);
    expect(migrated.certifications).toEqual([]);
    expect(migrated.customSections).toEqual([]);
  });

  it('imports Flutter mobile Resume.toMap() JSON with 100% compatibility', () => {
    const flutterExport = {
      schemaVersion: 1,
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Mobile Exported Resume',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-28T14:30:00.000Z',
      templateId: 'tech_modern',
      personalInfo: {
        fullName: 'Kiran Reddy',
        jobTitle: 'Flutter & Cloud Architect',
        email: 'kiran@valixis.tech',
        phone: '+91 9876543210',
        location: 'Hyderabad, India',
        website: 'https://valixis.tech',
      },
      summary: { summaryText: 'Built cross-platform apps serving 100k+ monthly users.' },
      experiences: [],
      educationList: [],
      projects: [],
      skills: [{ id: 's1', name: 'Dart', level: 'Expert' }],
      certifications: [],
      languages: [{ id: 'l1', name: 'Telugu', proficiency: 'Native' }],
      customSections: [
        { id: 'cs2', title: 'Second', items: ['B'], order: 2 },
        { id: 'cs1', title: 'First', items: ['A'], order: 1 },
      ],
      socialLinks: [{ id: 'sl1', platform: 'GitHub', url: 'https://github.com/valixis' }],
    };

    const imported = migrateResumeSchema(flutterExport);
    expect(imported.id).toBe(flutterExport.id);
    expect(imported.templateId).toBe('tech_modern');
    expect(imported.languages[0].name).toBe('Telugu');
    expect(imported.customSections.map((s) => s.title)).toEqual(['First', 'Second']);
  });

  it('persists and loads resumes in localStorage and manages offline sync queue', () => {
    const saved = saveResume({
      ...SAMPLE_RESUME,
      id: 'sync_test_1',
      title: 'Cloud Sync Candidate',
    });
    expect(saved.schemaVersion).toBe(CURRENT_RESUME_SCHEMA_VERSION);

    const loaded = loadSavedResume();
    expect(loaded.id).toBe('sync_test_1');
    expect(loaded.title).toBe('Cloud Sync Candidate');

    queuePendingCloudSync(loaded);
    expect(getPendingCloudSyncQueue().map((r) => r.id)).toContain('sync_test_1');

    removePendingCloudSync('sync_test_1');
    expect(getPendingCloudSyncQueue()).toEqual([]);
  });
});

describe('atsEngine & resumeParserEngine smoke tests (Days 6 & 10)', () => {
  it('scores SAMPLE_RESUME with all 4 ATS dimensions and valid grade', () => {
    const result = calculateAtsScore(SAMPLE_RESUME);
    expect(result.overallScore).toBeGreaterThanOrEqual(60);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.dimensions.impactVerbs.score).toBeGreaterThan(0);
    expect(result.dimensions.contactCompleteness.score).toBeGreaterThan(0);
    expect(result.wordCount).toBeGreaterThan(20);
  });

  it('flags weak passive phrasing with an auto-fixable recommendation', () => {
    const weakResume = migrateResumeSchema({
      ...SAMPLE_RESUME,
      experiences: [
        {
          id: 'e1',
          company: 'TestCo',
          position: 'Developer',
          location: 'Remote',
          startDate: '2022',
          endDate: '2024',
          isCurrent: false,
          description: '• worked on backend services and was responsible for deployments',
        },
      ],
    });
    const result = calculateAtsScore(weakResume);
    const weakRec = result.recommendations.find((r) => r.id === 'rec-weak-words');
    expect(weakRec).toBeDefined();
    expect(weakRec?.autoFixAvailable).toBe(true);
  });

  it('parses multi-section resume text offline via heuristic parser', () => {
    const rawText = [
      'Asha Rao',
      'Senior Backend Engineer',
      'asha@example.com | +91 9000011111 | Bengaluru, India',
      'PROFESSIONAL SUMMARY',
      'Engineered scalable Node.js and PostgreSQL platforms reducing p99 latency by 42%.',
      'SKILLS',
      'TypeScript, Node.js, PostgreSQL, Docker',
    ].join('\n');

    const parsed = parseResumeText(rawText);
    expect(parsed.personalInfo.email).toBe('asha@example.com');
    expect(parsed.skills.length).toBeGreaterThanOrEqual(3);
    expect(parsed.summary.summaryText).toContain('42%');
  });
});
