import { Resume, JobMatchResult } from '../types/resume';

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', "aren't", 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', "can't", 'cannot', 'could',
  "couldn't", 'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down', 'during', 'each', 'few', 'for',
  'from', 'further', 'had', "hadn't", 'has', "hasn't", 'have', "haven't", 'having', 'he', "he'd", "he'll", "he's",
  'her', 'here', "here's", 'hers', 'herself', 'him', 'himself', 'his', 'how', "how's", 'i', "i'd", "i'll", "i'm",
  "i've", 'if', 'in', 'into', 'is', "isn't", 'it', "it's", 'its', 'itself', "let's", 'me', 'more', 'most', "mustn't",
  'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 'same', "shan't", 'she', "she'd", "she'll", "she's", 'should', "shouldn't",
  'so', 'some', 'such', 'than', 'that', "that's", 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  "there's", 'these', 'they', "they'd", "they'll", "they're", "they've", 'this', 'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'very', 'was', "wasn't", 'we', "we'd", "we'll", "we're", "we've", 'were', "weren't",
  'what', "what's", 'when', "when's", 'where', "where's", 'which', 'while', 'who', "who's", 'whom', 'why', "why's",
  'with', "won't", 'would', "wouldn't", 'you', "you'd", "you'll", "you're", "you've", 'your', 'yours', 'yourself',
  'yourselves', 'experience', 'work', 'working', 'ability', 'skills', 'responsibilities', 'requirements', 'required',
  'preferred', 'plus', 'including', 'candidate', 'role', 'team', 'company', 'join', 'years', 'strong', 'knowledge',
  'seeking', 'looking', 'hiring', 'need', 'needed', 'wanted', 'must', 'nice', 'bonus', 'position', 'opportunity',
  'remote', 'hybrid', 'onsite', 'full-time', 'part-time', 'apply', 'ideal', 'build', 'building',
]);

// High-signal compound multi-word phrases matched before unigram splitting (mirrors mobile n-gram matcher)
const COMPOUND_PHRASES = [
  'machine learning',
  'deep learning',
  'natural language processing',
  'computer vision',
  'artificial intelligence',
  'system design',
  'distributed systems',
  'cloud architecture',
  'microservices architecture',
  'rest api',
  'restful apis',
  'graphql api',
  'ci/cd',
  'ci cd',
  'react native',
  'next.js',
  'node.js',
  'tailwind css',
  'data engineering',
  'data science',
  'product management',
  'project management',
  'agile methodology',
  'test driven development',
  'unit testing',
  'integration testing',
  'sql database',
  'nosql database',
  'github actions',
  'google cloud',
  'amazon web services',
  'large language models',
  'prompt engineering',
  'retrieval augmented generation',
];

function normalizeForMatch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function extractTargetKeywords(jobDescription: string, limit = 30): string[] {
  const normalizedJob = normalizeForMatch(jobDescription);
  const foundBigrams = new Map<string, number>();

  // 1. Detect curated compound n-grams
  for (const phrase of COMPOUND_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = normalizedJob.match(new RegExp(`\\b${escaped}\\b`, 'g'));
    if (matches && matches.length > 0) {
      foundBigrams.set(phrase, matches.length * 3); // Boost compound phrases
    }
  }

  // 2. Detect recurring 2-word bigrams in the JD (appearing 2+ times)
  const rawTokens = (normalizedJob.match(/\b[a-z0-9\+\#\.\-]{2,}\b/g) || []).filter(
    (w) => !STOP_WORDS.has(w) && !/^\d+$/.test(w),
  );
  const bigramCounts: Record<string, number> = {};
  for (let i = 0; i < rawTokens.length - 1; i++) {
    const pair = `${rawTokens[i]} ${rawTokens[i + 1]}`;
    bigramCounts[pair] = (bigramCounts[pair] || 0) + 1;
  }
  for (const [pair, count] of Object.entries(bigramCounts)) {
    if (count >= 2 && !foundBigrams.has(pair)) {
      foundBigrams.set(pair, count * 2);
    }
  }

  // 3. Collect unigrams (skipping words already represented by a compound phrase if desired, or keeping high-freq)
  const unigramFreq: Record<string, number> = {};
  for (const w of rawTokens) {
    unigramFreq[w] = (unigramFreq[w] || 0) + 1;
  }

  const combinedScores = new Map<string, number>(foundBigrams);
  const coveredTokens = new Set<string>();
  for (const phrase of foundBigrams.keys()) {
    for (const part of phrase.split(/\s+/)) {
      coveredTokens.add(part);
    }
  }

  for (const [word, freq] of Object.entries(unigramFreq)) {
    if (!coveredTokens.has(word) && !combinedScores.has(word)) {
      combinedScores.set(word, freq);
    }
  }

  return Array.from(combinedScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([kw]) => kw);
}

export function matchJobDescription(resume: Resume, jobDescription: string): JobMatchResult {
  if (!jobDescription.trim()) {
    return {
      matchPercentage: 0,
      matchingKeywords: [],
      missingKeywords: [],
      recommendations: ['Paste a job description to calculate keyword match and ATS alignment.'],
    };
  }

  let resumeText = `${resume.personalInfo.fullName} ${resume.personalInfo.jobTitle} ${resume.summary.summaryText} `;
  for (const exp of resume.experiences) {
    resumeText += `${exp.company} ${exp.position} ${exp.description} `;
  }
  for (const skill of resume.skills) {
    resumeText += `${skill.name} `;
  }
  for (const proj of resume.projects) {
    resumeText += `${proj.name} ${proj.description} ${proj.technologies} `;
  }

  const normalizedResume = normalizeForMatch(resumeText);
  const resumeWords = new Set(
    (normalizedResume.match(/\b[a-z0-9\+\#\.\-]{2,}\b/g) || []).filter((w) => !STOP_WORDS.has(w)),
  );

  const targetKeywords = extractTargetKeywords(jobDescription, 30);

  const matching: string[] = [];
  const missing: string[] = [];

  for (const kw of targetKeywords) {
    const isCompound = kw.includes(' ');
    const matched = isCompound
      ? normalizedResume.includes(kw)
      : resumeWords.has(kw) || normalizedResume.includes(kw);

    if (matched) {
      matching.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const matchPercentage =
    targetKeywords.length > 0 ? Math.round((matching.length / targetKeywords.length) * 100) : 0;

  const recommendations: string[] = [];
  if (missing.length > 0) {
    recommendations.push(
      `Incorporate key target skills: ${missing.slice(0, 5).join(', ')} into your Skills or Experience bullet points.`,
    );
  }
  if (matchPercentage < 65) {
    recommendations.push(
      'Target match is currently below 65%. Tailor your summary and most recent experience to directly mirror the job requirements.',
    );
  } else {
    recommendations.push(
      'Strong keyword alignment! Your profile demonstrates high ATS relevance for this specific position.',
    );
  }

  return {
    matchPercentage,
    matchingKeywords: matching,
    missingKeywords: missing,
    recommendations,
  };
}
