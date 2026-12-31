/**
 * Cloudflare Worker AI Gateway for Resume Brain SaaS
 * Securely calls Google Gemini 2026 models with automatic fallback,
 * strict origin enforcement, and IP-hashed daily rate limiting.
 */

const MAX_BODY_SIZE = 50000;
export const DAILY_RATE_LIMIT = 5;

const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

const memoryRateBuckets = new Map();

export function resetInMemoryRateLimits() {
  memoryRateBuckets.clear();
}

export async function hashClientIp(ip) {
  const bytes = new TextEncoder().encode(`rb-salt:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function checkDailyRateLimit(request, env = {}) {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const dayKey = new Date().toISOString().slice(0, 10);
  const ipHash = await hashClientIp(ip);
  const key = `rl:${dayKey}:${ipHash}`;
  const limit = Number(env.DAILY_RATE_LIMIT || DAILY_RATE_LIMIT);

  let currentCount = 0;
  if (env.RATE_LIMIT_KV && typeof env.RATE_LIMIT_KV.get === 'function') {
    const raw = await env.RATE_LIMIT_KV.get(key);
    currentCount = Number(raw || 0);
    if (currentCount >= limit) {
      return { allowed: false, remaining: 0, limit };
    }
    await env.RATE_LIMIT_KV.put(key, String(currentCount + 1), { expirationTtl: 86400 });
    return { allowed: true, remaining: Math.max(0, limit - (currentCount + 1)), limit };
  }

  currentCount = memoryRateBuckets.get(key) || 0;
  if (currentCount >= limit) {
    return { allowed: false, remaining: 0, limit };
  }
  memoryRateBuckets.set(key, currentCount + 1);
  return { allowed: true, remaining: Math.max(0, limit - (currentCount + 1)), limit };
}

const jsonResponse = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

async function callGeminiWithFallback(apiKey, prompt, generationConfig) {
  let lastStatus = 502;
  let lastError = 'Upstream AI provider error';

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig,
          }),
        },
      );

      if (!res.ok) {
        lastStatus = res.status;
        lastError = `Model ${model} returned HTTP ${res.status}`;
        continue;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
      if (text) {
        return { text, model };
      }
      lastError = `Model ${model} returned empty output`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  const error = new Error(lastError);
  error.status = lastStatus;
  throw error;
}

export default {
  async fetch(request, env = {}) {
    const origin = request.headers.get('Origin') || '';
    const allowed = env.ALLOWED_ORIGIN || 'https://resumebrain.valixis.tech';

    const isAllowedOrigin = origin === allowed || origin.startsWith('http://localhost:');

    const headers = {
      'Access-Control-Allow-Origin': isAllowedOrigin ? origin : allowed,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'Cache-Control': 'no-store',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (!isAllowedOrigin && origin) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, headers);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, headers);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: 'AI Gateway not configured' }, 503, headers);
    }

    const rate = await checkDailyRateLimit(request, env);
    headers['X-RateLimit-Limit'] = String(rate.limit);
    headers['X-RateLimit-Remaining'] = String(rate.remaining);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Daily AI limit reached (5/day). Falling back to offline engine.' },
        429,
        { ...headers, 'Retry-After': '86400' },
      );
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY_SIZE) {
        return jsonResponse({ error: 'Payload too large' }, 413, headers);
      }
      body = JSON.parse(raw);
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400, headers);
    }

    const { type, text, context } = body;
    if (!text || typeof text !== 'string') {
      return jsonResponse({ error: 'Missing text content' }, 400, headers);
    }

    // 1. Full Semantic Resume Parsing with automatic model fallback
    if (type === 'parse_resume') {
      const systemInstruction = `You are an elite ATS resume parser. Extract and structure the raw resume text into exact JSON strictly adhering to this schema:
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
      "isCurrent": boolean,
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
5. Return ONLY valid, parseable JSON matching the schema. No markdown quotes, no chatter.`;

      try {
        const { text: jsonText, model } = await callGeminiWithFallback(
          env.GEMINI_API_KEY,
          `${systemInstruction}\n\nRaw Resume Text:\n${text}`,
          {
            response_mime_type: 'application/json',
            maxOutputTokens: 3000,
            temperature: 0.1,
          },
        );
        const parsed = JSON.parse(jsonText);
        return jsonResponse({ parsedResume: parsed, model }, 200, headers);
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'AI resume parsing failed' },
          502,
          headers,
        );
      }
    }

    // 2. Focused Bullet / Summary Enhancements
    const systemInstruction =
      'You are an executive resume writer and ATS specialist. Enhance the provided resume text using strong recruiter action verbs, quantified business metrics (XYZ formula: Accomplished X by Y through Z), and concise phrasing. Return ONLY the enhanced bullet or summary text with NO introductory chatter or markdown quotes.';

    const prompt =
      type === 'summary'
        ? `Professional Title/Context: ${context || 'Senior Professional'}\nDraft Summary: ${text}\nRewrite this summary to be concise (3-4 sentences), impactful, and optimized for applicant tracking systems.`
        : `Role Context: ${context || 'General'}\nBullet Point: ${text}\nRewrite this into 1-2 quantified, high-impact resume bullet points starting with a strong power verb.`;

    try {
      const { text: outputText, model } = await callGeminiWithFallback(
        env.GEMINI_API_KEY,
        `${systemInstruction}\n\n${prompt}`,
        {
          maxOutputTokens: 500,
          temperature: 0.2,
        },
      );

      return jsonResponse({ improvedText: outputText, model }, 200, headers);
    } catch (err) {
      return jsonResponse(
        { error: err instanceof Error ? err.message : 'AI Gateway request failed' },
        502,
        headers,
      );
    }
  },
};
