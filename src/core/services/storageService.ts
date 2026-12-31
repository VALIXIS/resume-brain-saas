import {
  CURRENT_RESUME_SCHEMA_VERSION,
  CustomSection,
  Resume,
  Skill,
  TemplateId,
} from '../types/resume';
import { SAMPLE_RESUME } from '../constants/sampleResume';

const STORAGE_KEY = 'resumebrain_active_resume_v1';
const HISTORY_KEY = 'resumebrain_history_v1';
const PENDING_SYNC_KEY = 'resumebrain_pending_cloud_sync_v1';

const VALID_TEMPLATES = new Set<TemplateId>([
  'modern_classic',
  'executive_minimal',
  'tech_modern',
  'tech_specialist',
  'academic_clean',
  'academic_cv',
  'creative_professional',
]);

function safeGetStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Storage blocked in restricted contexts
  }
  return null;
}

function normalizeDescription(raw: Record<string, unknown>): string {
  if (typeof raw.description === 'string') return raw.description;
  if (Array.isArray(raw.bullets)) {
    return raw.bullets
      .map((b) => String(b).trim())
      .filter(Boolean)
      .map((b) => (b.startsWith('•') || b.startsWith('-') ? b : `• ${b}`))
      .join('\n');
  }
  return '';
}

/**
 * Migrates legacy Web drafts (v0) and Flutter-exported `Resume.toMap()` payloads
 * into the current canonical Web & Mobile compatible Resume schema (v1).
 */
