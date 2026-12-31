export interface ValidationResult {
  valid: boolean;
  error: string | null;
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s().-]+$/;

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

/**
 * Validates an optional email field. Empty values are treated as valid
 * (completeness is scored separately by ATS Radar).
 */
export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) return { valid: true, error: null };
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address (e.g. name@domain.com).' };
  }
  return { valid: true, error: null };
}

/**
 * Validates an optional phone number (7–15 digits with standard separators).
 */
export function validatePhone(phone: string): ValidationResult {
  const trimmed = phone.trim();
  if (!trimmed) return { valid: true, error: null };
  if (!PHONE_ALLOWED_CHARS_REGEX.test(trimmed)) {
    return { valid: false, error: 'Phone number may only contain digits, +, spaces, dashes, or parentheses.' };
  }
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return { valid: false, error: 'Phone number must contain between 7 and 15 digits.' };
  }
  return { valid: true, error: null };
}

/**
 * Validates an optional website/portfolio/project URL.
 * Rejects dangerous schemes (javascript:, data:) and malformed hostnames.
 */
export function validateUrl(url: string): ValidationResult {
  const trimmed = url.trim();
  if (!trimmed) return { valid: true, error: null };
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URL cannot contain spaces.' };
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return { valid: false, error: 'Unsupported URL scheme.' };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'Enter a valid URL (e.g. https://portfolio.dev).' };
    }
    return { valid: true, error: null };
  } catch {
    return { valid: false, error: 'Enter a valid URL (e.g. https://portfolio.dev).' };
  }
}

/**
 * Parses common resume date formats (`YYYY`, `YYYY-MM`, `MM/YYYY`, `MMM YYYY`)
 * into a comparable `YYYYMM` integer, or `null` if unparseable/descriptive.
 */
export function parseFlexibleDate(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^(present|current|now|ongoing)$/i.test(trimmed)) {
    const now = new Date();
    return now.getFullYear() * 100 + (now.getMonth() + 1);
  }

  // YYYY
  const yearOnly = /^(\d{4})$/.exec(trimmed);
  if (yearOnly) {
    const y = Number(yearOnly[1]);
    return y >= 1950 && y <= 2100 ? y * 100 + 1 : null;
  }

  // YYYY-MM or YYYY/MM
  const isoMonth = /^(\d{4})[-/](\d{1,2})$/.exec(trimmed);
  if (isoMonth) {
    const y = Number(isoMonth[1]);
    const m = Number(isoMonth[2]);
    if (y >= 1950 && y <= 2100 && m >= 1 && m <= 12) return y * 100 + m;
    return null;
  }

  // MM/YYYY or MM-YYYY
  const slashMonth = /^(\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (slashMonth) {
    const m = Number(slashMonth[1]);
    const y = Number(slashMonth[2]);
    if (y >= 1950 && y <= 2100 && m >= 1 && m <= 12) return y * 100 + m;
    return null;
  }

  // MMM YYYY or Month YYYY (e.g. "Jan 2022", "September 2024")
  const textMonth = /^([a-zA-Z]+)\s+(\d{4})$/.exec(trimmed);
  if (textMonth) {
    const m = MONTH_MAP[textMonth[1].toLowerCase()];
    const y = Number(textMonth[2]);
    if (m && y >= 1950 && y <= 2100) return y * 100 + m;
    return null;
  }

  return null;
}

/**
 * Validates that endDate is not earlier than startDate when both are parseable
 * and the role is not marked as current.
 */
export function validateDateRange(
  startDate: string,
  endDate: string,
  isCurrent = false,
): ValidationResult {
  if (isCurrent) return { valid: true, error: null };
  const start = parseFlexibleDate(startDate);
  const end = parseFlexibleDate(endDate);
  if (start === null || end === null) return { valid: true, error: null };
  if (end < start) {
    return { valid: false, error: 'End date cannot be earlier than start date.' };
  }
  return { valid: true, error: null };
}
