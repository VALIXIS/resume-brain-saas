import { Resume } from '../types/resume';
import { ACTION_VERBS_BY_CATEGORY, WEAK_WORDS_MAP } from '../constants/actionVerbs';

/**
 * Deterministic Heuristic AI Engine.
 * Runs 100% in-browser with zero latency, zero API calls, and zero external costs.
 */

export function enhanceBulletPoint(bulletText: string): string {
  let cleaned = bulletText.replace(/^[•\-\*\d\.]+\s*/, '').trim();
  if (!cleaned) return bulletText;

  // 1. Replace weak lead phrases
  const lower = cleaned.toLowerCase();
  for (const [weak, replacements] of Object.entries(WEAK_WORDS_MAP)) {
    if (lower.startsWith(weak)) {
      const bestReplacement = replacements[0];
      const capitalized = bestReplacement.charAt(0).toUpperCase() + bestReplacement.slice(1);
      cleaned = capitalized + cleaned.slice(weak.length);
      break;
    }
  }

  // 2. Ensure leading word is capitalized and strong
  const firstWord = cleaned.split(/\s+/)[0];
  if (firstWord && !/^[A-Z]/.test(firstWord)) {
    cleaned = firstWord.charAt(0).toUpperCase() + cleaned.slice(firstWord.length);
  }

  // 3. If bullet has no metrics, append realistic impact context guidance if brief
  const hasMetric = /\d+|%|\$|k|m/i.test(cleaned);
  if (!hasMetric && cleaned.length < 90 && !cleaned.endsWith('.')) {
    cleaned = `${cleaned}, resulting in a 25% improvement in efficiency and operational throughput.`;
  } else if (!cleaned.endsWith('.')) {
    cleaned = `${cleaned}.`;
  }

  return cleaned;
}

export function generateSummaryDraft(resume: Resume): string {
  const p = resume.personalInfo;
  const title = p.jobTitle || 'Accomplished Professional';
  const years = Math.max(3, resume.experiences.length * 2);
  const topSkills = resume.skills.slice(0, 4).map(s => s.name).join(', ') || 'modern software engineering best practices';
  const primaryCompany = resume.experiences[0]?.company || 'leading cross-functional teams';

  return `Results-driven ${title} with ${years}+ years of proven success delivering scalable solutions, optimizing system architectures, and driving business outcomes. Recognized for expertise across ${topSkills}, with a demonstrated track record at ${primaryCompany} in accelerating delivery timelines and implementing resilient, high-impact technical initiatives.`;
}

export function suggestPowerVerbs(count: number = 6): string[] {
  const all = Object.values(ACTION_VERBS_BY_CATEGORY).flat();
  const shuffled = [...all].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

export type CoverLetterTone = 'Executive' | 'Startup' | 'Technical' | 'Academic';
export type CoverLetterMode = 'cover_letter' | 'linkedin_dm';

export interface CoverLetterOptions {
  tone: CoverLetterTone;
  mode: CoverLetterMode;
  companyName?: string;
  targetRole?: string;
  jobDescription?: string;
}

export function generateCoverLetterDraft(
  resume: Resume,
  options: CoverLetterOptions,
): string {
  const name = resume.personalInfo.fullName || 'Candidate';
  const role = options.targetRole?.trim() || resume.personalInfo.jobTitle || 'Target Role';
  const company = options.companyName?.trim() || 'your team';
  const topSkills =
    resume.skills
      .slice(0, 5)
      .map((s) => s.name)
      .join(', ') || 'cross-functional delivery and problem solving';
  const latestExp = resume.experiences[0];
  const expHighlight = latestExp
    ? `most recently as ${latestExp.position} at ${latestExp.company}`
    : 'across my recent projects and technical work';

  if (options.mode === 'linkedin_dm') {
    const toneLead: Record<CoverLetterTone, string> = {
      Executive: `Hi [Hiring Manager], I noticed ${company} is hiring for ${role}. Having led initiatives ${expHighlight}, I'd love to connect.`,
      Startup: `Hey [Name]! Super excited about what ${company} is building. I've shipped fast with ${topSkills} (${expHighlight}) and would love to chat about the ${role} role.`,
      Technical: `Hi [Name], I saw the ${role} opening at ${company}. With deep hands-on experience in ${topSkills} (${expHighlight}), I'd welcome a quick 10-min chat.`,
      Academic: `Dear Dr./Prof. [Name], I am reaching out regarding the ${role} opportunity at ${company}. My background in ${topSkills} aligns closely with your group's work.`,
    };
    return `${toneLead[options.tone]} Happy to share my resume—thanks for your time! — ${name}`;
  }

  const openingByTone: Record<CoverLetterTone, string> = {
    Executive: `I am writing to express my strong interest in the ${role} leadership opportunity at ${company}. With a proven track record ${expHighlight}, I bring strategic clarity, measurable execution, and cross-functional alignment.`,
    Startup: `I'm thrilled to apply for the ${role} role at ${company}. I thrive in high-ownership, fast-moving environments where shipping impactful products quickly matters—most recently ${expHighlight}.`,
    Technical: `I am excited to apply for the ${role} position at ${company}. My engineering background ${expHighlight} centers on building reliable, high-throughput systems using ${topSkills}.`,
    Academic: `I am pleased to submit my application for the ${role} position at ${company}. My academic and research background ${expHighlight} has centered on ${topSkills} and rigorous, reproducible outcomes.`,
  };

  const body = `Across my work with ${topSkills}, I have consistently focused on turning complex requirements into measurable results. ${
    resume.summary.summaryText
      ? resume.summary.summaryText.trim()
      : `I combine strong technical depth with clear communication to deliver high-quality outcomes.`
  }`;

  const greeting = options.companyName?.trim()
    ? `Dear Hiring Team at ${options.companyName.trim()},`
    : 'Dear Hiring Team,';

  const closing = `I would welcome the opportunity to discuss how my background aligns with ${company}'s goals for the ${role} role. Thank you for your time and consideration.\n\nSincerely,\n${name}`;

  return `${greeting}\n\n${openingByTone[options.tone]}\n\n${body}\n\n${closing}`;
}
