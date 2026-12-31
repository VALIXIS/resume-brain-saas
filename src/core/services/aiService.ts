import { CURRENT_RESUME_SCHEMA_VERSION, Resume, Experience, Education, Project, Skill, CustomSection, SocialLink } from '../types/resume';
import { enhanceBulletPoint, generateSummaryDraft } from '../engines/heuristicAi';
import { parseResumeText } from '../engines/resumeParserEngine';
import { logWebUsage } from './firebaseService';

export interface AIImprovementRequest {
  type: 'bullet' | 'summary' | 'tailor';
  text: string;
  context?: string;
  resume?: Resume;
}

export interface AIImprovementResponse {
  success: boolean;
  improvedText: string;
  source: 'gateway' | 'worker-fallback' | 'heuristic-engine';
  provider?: string;
  message?: string;
}

const DEFAULT_AI_PROXY_URL =
  'https://nqmyccksjakwycyedgaj.supabase.co/functions/v1/resume-ai-proxy';
const envVars = (import.meta as unknown as { env?: Record<string, string> }).env;
const PRIMARY_AI_URL = envVars?.VITE_AI_GATEWAY_URL || DEFAULT_AI_PROXY_URL;
const WORKER_FALLBACK_URL = envVars?.VITE_CF_WORKER_URL || '';

function buildEnhancePrompt(req: AIImprovementRequest): string {
  const systemInstruction =
    'You are an executive resume writer and ATS specialist. Enhance the provided resume text using strong recruiter action verbs, quantified business metrics (XYZ formula: Accomplished X by Y through Z), and concise phrasing. Return ONLY the enhanced bullet or summary text with NO introductory chatter or markdown quotes.';

  if (req.type === 'summary') {
    return `${systemInstruction}\n\nProfessional Title/Context: ${req.context || 'Senior Professional'}\nDraft Summary: ${req.text}\nRewrite this summary to be concise (3-4 sentences), impactful, and optimized for applicant tracking systems.`;
  }

  return `${systemInstruction}\n\nRole Context: ${req.context || 'General'}\nBullet Point: ${req.text}\nRewrite this into 1-2 quantified, high-impact resume bullet points starting with a strong power verb.`;
}

function buildParseResumePrompt(rawText: string): string {
  return `You are an elite ATS resume parser. Extract and structure the raw resume text into exact JSON strictly adhering to this schema:
{
  "fullName": "Candidate Full Name",
  "jobTitle": "Target job title or degree subtitle",
  "email": "Email address",
  "phone": "Phone number",
  "location": "City, State/Country",
  "website": "Portfolio or personal site URL or empty string",
  "socialLinks": [
    { "platform": "LinkedIn | GitHub | Portfolio | Twitter", "url": "URL string" }
  ],
  "summary": "Professional executive profile summary",
  "experiences": [
    {
      "company": "Company Name",
      "position": "Job Title",
      "location": "Location",
      "startDate": "Start Date",
      "endDate": "End Date",
      "isCurrent": false,
      "bullets": ["Bullet 1", "Bullet 2"]
    }
  ],
  "educationList": [
    {
      "institution": "University / College Name",
      "degree": "Degree name",
      "fieldOfStudy": "Major or field (empty if degree already contains it)",
      "location": "Location",
      "startDate": "Start year or empty string",
      "endDate": "Graduation year or Semester (e.g. 3rd Year, 1st Semester)",
      "gpa": "GPA or academic status"
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "role": "Role / Subtitle",
      "technologies": "Technologies used (comma separated)",
      "link": "Live or repository URL or empty string",
      "bullets": ["Bullet 1", "Bullet 2"]
    }
  ],
  "skills": ["Skill 1", "Skill 2"],
  "customSections": [
    {
      "title": "Section Title (e.g. Engineering Strengths)",
      "items": ["Strength 1", "Strength 2"]
    }
  ]
}

CRITICAL PARSING RULES:
1. If the candidate has only academic, personal, or hackathon projects and NO formal employment, 'experiences' MUST be an empty array []. NEVER convert projects or strengths into experiences!
2. In 'educationList', if 'degree' already mentions the field of study (e.g. 'B. Tech - Artificial Intelligence & Machine Learning'), leave 'fieldOfStudy' as '' to avoid duplicate text.
3. In 'projects', separate project name from its subtitle/role and tech stack cleanly. Every bullet point should start with an action verb.
4. If there is a section like 'ENGINEERING STRENGTHS' or 'KEY HIGHLIGHTS', place it under 'customSections'.
5. Return ONLY valid, parseable JSON matching the schema. No markdown quotes, no chatter.

Raw Resume Text:
${rawText}`;
}

