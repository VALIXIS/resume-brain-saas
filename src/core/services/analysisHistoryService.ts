import { AtsResult } from '../types/resume';

export interface AtsHistoryEntry {
  timestamp: string;
  overallScore: number;
  grade: AtsResult['grade'];
}

const HISTORY_STORAGE_KEY = 'resumebrain_ats_history_v1';
const MAX_ENTRIES_PER_RESUME = 12;

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function readHistoryMap(): Record<string, AtsHistoryEntry[]> {
  const storage = safeStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, AtsHistoryEntry[]>) : {};
  } catch {
    return {};
  }
}

export function getAnalysisHistory(resumeId: string): AtsHistoryEntry[] {
  if (!resumeId) return [];
  const map = readHistoryMap();
  const list = map[resumeId];
  return Array.isArray(list) ? list : [];
}

/**
 * Records an ATS diagnostic snapshot for a resume, deduplicating identical
 * consecutive scores recorded within 30 seconds.
 */
export function recordAnalysisSnapshot(
  resumeId: string,
  atsResult: Pick<AtsResult, 'overallScore' | 'grade'>,
): AtsHistoryEntry[] {
  if (!resumeId) return [];
  const storage = safeStorage();
  const map = readHistoryMap();
  const existing = Array.isArray(map[resumeId]) ? [...map[resumeId]] : [];
  const now = new Date();
  const last = existing[existing.length - 1];

  if (last) {
    const lastMs = Date.parse(last.timestamp);
    const sameScore = last.overallScore === atsResult.overallScore;
    if (sameScore && Number.isFinite(lastMs) && now.getTime() - lastMs < 30_000) {
      return existing;
    }
    // Also avoid spamming identical score if nothing changed since last snapshot
    if (sameScore && existing.length >= 1) {
      return existing;
    }
  }

  existing.push({
    timestamp: now.toISOString(),
    overallScore: atsResult.overallScore,
    grade: atsResult.grade,
  });

  const trimmed = existing.slice(-MAX_ENTRIES_PER_RESUME);
  if (storage) {
    try {
      map[resumeId] = trimmed;
      storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore quota errors
    }
  }
  return trimmed;
}

export function getScoreTrendDelta(history: AtsHistoryEntry[]): number | null {
  if (history.length < 2) return null;
  const latest = history[history.length - 1];
  const prev = history[history.length - 2];
  return latest.overallScore - prev.overallScore;
}
