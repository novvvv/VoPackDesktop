/** SM2 복습 예정 여부 (클라이언트용, sm2Service.isDueForReview와 동일 규칙) */
export function isCardDueForSm2Review(card) {
  if (!card?.next_review_at) return true;
  return new Date(card.next_review_at) <= new Date();
}

export function formatSm2IntervalDays(interval) {
  const n = Number(interval);
  if (!Number.isFinite(n) || n < 1) return '오늘';
  if (n === 1) return '1일 후';
  return `${Math.round(n)}일 후`;
}

/** ease factor(통상 1.3~) → 난이도 0~100점 (높을수록 어려움·복습 부담이 큰 쪽) */
const EF_SCORE_MIN = 1.3;
const EF_SCORE_REF = 3.0;

export function easeFactorToMemScore100(easeFactor) {
  const ef = Number(easeFactor);
  if (!Number.isFinite(ef)) return 50;
  const t = (ef - EF_SCORE_MIN) / (EF_SCORE_REF - EF_SCORE_MIN);
  const retentionEase = Math.min(100, Math.max(0, t * 100));
  return Math.round(100 - retentionEase);
}

/** ease factor → 암기율 0~100% (높을수록 잘 외운 상태에 가깝다고 가정, 차트·덱 통계용) */
export function easeFactorToMastery100(easeFactor) {
  const ef = Number(easeFactor);
  if (!Number.isFinite(ef)) return 0;
  const t = (ef - EF_SCORE_MIN) / (EF_SCORE_REF - EF_SCORE_MIN);
  return Math.round(Math.min(100, Math.max(0, t * 100)));
}