/**
 * Dual-Shield Zero-Cost AI Service.
 * 1. Primary: Supabase resume-ai-proxy (Groq + Gemini fallback).
 * 2. Secondary: Optional Cloudflare Worker gateway fallback (when VITE_CF_WORKER_URL is configured).
 * 3. Shield 3: Instant client-side heuristic engine (100% offline & zero cost).
 */
export async function improveWithAI(req: AIImprovementRequest): Promise<AIImprovementResponse> {
  if (navigator.onLine && PRIMARY_AI_URL && !PRIMARY_AI_URL.includes('placeholder')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(PRIMARY_AI_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: buildEnhancePrompt(req),
          taskType: req.type,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const enhanced = data.outputText || data.improvedText;
        if (typeof enhanced === 'string' && enhanced.trim()) {
          const provider = String(data.provider || 'supabase-ai-proxy');
          void logWebUsage('web_ai_enhance', { type: req.type, source: 'gateway' }, provider);
          return {
            success: true,
            improvedText: enhanced.trim(),
            source: 'gateway',
            provider,
          };
        }
      }
    } catch {
      // Fall through to Cloudflare Worker fallback or heuristic engine
    }
  }

  if (navigator.onLine && WORKER_FALLBACK_URL) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${WORKER_FALLBACK_URL.replace(/\/$/, '')}/api/enhance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: req.type,
          text: req.text,
          context: req.context || '',
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (typeof data.improvedText === 'string' && data.improvedText.trim()) {
          const provider = String(data.model || 'cloudflare-worker');
          void logWebUsage('web_ai_enhance', { type: req.type, source: 'worker-fallback' }, provider);
          return {
            success: true,
            improvedText: data.improvedText.trim(),
            source: 'worker-fallback',
            provider,
          };
        }
      }
    } catch {
      // Fall through to heuristic engine
    }
  }

  // Shield 3: Instant Client-Side Heuristic Fallback (100% offline & zero cost)
  if (req.type === 'summary' && req.resume) {
    void logWebUsage('web_ai_enhance', { type: req.type, source: 'heuristic-engine' }, 'heuristic');
    return {
      success: true,
      improvedText: generateSummaryDraft(req.resume),
      source: 'heuristic-engine',
      provider: 'heuristic',
      message: 'Enhanced using Resume Brain on-device heuristic engine.',
    };
  }

  void logWebUsage('web_ai_enhance', { type: req.type, source: 'heuristic-engine' }, 'heuristic');
  return {
    success: true,
    improvedText: enhanceBulletPoint(req.text),
    source: 'heuristic-engine',
    provider: 'heuristic',
    message: 'Enhanced with recruiter power verbs and quantified impact structure.',
  };
}

/**
 * AI-Powered Semantic Resume Parser.
 * Uses Supabase AI proxy (and optional Cloudflare Worker fallback) to extract structured resume data.
 * Automatically falls back to precision coordinate layout engine if offline or gateway unavailable.
 */
