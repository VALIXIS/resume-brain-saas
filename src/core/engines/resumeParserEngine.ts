import {
  Resume,
  Experience,
  Education,
  Project,
  Skill,
  Certification,
  Language,
  SocialLink,
  CustomSection,
} from '../types/resume';
import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker to use unpkg worker
if (typeof window !== 'undefined' && 'Worker' in window) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

interface TextItemWithPos {
  str: string;
  x: number;
  y: number;
  width: number;
  hasEOL?: boolean;
}

/**
 * Normalizes ligatures, strips PDF icon-font Private Use Area glyphs, control chars,
 * replacement characters, and standardizes bullet symbols.
 */
export function sanitizeExtractedText(input: string): string {
  return (
    input
      // Common PDF ligatures
      .replace(/\uFB00/g, 'ff')
      .replace(/\uFB01/g, 'fi')
      .replace(/\uFB02/g, 'fl')
      .replace(/\uFB03/g, 'ffi')
      .replace(/\uFB04/g, 'ffl')
      // Normalize non-breaking spaces and zero-width characters
      .replace(/\u00A0/g, ' ')
      .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
      // Normalize common bullet/arrow symbols (including Wingdings/Symbol PUA bullets) to standard bullet
      .replace(/[\uF0B7\uF0A7\uF0D8\uF0FC\u2022\u2023\u25E6\u2043\u2219\u25AA\u25AB\u25CF\u25CB\u25C6\u25C7\u27A2\u2794\u2713\u2714\u25B8\u25BA]/g, '•')
      // Remove remaining Private Use Area glyphs (FontAwesome/MaterialIcons/etc.), replacement chars, and control chars
      .replace(/[\uE000-\uF8FF\uFFFD]/g, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      // Normalize smart quotes and dashes
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2013/g, '–')
      .replace(/\u2014/g, '—')
  );
}

export interface PdfExtractionProgress {
  page: number;
  totalPages: number;
  stage: string;
}

/**
 * Extracts plain text from an uploaded PDF file with 2D coordinate layout reconstruction.
 * Handles multi-page PDFs cleanly, strips repeated page-number footers, and emits step-by-step progress.
 */
export async function extractTextFromPdf(
  file: File,
  onProgress?: (progress: PdfExtractionProgress) => void,
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  onProgress?.({ page: 0, totalPages: 1, stage: 'Loading PDF document layers...' });
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  let fullText = '';

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.({
      page: i,
      totalPages,
      stage: `Extracting layout & text (Page ${i} of ${totalPages})...`,
    });

    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();

    const items: TextItemWithPos[] = [];
    for (const raw of textContent.items as any[]) {
      const cleaned = sanitizeExtractedText(raw.str || '');
      if (!cleaned.trim()) continue;
      items.push({
        str: cleaned,
        x: raw.transform ? raw.transform[4] : 0,
        y: raw.transform ? raw.transform[5] : 0,
        width: typeof raw.width === 'number' ? raw.width : 0,
        hasEOL: raw.hasEOL || false,
      });
    }

    // Group items into horizontal lines where Y differs by <= 4.5px
    const lineBuckets: { y: number; items: TextItemWithPos[] }[] = [];
    for (const item of items) {
      let bucket = lineBuckets.find((b) => Math.abs(b.y - item.y) <= 4.5);
      if (!bucket) {
        bucket = { y: item.y, items: [] };
        lineBuckets.push(bucket);
      }
      bucket.items.push(item);
    }

    // Sort lines from top of page (high Y) to bottom of page (low Y)
    lineBuckets.sort((a, b) => b.y - a.y);

    const pageLines: string[] = [];
    for (const bucket of lineBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      let lineStr = '';
      let prevEndX: number | null = null;

      for (const it of bucket.items) {
        const part = it.str;
        if (prevEndX !== null) {
          const gap = it.x - prevEndX;
          if (gap > 1.5 && !lineStr.endsWith(' ') && !part.startsWith(' ')) {
            lineStr += ' ';
          }
        }
        lineStr += part;
        prevEndX = it.x + it.width;
      }

      const normalizedLine = lineStr.replace(/\s+/g, ' ').trim();
      if (!normalizedLine) continue;

      // Skip standalone page number footers like "Page 1 of 2", "1 / 2", "- 2 -"
      if (/^(page\s+\d+(\s+of\s+\d+)?|\d+\s*\/\s*\d+|-?\s*\d+\s*-?)$/i.test(normalizedLine)) {
        continue;
      }
      pageLines.push(normalizedLine);
    }

    if (pageLines.length > 0) {
      fullText += pageLines.join('\n') + '\n';
    }
  }

  return fullText;
}

