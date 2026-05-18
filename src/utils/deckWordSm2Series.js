import { easeFactorToMastery100 } from './sm2Due';

const MAX_SERIES_DAYS = 800;
/** 해당 날까지 SM2 복습 기록이 없을 때 부여하는 기본 암기율(0~100%, 미복습 반영용) */
const NEW_WORD_SCORE = 12;

function ymdLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function ymdFromIso(val) {
  if (val == null || val === '') return null;
  const s = String(val).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s;
}

function parseYMDLocal(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function minYmd(a, b) {
  return a <= b ? a : b;
}

function maxYmd(a, b) {
  return a >= b ? a : b;
}

function enumerateDaysInclusive(startStr, endStr) {
  const out = [];
  let cur = parseYMDLocal(startStr);
  const end = parseYMDLocal(endStr);
  if (cur > end) return out;
  while (cur <= end) {
    out.push(ymdLocal(cur));
    cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
  }
  return out;
}

/**
 * 덱 내 단어 카드 기준, 날짜별 평균 암기율(0~100%, 100%에 가까울수록 완전 암기에 가깝다는 뜻).
 * 복습 기록은 last_reviewed_at만 있으므로 과거는 «그날까지 복습됨 여부 + 현재 ease» 근사.
 */
export function buildDeckWordSm2MasteryDailySeries(wordCards) {
  const words = (wordCards || []).filter((c) => c && c.card_type === 'word');
  const now = new Date();
  const today = ymdLocal(now);
  const yesterday = ymdLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));

  if (words.length === 0) {
    return { dailyEntries: [], wordCount: 0 };
  }

  let firstCreated = today;
  for (const c of words) {
    const cd = ymdFromIso(c.created_at);
    if (cd && cd < firstCreated) firstCreated = cd;
  }

  let rangeStart = minYmd(firstCreated, yesterday);
  let rangeEnd = maxYmd(today, firstCreated);

  let days = enumerateDaysInclusive(rangeStart, rangeEnd);
  if (days.length > MAX_SERIES_DAYS) {
    days = days.slice(-MAX_SERIES_DAYS);
  }

  const dailyEntries = days.map((day) => {
    let sumAll = 0;
    let nAll = 0;

    for (const c of words) {
      const created = ymdFromIso(c.created_at) || day;
      if (created > day) continue;
      nAll += 1;
      const lastRev = ymdFromIso(c.last_reviewed_at);
      if (!lastRev || lastRev > day) {
        sumAll += NEW_WORD_SCORE;
      } else {
        sumAll += easeFactorToMastery100(c.ease_factor);
      }
    }

    const scoreAll = nAll > 0 ? Math.round(sumAll / nAll) : 0;
    return { date: day, scoreAll, wordCount: nAll };
  });

  return { dailyEntries, wordCount: words.length };
}
