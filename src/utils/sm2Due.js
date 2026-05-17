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
