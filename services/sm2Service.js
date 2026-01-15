/**
 * SM2 (SuperMemo 2) 알고리즘 서비스
 * 
 * 원본 논문: Wozniak, P. (1990). "Optimization of learning"
 * 참고: docs/SM2_ALGORITHM.md
 */

/**
 * -- Ease Factor Update Helper Method --
 */
function updateEaseFactor(currentEF, quality) {
  
    // {number} currentEF - 현재 Ease Factor
    // {number} quality - Quality 점수 (0-5)
    // {number} 업데이트된 Ease Factor

  if (quality < 0 || quality > 5) {
    throw new Error('Quality must be between 0 and 5');
  }

  // EF 계산식
  const newEF = currentEF + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // 최소값 제한: 1.3
  return Math.max(newEF, 1.3);
}

/**
 * -- Interval Evaluate Helper Method -- *
 */
function calculateInterval(currentInterval, repetitions, easeFactor) {

    //{number} currentInterval - 현재 Interval
    //{number} repetitions - 연속 성공 횟수 (n)
    //{number} easeFactor - Ease Factor
    //{number} 다음 Interval (일수)

  if (repetitions === 0) {
    return 1; // I(1) = 1일
  } else if (repetitions === 1) {
    return 6; // I(2) = 6일
  } else {
    // I(n) = I(n-1) * EF (n > 2)
    // Interval이 소수일 경우 가장 가까운 정수로 반올림
    return Math.round(currentInterval * easeFactor);
  }
}

/**
 * SM2 알고리즘으로 카드 복습 결과 계산
 * 
 * @param {Object} card - 카드 객체
 * @param {number} card.interval - 현재 Interval
 * @param {number} card.ease_factor - 현재 Ease Factor
 * @param {number} card.repetitions - 현재 연속 성공 횟수
 * @param {number} quality - Quality 점수 (0-5)
 * @returns {Object} 업데이트된 카드 정보
 */
function calculateSM2(card, quality) {
  // Quality 유효성 검사
  if (quality < 0 || quality > 5) {
    throw new Error('Quality must be between 0 and 5');
  }

  // Ease Factor 업데이트
  let newEaseFactor = updateEaseFactor(card.ease_factor || 2.5, quality);

  // Interval 및 Repetitions 계산
  let newInterval;
  let newRepetitions;

  if (quality < 3) {
    // Quality < 3: 처음부터 다시 시작, 즉시 재복습 가능하도록 설정
    newInterval = 1;
    newRepetitions = 0;
  } else {
    // Quality ≥ 3: 정상 진행
    const currentInterval = card.interval || 1;
    const currentRepetitions = card.repetitions || 0;
    
    newInterval = calculateInterval(currentInterval, currentRepetitions, newEaseFactor);
    newRepetitions = currentRepetitions + 1;
  }

  // 다음 복습 시간 계산
  const now = new Date();
  const nextReviewAt = new Date(now);
  
  if (quality < 3) {
    // Quality < 3: 세션 종료 후 바로 복습 가능하도록 현재 시간으로 설정
    // (세션 중에는 배열에 추가하지 않으므로 세션 종료 후 다시 학습하면 나옴)
  } else {
    // Quality >= 3: interval 일 후로 설정
    nextReviewAt.setDate(nextReviewAt.getDate() + newInterval);
  }

  return {
    interval: newInterval,
    ease_factor: newEaseFactor,
    repetitions: newRepetitions,
    last_reviewed_at: now.toISOString(),
    next_review_at: nextReviewAt.toISOString(),
    quality: quality,
  };
}

/**
 * 복습할 카드인지 확인
 * 
 * @param {Object} card - 카드 객체
 * @param {string} card.next_review_at - 다음 복습 예정 시간 (ISO 문자열)
 * @returns {boolean} 복습할 카드인지 여부
 */
function isDueForReview(card) {
  if (!card.next_review_at) {
    // next_review_at이 없으면 복습할 카드로 간주 (새 카드)
    return true;
  }

  const now = new Date();
  const nextReviewAt = new Date(card.next_review_at);
  
  // 오늘 날짜보다 이전이거나 같으면 복습할 카드
  return nextReviewAt <= now;
}

module.exports = {
  updateEaseFactor,
  calculateInterval,
  calculateSM2,
  isDueForReview,
};