export async function parseResumeWithAI(rawText: string): Promise<Resume> {
  if (navigator.onLine && PRIMARY_AI_URL && !PRIMARY_AI_URL.includes('placeholder')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const res = await fetch(PRIMARY_AI_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: buildParseResumePrompt(rawText),
          taskType: 'parse_resume',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.parsedResume) {
          return mapAiParsedToResume(data.parsedResume);
        }
        if (data.fullName || data.experiences || data.educationList || data.skills) {
          return mapAiParsedToResume(data);
        }
        if (typeof data.outputText === 'string') {
          const cleaned = data.outputText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          const parsed = JSON.parse(cleaned);
          return mapAiParsedToResume(parsed);
        }
      }
    } catch {
      // Gateway unavailable, times out, or not yet deployed; fall through
    }
  }

  if (navigator.onLine && WORKER_FALLBACK_URL) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(`${WORKER_FALLBACK_URL.replace(/\/$/, '')}/api/enhance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'parse_resume',
          text: rawText,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.parsedResume) {
          return mapAiParsedToResume(data.parsedResume);
        }
      }
    } catch {
      // Fall through to on-device parser
    }
  }

  // Instant Shield 3 Fallback: Precision layout & section segmentation parser
  return parseResumeText(rawText);
}

/**
 * Converts raw JSON output from AI LLM into fully validated Resume object with typed IDs.
 */
function mapAiParsedToResume(ai: any): Resume {
  const ts = Date.now();

  const fullName = ai.fullName || 'Candidate Name';
  const jobTitle = ai.jobTitle || 'Software Engineer';
  const email = ai.email || 'contact@example.com';
  const phone = ai.phone || '';
  const location = ai.location || 'India';
  const website = ai.website || '';

  const socialLinks: SocialLink[] = Array.isArray(ai.socialLinks)
    ? ai.socialLinks.map((l: any, i: number) => ({
        id: `link_${ts}_${i}`,
        platform: l.platform || 'Link',
        url: l.url || '',
      }))
    : [];

  const summaryText = typeof ai.summary === 'string' ? ai.summary.trim() : '';

  // Parse Education
  const educationList: Education[] = Array.isArray(ai.educationList)
    ? ai.educationList.map((edu: any, i: number) => ({
        id: `edu_${ts}_${i}`,
        institution: edu.institution || 'University',
        degree: edu.degree || 'Bachelor of Technology',
        fieldOfStudy: edu.fieldOfStudy || '',
        location: edu.location || location,
        startDate: edu.startDate || '',
        endDate: edu.endDate || '',
        gpa: edu.gpa || '',
      }))
    : [];

  // Parse Projects
  const projects: Project[] = Array.isArray(ai.projects)
    ? ai.projects.map((p: any, i: number) => {
        const bullets = Array.isArray(p.bullets)
          ? p.bullets.map((b: string) => `• ${b.replace(/^[•\-\*]\s*/, '')}`).join('\n')
          : typeof p.description === 'string'
          ? p.description
          : '';

        return {
          id: `proj_${ts}_${i}`,
          name: p.name || `Project ${i + 1}`,
          role: p.role || 'Developer',
          technologies: p.technologies || '',
          link: p.link || '',
          description: bullets,
        };
      })
    : [];

  // Parse Experience (Guaranteed never to convert projects into experiences)
  const experiences: Experience[] = Array.isArray(ai.experiences)
    ? ai.experiences.map((exp: any, i: number) => {
        const bullets = Array.isArray(exp.bullets)
          ? exp.bullets.map((b: string) => `• ${b.replace(/^[•\-\*]\s*/, '')}`).join('\n')
          : typeof exp.description === 'string'
          ? exp.description
          : '';

        return {
          id: `exp_${ts}_${i}`,
          company: exp.company || 'Company',
          position: exp.position || 'Software Engineer',
          location: exp.location || location,
          startDate: exp.startDate || '2023',
          endDate: exp.endDate || 'Present',
          isCurrent: exp.isCurrent ?? true,
          description: bullets,
        };
      })
    : [];

  // Parse Skills
  const skills: Skill[] = Array.isArray(ai.skills)
    ? ai.skills.map((s: any, i: number) => ({
        id: `sk_${ts}_${i}`,
        name: typeof s === 'string' ? s : s.name || '',
        level: 'Advanced',
        category: typeof s === 'object' && s.category ? s.category : 'Technical',
      }))
    : [];

  // Parse Custom Sections (e.g. Engineering Strengths)
  const customSections: CustomSection[] = Array.isArray(ai.customSections)
    ? ai.customSections.map((sec: any, i: number) => ({
        id: `cs_${ts}_${i}`,
        title: sec.title || 'Key Highlights',
        items: Array.isArray(sec.items) ? sec.items : [],
      }))
    : [];

  return {
    schemaVersion: CURRENT_RESUME_SCHEMA_VERSION,
    id: `parsed_ai_${ts}`,
    title: `${fullName} - Resume`,
    templateId: 'modern_classic',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    personalInfo: {
      fullName,
      jobTitle,
      email,
      phone,
      location,
      website,
    },
    summary: { summaryText },
    experiences,
    educationList,
    projects,
    skills,
    certifications: [],
    languages: [{ id: 'lang_1', name: 'English', proficiency: 'Fluent' }],
    customSections,
    socialLinks,
  };
}