export function migrateResumeSchema(rawInput: unknown): Resume {
  if (!rawInput || typeof rawInput !== 'object') {
    throw new Error('Invalid resume JSON payload.');
  }

  const raw = rawInput as Record<string, unknown>;
  const rawVersion = Number(raw.schemaVersion ?? 0);
  if (Number.isFinite(rawVersion) && rawVersion > CURRENT_RESUME_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported schema version ${rawVersion}. Current supported version is ${CURRENT_RESUME_SCHEMA_VERSION}.`,
    );
  }

  const nowIso = new Date().toISOString();
  const rawTemplate = String(raw.templateId ?? 'modern_classic') as TemplateId;
  const templateId: TemplateId = VALID_TEMPLATES.has(rawTemplate) ? rawTemplate : 'modern_classic';

  const pi = (raw.personalInfo && typeof raw.personalInfo === 'object'
    ? raw.personalInfo
    : {}) as Record<string, unknown>;
  const sum = (raw.summary && typeof raw.summary === 'object'
    ? raw.summary
    : {}) as Record<string, unknown>;

  const experiences = Array.isArray(raw.experiences)
    ? raw.experiences
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e, i) => ({
          id: String(e.id ?? `exp_${Date.now()}_${i}`),
          company: String(e.company ?? ''),
          position: String(e.position ?? ''),
          location: String(e.location ?? ''),
          startDate: String(e.startDate ?? ''),
          endDate: String(e.endDate ?? ''),
          isCurrent: Boolean(e.isCurrent ?? false),
          description: normalizeDescription(e),
        }))
    : [];

  const educationList = Array.isArray(raw.educationList)
    ? raw.educationList
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e, i) => ({
          id: String(e.id ?? `edu_${Date.now()}_${i}`),
          institution: String(e.institution ?? ''),
          degree: String(e.degree ?? ''),
          fieldOfStudy: String(e.fieldOfStudy ?? ''),
          location: String(e.location ?? ''),
          startDate: String(e.startDate ?? ''),
          endDate: String(e.endDate ?? ''),
          gpa: String(e.gpa ?? ''),
        }))
    : [];

  const projects = Array.isArray(raw.projects)
    ? raw.projects
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p, i) => ({
          id: String(p.id ?? `proj_${Date.now()}_${i}`),
          name: String(p.name ?? ''),
          role: String(p.role ?? ''),
          description: normalizeDescription(p),
          technologies: Array.isArray(p.technologies)
            ? p.technologies.map(String).join(', ')
            : String(p.technologies ?? ''),
          link: String(p.link ?? ''),
        }))
    : [];

  const skills: Skill[] = Array.isArray(raw.skills)
    ? raw.skills
        .map((s, i): Skill | null => {
          if (typeof s === 'string') {
            const name = s.trim();
            return name ? { id: `skill_${Date.now()}_${i}`, name, level: 'Intermediate' } : null;
          }
          if (s && typeof s === 'object') {
            const obj = s as Record<string, unknown>;
            const name = String(obj.name ?? '').trim();
            if (!name) return null;
            return {
              id: String(obj.id ?? `skill_${Date.now()}_${i}`),
              name,
              level: String(obj.level ?? 'Intermediate'),
              ...(obj.category ? { category: String(obj.category) } : {}),
            };
          }
          return null;
        })
        .filter((s): s is Skill => s !== null)
    : [];

  const certifications = Array.isArray(raw.certifications)
    ? raw.certifications
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c, i) => ({
          id: String(c.id ?? `cert_${Date.now()}_${i}`),
          name: String(c.name ?? ''),
          issuingOrganization: String(c.issuingOrganization ?? ''),
          issueDate: String(c.issueDate ?? ''),
          expiryDate: String(c.expiryDate ?? ''),
          credentialId: String(c.credentialId ?? ''),
          credentialUrl: String(c.credentialUrl ?? ''),
        }))
    : [];

  const languages = Array.isArray(raw.languages)
    ? raw.languages
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((l, i) => ({
          id: String(l.id ?? `lang_${Date.now()}_${i}`),
          name: String(l.name ?? ''),
          proficiency: String(l.proficiency ?? 'Fluent'),
        }))
    : [];

  const customSections: CustomSection[] = Array.isArray(raw.customSections)
    ? raw.customSections
        .filter((cs): cs is Record<string, unknown> => Boolean(cs && typeof cs === 'object'))
        .map((cs, i) => ({
          id: String(cs.id ?? `custom_${Date.now()}_${i}`),
          title: String(cs.title ?? ''),
          items: Array.isArray(cs.items) ? cs.items.map((item) => String(item)) : [],
          order: typeof cs.order === 'number' ? cs.order : Number(cs.order ?? i) || i,
        }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];

  const socialLinks = Array.isArray(raw.socialLinks)
    ? raw.socialLinks
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((l, i) => ({
          id: String(l.id ?? `link_${Date.now()}_${i}`),
          platform: String(l.platform ?? 'LinkedIn'),
          url: String(l.url ?? ''),
        }))
    : [];

  return {
    schemaVersion: CURRENT_RESUME_SCHEMA_VERSION,
    id: raw.id ? String(raw.id) : `resume_${Date.now()}`,
    title: String(raw.title ?? 'Untitled Resume'),
    templateId,
    createdAt: raw.createdAt ? String(raw.createdAt) : nowIso,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : nowIso,
    personalInfo: {
      fullName: String(pi.fullName ?? ''),
      jobTitle: String(pi.jobTitle ?? ''),
      email: String(pi.email ?? ''),
      phone: String(pi.phone ?? ''),
      location: String(pi.location ?? ''),
      website: String(pi.website ?? ''),
    },
    summary: {
      summaryText:
        typeof sum.summaryText === 'string'
          ? sum.summaryText
          : typeof raw.summary === 'string'
          ? raw.summary
          : '',
    },
    experiences,
    educationList,
    projects,
    skills,
    certifications,
    languages,
    customSections,
    socialLinks,
  };
}

export function loadSavedResume(): Resume {
  const storage = safeGetStorage();
  if (!storage) return migrateResumeSchema(SAMPLE_RESUME);
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.personalInfo) {
        return migrateResumeSchema(parsed);
      }
    }
  } catch (err) {
    console.error('Failed to load resume from localStorage:', err);
  }
  return migrateResumeSchema(SAMPLE_RESUME);
}

export function saveResume(resume: Resume): Resume {
  const payload = migrateResumeSchema({
    ...resume,
    schemaVersion: CURRENT_RESUME_SCHEMA_VERSION,
    updatedAt: resume.updatedAt || new Date().toISOString(),
  });
  const storage = safeGetStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(payload));
      saveResumeToHistory(payload);
    } catch (err) {
      console.error('Failed to save resume to localStorage:', err);
    }
  }
  return payload;
}

export function loadResumeHistory(): Resume[] {
  const storage = safeGetStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.map((item) => migrateResumeSchema(item));
  } catch {
    return [];
  }
}

export function saveResumeToHistory(resume: Resume): void {
  const storage = safeGetStorage();
  if (!storage) return;
  try {
    const current = loadResumeHistory().filter((r) => r.id !== resume.id);
    const next = [resume, ...current].slice(0, 12);
    storage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors for history cache
  }
}

export function getPendingCloudSyncQueue(): Resume[] {
  const storage = safeGetStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(PENDING_SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((r) => migrateResumeSchema(r)) : [];
  } catch {
    return [];
  }
}

export function queuePendingCloudSync(resume: Resume): void {
  const storage = safeGetStorage();
  if (!storage) return;
  try {
    const normalized = migrateResumeSchema(resume);
    const rest = getPendingCloudSyncQueue().filter((r) => r.id !== normalized.id);
    storage.setItem(PENDING_SYNC_KEY, JSON.stringify([normalized, ...rest].slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
}

export function removePendingCloudSync(resumeId: string): void {
  const storage = safeGetStorage();
  if (!storage) return;
  try {
    const next = getPendingCloudSyncQueue().filter((r) => r.id !== resumeId);
    storage.setItem(PENDING_SYNC_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

export function exportResumeToJson(resume: Resume): void {
  const normalized = migrateResumeSchema(resume);
  const dataStr =
    'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(normalized, null, 2));
  const downloadAnchor = document.createElement('a');
  const sanitizedTitle = (normalized.title || 'resume').toLowerCase().replace(/[^a-z0-9]/g, '_');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `resumebrain_${sanitizedTitle}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function resetToSampleResume(): Resume {
  const storage = safeGetStorage();
  storage?.removeItem(STORAGE_KEY);
  return migrateResumeSchema({
    ...SAMPLE_RESUME,
    id: `resume_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}