type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'strengths';

function matchSectionHeader(line: string): SectionKey | null {
  const normalized = line
    .toUpperCase()
    .replace(/[^A-Z\s&/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized || normalized.length > 45) return null;

  if (/^(PROFESSIONAL SUMMARY|EXECUTIVE SUMMARY|PROFESSIONAL PROFILE|PROFILE|SUMMARY|OBJECTIVE|CAREER OBJECTIVE|ABOUT ME|ABOUT)$/.test(normalized)) {
    return 'summary';
  }
  if (/^(WORK EXPERIENCE|PROFESSIONAL EXPERIENCE|EXPERIENCE|EMPLOYMENT HISTORY|EMPLOYMENT|CAREER HISTORY|INTERNSHIPS|INTERNSHIP EXPERIENCE)$/.test(normalized)) {
    return 'experience';
  }
  if (/^(EDUCATION|ACADEMICS|ACADEMIC BACKGROUND|EDUCATIONAL QUALIFICATIONS|QUALIFICATIONS)$/.test(normalized)) {
    return 'education';
  }
  if (/^(TECHNICAL SKILLS|CORE SKILLS|SKILLS|CORE COMPETENCIES|COMPETENCIES|TECHNOLOGIES|TECH STACK|SKILLS & TOOLS)$/.test(normalized)) {
    return 'skills';
  }
  if (/^(SELECTED PROJECTS|KEY PROJECTS|PROJECTS|PERSONAL PROJECTS|ACADEMIC PROJECTS|OPEN SOURCE PROJECTS)$/.test(normalized)) {
    return 'projects';
  }
  if (/^(CERTIFICATIONS|CERTIFICATES|LICENSES|CERTIFICATIONS & LICENSES|LICENSES & CERTIFICATIONS|AWARDS & CERTIFICATIONS)$/.test(normalized)) {
    return 'certifications';
  }
  if (/^(LANGUAGES|LANGUAGES KNOWN|SPOKEN LANGUAGES)$/.test(normalized)) {
    return 'languages';
  }
  if (/^(ENGINEERING STRENGTHS|STRENGTHS|KEY HIGHLIGHTS|HIGHLIGHTS)$/.test(normalized)) {
    return 'strengths';
  }
  return null;
}

const DATE_RANGE_REGEX = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2})\s*(?:[-–—to]+)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2}|Present|Current|Now)\b/i;

/**
 * Clean, zero-overhead Layout & Section Segmentation Parser.
 * Extracts structured resume data without injecting hardcoded personal details or symbol artifacts.
 */
