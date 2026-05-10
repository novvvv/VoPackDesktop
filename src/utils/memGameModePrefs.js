/**
 * 암기 게임 모드 — 팩 선택 화면 설정 로컬 저장 (팩, 범위, 사진 표시)
 */
const PREFS_KEY = 'memGameMode_selectPrefs_v1';
const LEGACY_HIDE_KEY = 'memGameMode_hideImages';

export function readMemGameSelectPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    return {
      selectedPackIds: Array.isArray(data.selectedPackIds) ? data.selectedPackIds : [],
      reviewScope:
        data.reviewScope === 'all' || data.reviewScope === 'notMemorized'
          ? data.reviewScope
          : null,
      hideImages: typeof data.hideImages === 'boolean' ? data.hideImages : null,
      shuffleOrder: typeof data.shuffleOrder === 'boolean' ? data.shuffleOrder : null
    };
  } catch {
    return null;
  }
}

export function writeMemGameSelectPrefs({ selectedPackIds, reviewScope, hideImages, shuffleOrder }) {
  try {
    const payload = {
      selectedPackIds: Array.isArray(selectedPackIds) ? [...new Set(selectedPackIds)] : [],
      reviewScope: reviewScope === 'all' || reviewScope === 'notMemorized' ? reviewScope : null,
      hideImages: !!hideImages,
      shuffleOrder: shuffleOrder !== false
    };
    localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    localStorage.setItem(LEGACY_HIDE_KEY, payload.hideImages ? '1' : '0');
  } catch {
    /* ignore */
  }
}

/** 현재 덱/팩 목록에 존재하는 팩 id만 남김 */
export function filterValidPackIds(selectedPackIds, decks, packsByDeck) {
  const valid = new Set();
  (decks || []).forEach((deck) => {
    (packsByDeck[deck.id] || []).forEach((p) => valid.add(p.id));
  });
  if (!Array.isArray(selectedPackIds)) return [];
  const seen = new Set();
  const out = [];
  for (const id of selectedPackIds) {
    if (valid.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** 선택된 팩이 하나라도 속한 덱 id 집합 */
export function decksContainingSelectedPacks(selectedPackIds, decks, packsByDeck) {
  const set = new Set();
  const sel = new Set(selectedPackIds || []);
  (decks || []).forEach((deck) => {
    const packs = packsByDeck[deck.id] || [];
    if (packs.some((p) => sel.has(p.id))) set.add(deck.id);
  });
  return set;
}
