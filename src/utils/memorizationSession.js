export const MEM_SESSION_STORAGE_KEY = 'memGameMode_session';

/**
 * { v, selectedPackIds, reviewScope, studyAlgorithm?, hideImages, cardIds, currentIndex, savedAt? }
 */
export function readMemorizationSession() {
  try {
    const raw = localStorage.getItem(MEM_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.v !== 1) return null;
    if (!Array.isArray(data.selectedPackIds) || data.selectedPackIds.length === 0) return null;
    if (data.reviewScope !== 'all' && data.reviewScope !== 'notMemorized') return null;
    if (!Array.isArray(data.cardIds) || data.cardIds.length === 0) return null;
    if (typeof data.currentIndex !== 'number' || Number.isNaN(data.currentIndex)) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeMemorizationSession(payload) {
  const savedAt = Date.now();
  localStorage.setItem(
    MEM_SESSION_STORAGE_KEY,
    JSON.stringify({ v: 1, savedAt, ...payload })
  );
}

export function clearMemorizationSession() {
  try {
    localStorage.removeItem(MEM_SESSION_STORAGE_KEY);
  } catch { /* ignore */ }
}

export function getMemorizationSessionPreview() {
  const s = readMemorizationSession();
  if (!s) return null;
  const total = s.cardIds.length;
  const at = total === 0 ? 0 : Math.min(s.currentIndex + 1, total);
  return { at, total };
}