export function parseResumeText(rawText: string): Resume {
  const sanitized = sanitizeExtractedText(rawText);
  const lines = sanitized
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/•\s*/g, '• ')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((l) => l.length > 0);

  const cleanText = lines.join('\n');
  const ts = Date.now();

  // 1. Identify section boundaries first so header parsing stops before the first section
  const sectionIndices: { name: SectionKey; idx: number }[] = [];
  lines.forEach((l, idx) => {
    const matched = matchSectionHeader(l);
    if (matched) {
      sectionIndices.push({ name: matched, idx });
    }
  });
  sectionIndices.sort((a, b) => a.idx - b.idx);

  const firstSectionIdx = sectionIndices.length > 0 ? sectionIndices[0].idx : Math.min(lines.length, 6);
  const headerLines = lines.slice(0, firstSectionIdx);

  // 2. Contact Details from header/full text
  const emailMatch = cleanText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
  const email = emailMatch ? emailMatch[1].trim() : '';

  let phone = '';
  const phoneMatch = cleanText.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b|\+?\d{1,3}[-.\s]?\d{4,5}[-.\s]?\d{5,6}\b/);
  if (phoneMatch) {
    const digits = phoneMatch[0].replace(/[^\d]/g, '');
    if (digits.length >= 10 && digits.length <= 15) {
      phone = phoneMatch[0].trim();
    }
  }

  // Extract Social Links & Website directly from text
  const socialLinks: SocialLink[] = [];
  const linkedInMatch = cleanText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?/i);
  if (linkedInMatch) {
    const url = linkedInMatch[0].startsWith('http') ? linkedInMatch[0] : `https://${linkedInMatch[0]}`;
    socialLinks.push({ id: `link_${ts}_1`, platform: 'LinkedIn', url });
  }

  const gitHubMatch = cleanText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+\/?/i);
  if (gitHubMatch) {
    const url = gitHubMatch[0].startsWith('http') ? gitHubMatch[0] : `https://${gitHubMatch[0]}`;
    socialLinks.push({ id: `link_${ts}_2`, platform: 'GitHub', url });
  }

  let website = '';
  const urlMatches = cleanText.match(/https?:\/\/[^\s,|]+/gi) || [];
  for (const u of urlMatches) {
    if (!/linkedin\.com|github\.com/i.test(u)) {
      website = u.replace(/[.,;)]+$/, '');
      break;
    }
  }

  // Name & Job Title from headerLines
  let fullName = '';
  let jobTitle = '';
  let location = '';

  const nonContactHeaderLines = headerLines.filter(
    (l) => !l.includes('@') && !/^https?:\/\//i.test(l) && !/^\+?\d[\d\s\-().]{7,}$/.test(l)
  );

  if (nonContactHeaderLines.length > 0) {
    let rawName = nonContactHeaderLines[0].split('|')[0].trim();
    if (rawName === rawName.toUpperCase() && rawName.length > 3) {
      rawName = rawName
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
    fullName = rawName;
  }

  if (nonContactHeaderLines.length > 1) {
    const second = nonContactHeaderLines[1];
    if (!second.includes('@') && !/linkedin\.com|github\.com/i.test(second)) {
      jobTitle = second.split('|')[0].trim();
    }
  }

  // Location extraction (City, ST or City, Country)
  const headerJoined = headerLines.join(' | ');
  const cityStateMatch = headerJoined.match(/\b([A-Z][a-zA-Z\s]{1,20},\s*(?:[A-Z]{2}|India|USA|UK|Canada|Germany|Australia))\b/);
  if (cityStateMatch) {
    location = cityStateMatch[1].trim();
  }

  const getSectionLines = (name: SectionKey): string[] => {
    const target = sectionIndices.find((s) => s.name === name);
    if (!target) return [];
    const next = sectionIndices.find((s) => s.idx > target.idx);
    return lines.slice(target.idx + 1, next ? next.idx : lines.length);
  };

  // 3. Parse Summary
  const summaryText = getSectionLines('summary').join(' ').trim();

  // 4. Parse Experience
  const experiences: Experience[] = [];
  const expLines = getSectionLines('experience');
  if (expLines.length > 0) {
    let current: Experience | null = null;
    const bullets: string[] = [];

    const flushCurrent = () => {
      if (current) {
        current.description = bullets.map((b) => `• ${b}`).join('\n');
        experiences.push(current);
        bullets.length = 0;
      }
    };

    for (const line of expLines) {
      const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*');
      const dateMatch = !isBullet ? line.match(DATE_RANGE_REGEX) : null;

      if (dateMatch || (!isBullet && line.includes('|') && bullets.length > 0)) {
        flushCurrent();
        const withoutDate = dateMatch ? line.replace(dateMatch[0], '').replace(/[|•–—]+$/, '').trim() : line;
        const parts = withoutDate.split(/\s*[|–—]\s*|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
        current = {
          id: `exp_${ts}_${experiences.length}`,
          position: parts[0] || withoutDate || 'Role',
          company: parts[1] || '',
          location: parts[2] || location,
          startDate: dateMatch ? dateMatch[1].trim() : '',
          endDate: dateMatch ? dateMatch[2].trim() : '',
          isCurrent: dateMatch ? /present|current|now/i.test(dateMatch[2]) : false,
          description: '',
        };
      } else if (!current && !isBullet) {
        const parts = line.split(/\s*[|–—]\s*|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
        current = {
          id: `exp_${ts}_${experiences.length}`,
          position: parts[0] || line,
          company: parts[1] || '',
          location: parts[2] || location,
          startDate: '',
          endDate: '',
          isCurrent: false,
          description: '',
        };
      } else if (isBullet) {
        const cleanBullet = line.replace(/^[•\-\*]\s*/, '').trim();
        if (cleanBullet) {
          if (!current) {
            current = {
              id: `exp_${ts}_${experiences.length}`,
              position: 'Experience',
              company: '',
              location,
              startDate: '',
              endDate: '',
              isCurrent: false,
              description: '',
            };
          }
          bullets.push(cleanBullet);
        }
      } else if (current) {
        // If company or dates weren't on the first line, check second line before bullets
        if (bullets.length === 0 && !current.company) {
          current.company = line;
        } else if (bullets.length > 0) {
          bullets[bullets.length - 1] = `${bullets[bullets.length - 1]} ${line}`.replace(/\s+/g, ' ').trim();
        }
      }
    }
    flushCurrent();
  }

  // 5. Parse Education
  const eduLines = getSectionLines('education');
  const educationList: Education[] = [];
  for (const line of eduLines) {
    const clean = line.replace(/^[•\-\*]\s*/, '').trim();
    if (!clean) continue;

    const yearMatch = clean.match(/\b((?:19|20)\d{2}(?:\s*[-–—]\s*(?:(?:19|20)\d{2}|Present))?)\b/i);
    const stripped = yearMatch ? clean.replace(yearMatch[0], '').replace(/[,\s|]+$/, '').trim() : clean;
    const parts = stripped.split(/\s*[|,]\s*/).map((p) => p.trim()).filter(Boolean);

    if (parts.length >= 2) {
      educationList.push({
        id: `edu_${ts}_${educationList.length}`,
        degree: parts[0],
        institution: parts[1],
        fieldOfStudy: parts[2] && !/year|semester|gpa/i.test(parts[2]) ? parts[2] : '',
        location: '',
        startDate: '',
        endDate: yearMatch ? yearMatch[1].trim() : '',
        gpa: '',
      });
    } else if (educationList.length > 0 && yearMatch && !educationList[educationList.length - 1].endDate) {
      educationList[educationList.length - 1].endDate = yearMatch[1].trim();
    } else {
      educationList.push({
        id: `edu_${ts}_${educationList.length}`,
        institution: parts[0] || clean,
        degree: '',
        fieldOfStudy: '',
        location: '',
        startDate: '',
        endDate: yearMatch ? yearMatch[1].trim() : '',
        gpa: '',
      });
    }
  }

  // 6. Parse Technical Skills
  const skillsLines = getSectionLines('skills');
  const skills: Skill[] = [];
  for (const line of skillsLines) {
    const colonIdx = line.indexOf(':');
    let category = 'Technical';
    let skillsStr = line;
    if (colonIdx !== -1 && colonIdx < 30) {
      category = line.substring(0, colonIdx).trim();
      skillsStr = line.substring(colonIdx + 1).trim();
    }

    const items = skillsStr
      .split(/[,•|;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 45);

    for (const item of items) {
      if (!skills.some((sk) => sk.name.toLowerCase() === item.toLowerCase())) {
        skills.push({
          id: `sk_${ts}_${skills.length}`,
          name: item,
          level: 'Advanced',
          category,
        });
      }
    }
  }

  // 7. Parse Projects
  const projectLines = getSectionLines('projects');
  const projects: Project[] = [];
  if (projectLines.length > 0) {
    let currentProj: { name: string; role: string; tech: string; bullets: string[] } | null = null;

    const flushProj = () => {
      if (currentProj) {
        projects.push({
          id: `proj_${ts}_${projects.length}`,
          name: currentProj.name,
          role: currentProj.role,
          description: currentProj.bullets.map((b) => `• ${b}`).join('\n'),
          technologies: currentProj.tech,
          link: '',
        });
        currentProj = null;
      }
    };

    for (const line of projectLines) {
      const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*');
      const hasSeparator = !isBullet && (line.includes('—') || line.includes('–') || line.includes('|'));

      if (hasSeparator || (!isBullet && !currentProj)) {
        flushProj();
        const pipeParts = line.split('|').map((s) => s.trim());
        const titleAndRole = pipeParts[0] || line;
        const techPart = pipeParts.slice(1).join(', ').trim();

        let projName = titleAndRole;
        let projRole = '';
        if (titleAndRole.includes('—')) {
          const parts = titleAndRole.split('—').map((s) => s.trim());
          projName = parts[0] || titleAndRole;
          projRole = parts.slice(1).join(' — ').trim();
        } else if (titleAndRole.includes('–')) {
          const parts = titleAndRole.split('–').map((s) => s.trim());
          projName = parts[0] || titleAndRole;
          projRole = parts.slice(1).join(' – ').trim();
        }

        currentProj = { name: projName, role: projRole, tech: techPart, bullets: [] };
      } else if (isBullet && currentProj) {
        const cleanBullet = line.replace(/^[•\-\*]\s*/, '').trim();
        if (cleanBullet) currentProj.bullets.push(cleanBullet);
      } else if (currentProj && currentProj.bullets.length > 0) {
        const lastIdx = currentProj.bullets.length - 1;
        currentProj.bullets[lastIdx] = `${currentProj.bullets[lastIdx]} ${line}`.replace(/\s+/g, ' ').trim();
      }
    }
    flushProj();
  }

  // 8. Parse Certifications
  const certLines = getSectionLines('certifications');
  const certifications: Certification[] = [];
  for (const line of certLines) {
    const clean = line.replace(/^[•\-\*]\s*/, '').trim();
    if (!clean) continue;
    const parts = clean.split(/\s*[|–—-]\s*/).map((p) => p.trim()).filter(Boolean);
    certifications.push({
      id: `cert_${ts}_${certifications.length}`,
      name: parts[0] || clean,
      issuingOrganization: parts[1] || '',
      issueDate: parts[2] || '',
      expiryDate: '',
      credentialId: '',
      credentialUrl: '',
    });
  }

  // 9. Parse Languages
  const langLines = getSectionLines('languages');
  const languages: Language[] = [];
  if (langLines.length > 0) {
    const entries = langLines
      .join(', ')
      .split(/[,•|;]+/)
      .map((s) => s.replace(/^[•\-\*]\s*/, '').trim())
      .filter(Boolean);

    for (const entry of entries) {
      const match = entry.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (match) {
        languages.push({
          id: `lang_${ts}_${languages.length}`,
          name: match[1].trim(),
          proficiency: match[2].trim(),
        });
      } else {
        languages.push({
          id: `lang_${ts}_${languages.length}`,
          name: entry,
          proficiency: 'Professional',
        });
      }
    }
  }

  // 10. Parse Strengths / Custom Sections
  const customSections: CustomSection[] = [];
  const strengthsLines = getSectionLines('strengths');
  if (strengthsLines.length > 0) {
    const items: string[] = [];
    for (const l of strengthsLines) {
      const isBullet = l.startsWith('•') || l.startsWith('-') || l.startsWith('*');
      const clean = l.replace(/^[•\-\*]\s*/, '').trim();
      if (!clean) continue;
      if (isBullet || items.length === 0) {
        items.push(clean);
      } else {
        items[items.length - 1] = `${items[items.length - 1]} ${clean}`.replace(/\s+/g, ' ').trim();
      }
    }
    if (items.length > 0) {
      customSections.push({
        id: `cs_${ts}_1`,
        title: 'Engineering Strengths',
        items,
      });
    }
  }

  return {
    id: `parsed_resume_${ts}`,
    title: fullName ? `${fullName} - Resume` : 'Uploaded Resume',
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
    certifications,
    languages: languages.length > 0 ? languages : [{ id: `lang_${ts}_0`, name: 'English', proficiency: 'Fluent' }],
    customSections,
    socialLinks,
  };
}
