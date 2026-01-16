# SM2 알고리즘 2단계 단순화 버전 (정답/모름)

## 개요

기존 SM2 알고리즘의 Quality 점수(0-5)를 **정답/모름 2단계**로 단순화한 버전입니다.
이 문서는 기존 SM2 알고리즘을 2단계로 변경할 때 필요한 수정 사항을 정리합니다.

## 변경 사항 요약

| 항목                 | 기존 (5단계)                                                                                                             | 변경 후 (2단계)        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Quality 점수         | 0-5 (6단계)                                                                                                              | 0-1 (2단계)            |
| Quality 의미         | 0: 완전히 망각<br>1: 오답 (기억함)<br>2: 오답 (쉬운 정답)<br>3: 정답 (어려움)<br>4: 정답 (약간 망설임)<br>5: 완벽한 응답 | 0: 모름<br>1: 정답     |
| Ease Factor 업데이트 | 복잡한 공식                                                                                                              | 단순화된 공식          |
| Interval 계산        | Quality < 3이면 초기화                                                                                                   | Quality = 0이면 초기화 |

## 1. Quality 점수 정의

### 새로운 Quality 체계

```javascript
Quality = {
  0: "모름", // 정답을 모르거나 틀림
  1: "정답", // 정답을 맞춤
};
```

### 기존과의 매핑

기존 5단계를 2단계로 매핑하는 방법:

**옵션 A: 보수적 접근 (어려운 것만 정답으로 인정)**

- 기존 0-4 → 새로운 0 (모름)
- 기존 5 → 새로운 1 (정답)

**옵션 B: 중간 접근 (3 이상을 정답으로 인정)**

- 기존 0-2 → 새로운 0 (모름)
- 기존 3-5 → 새로운 1 (정답)

**옵션 C: 관대한 접근 (2 이상을 정답으로 인정)**

- 기존 0-1 → 새로운 0 (모름)
- 기존 2-5 → 새로운 1 (정답)

**권장: 옵션 B (중간 접근)**

- 기존 SM2의 Quality < 3 기준과 일치
- 너무 관대하지도, 엄격하지도 않음

## 2. Ease Factor 업데이트 공식

### 기존 공식 (5단계)

```
EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
```

### 새로운 공식 (2단계)

**옵션 1: 선형 감소/증가**

```javascript
function updateEaseFactor(currentEF, quality) {
  if (quality === 0) {
    // 모름: EF 감소
    return Math.max(currentEF - 0.2, 1.3);
  } else {
    // 정답: EF 증가
    return currentEF + 0.1;
  }
}
```

**옵션 2: 기존 공식 활용 (권장)**

```javascript
function updateEaseFactor(currentEF, quality) {
  // quality = 0 (모름) → 기존 quality = 2에 해당
  // quality = 1 (정답) → 기존 quality = 4에 해당
  const mappedQuality = quality === 0 ? 2 : 4;

  // 기존 SM2 공식 사용
  const newEF =
    currentEF +
    (0.1 - (5 - mappedQuality) * (0.08 + (5 - mappedQuality) * 0.02));

  return Math.max(newEF, 1.3);
}
```

**옵션 3: 균형잡힌 접근**

```javascript
function updateEaseFactor(currentEF, quality) {
  if (quality === 0) {
    // 모름: EF를 0.15 감소 (기존 quality=2와 유사)
    return Math.max(currentEF - 0.15, 1.3);
  } else {
    // 정답: EF 변화 없음 (기존 quality=4와 동일)
    return currentEF;
  }
}
```

**권장: 옵션 2**

- 기존 SM2 알고리즘의 논리 유지
- 검증된 공식 활용

## 3. Interval 계산 로직

### 기존 로직

```javascript
if (quality < 3) {
  newInterval = 1;
  newRepetitions = 0;
} else {
  newInterval = calculateInterval(
    currentInterval,
    currentRepetitions,
    newEaseFactor
  );
  newRepetitions = currentRepetitions + 1;
}
```

### 새로운 로직 (2단계)

```javascript
if (quality === 0) {
  // 모름: 처음부터 다시 시작
  newInterval = 1;
  newRepetitions = 0;
} else {
  // 정답: 정상 진행
  newInterval = calculateInterval(
    currentInterval,
    currentRepetitions,
    newEaseFactor
  );
  newRepetitions = currentRepetitions + 1;
}
```

### calculateInterval 함수는 동일

```javascript
function calculateInterval(currentInterval, repetitions, easeFactor) {
  if (repetitions === 0) {
    return 1; // I(1) = 1일
  } else if (repetitions === 1) {
    return 6; // I(2) = 6일
  } else {
    return Math.round(currentInterval * easeFactor);
  }
}
```

## 4. 다음 복습 시간 계산

### 기존 로직

```javascript
if (quality < 3) {
  // 즉시 재복습 가능하도록 현재 시간으로 설정
  nextReviewAt = now;
} else {
  // interval 일 후로 설정
  nextReviewAt = now + interval days;
}
```

### 새로운 로직 (2단계)

```javascript
if (quality === 0) {
  // 모름: 세션 종료 후 바로 복습 가능하도록 현재 시간으로 설정
  nextReviewAt = now;
} else {
  // 정답: interval 일 후로 설정
  nextReviewAt = now + interval days;
}
```

## 5. 전체 알고리즘 흐름

### calculateSM2 함수 (2단계 버전)

```javascript
function calculateSM2(card, quality) {
  // Quality 유효성 검사 (0 또는 1만 허용)
  if (quality !== 0 && quality !== 1) {
    throw new Error("Quality must be 0 (모름) or 1 (정답)");
  }

  // Ease Factor 업데이트
  let newEaseFactor = updateEaseFactor(card.ease_factor || 2.5, quality);

  // Interval 및 Repetitions 계산
  let newInterval;
  let newRepetitions;

  if (quality === 0) {
    // 모름: 처음부터 다시 시작
    newInterval = 1;
    newRepetitions = 0;
  } else {
    // 정답: 정상 진행
    const currentInterval = card.interval || 1;
    const currentRepetitions = card.repetitions || 0;

    newInterval = calculateInterval(
      currentInterval,
      currentRepetitions,
      newEaseFactor
    );
    newRepetitions = currentRepetitions + 1;
  }

  // 다음 복습 시간 계산
  const now = new Date();
  const nextReviewAt = new Date(now);

  if (quality === 0) {
    // 모름: 세션 종료 후 바로 복습 가능
    // nextReviewAt은 현재 시간으로 유지
  } else {
    // 정답: interval 일 후로 설정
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
```

## 6. UI 변경 사항

### Quality 버튼

**기존 (5개 버튼):**

- 모름 (1)
- 어려움 (2)
- 정답 (3)
- 쉬움 (4)
- 매우쉬움 (5)

**변경 후 (2개 버튼):**

- 모름 (0)
- 정답 (1)

### 버튼 레이아웃 예시

```jsx
<div className="flashcard-quality-buttons">
  <div className="quality-btn-group">
    <button
      className="quality-btn quality-wrong"
      onClick={() => handleQualitySelect(0)}
      disabled={!showQualityButtons || isReviewing}
    >
      모름
    </button>
    <button
      className="quality-btn quality-correct"
      onClick={() => handleQualitySelect(1)}
      disabled={!showQualityButtons || isReviewing}
    >
      정답
    </button>
  </div>
</div>
```

## 7. 데이터베이스 스키마

### 변경 불필요

- `quality` 컬럼은 INTEGER 타입이므로 0-1 값 저장 가능
- 기존 스키마 그대로 사용 가능

### 마이그레이션 (선택사항)

기존 데이터가 0-5 범위인 경우, 2단계로 변환:

```sql
-- 옵션 B (중간 접근): 3 이상을 정답으로
UPDATE cards
SET quality = CASE
  WHEN quality >= 3 THEN 1
  ELSE 0
END
WHERE quality IS NOT NULL;
```

## 8. 장단점 분석

### 장점

1. **단순함**: 사용자가 선택할 옵션이 적어 결정이 쉬움
2. **빠른 학습**: UI가 단순해져 학습 속도 향상 가능
3. **명확함**: 모호한 중간 단계 제거로 일관성 향상
4. **유지보수**: 코드가 단순해져 버그 가능성 감소

### 단점

1. **세밀한 조정 불가**: 학습자의 기억 상태를 세밀하게 반영하기 어려움
2. **EF 조정 제한**: Ease Factor 업데이트가 덜 정밀함
3. **기존 데이터 호환성**: 기존 5단계 데이터와의 호환성 고려 필요

## 9. 권장 구현 전략

### 단계별 마이그레이션

1. **Phase 1: 하이브리드 모드**

   - UI는 2단계로 표시
   - 내부적으로는 기존 5단계 매핑 사용
   - 기존 데이터와 호환성 유지

2. **Phase 2: 완전 전환**
   - 모든 로직을 2단계로 변경
   - 기존 데이터 마이그레이션
   - 새로운 데이터는 0-1만 사용

### 코드 수정 체크리스트

- [ ] `sm2Service.js`: `calculateSM2` 함수 수정
- [ ] `sm2Service.js`: `updateEaseFactor` 함수 수정
- [ ] `StudyMode.jsx`: Quality 버튼 2개로 변경
- [ ] `StudyMode.jsx`: `handleQualitySelect` 함수 수정
- [ ] 데이터베이스 마이그레이션 스크립트 작성 (선택)
- [ ] 기존 데이터 변환 로직 추가 (선택)

## 10. 참고: Ease Factor 변화 예시

### 기존 5단계

| Quality | EF 변화량 | 누적 효과 (EF=2.5 기준) |
| ------- | --------- | ----------------------- |
| 0       | -0.8      | 1.7                     |
| 1       | -0.54     | 1.96                    |
| 2       | -0.32     | 2.18                    |
| 3       | -0.14     | 2.36                    |
| 4       | 0         | 2.5                     |
| 5       | +0.1      | 2.6                     |

### 새로운 2단계 (옵션 2 기준)

| Quality  | 매핑된 Quality | EF 변화량 | 누적 효과 (EF=2.5 기준) |
| -------- | -------------- | --------- | ----------------------- |
| 0 (모름) | 2              | -0.32     | 2.18                    |
| 1 (정답) | 4              | 0         | 2.5                     |

## 11. 테스트 시나리오

### 시나리오 1: 연속 정답

- 카드 1: 정답 → interval=1일, repetitions=1
- 카드 1 (1일 후): 정답 → interval=6일, repetitions=2
- 카드 1 (7일 후): 정답 → interval=15일 (6 \* 2.5), repetitions=3

### 시나리오 2: 모름 후 정답

- 카드 2: 모름 → interval=1일, repetitions=0
- 카드 2 (같은 세션 종료 후): 정답 → interval=1일, repetitions=1
- 카드 2 (1일 후): 정답 → interval=6일, repetitions=2

### 시나리오 3: 정답 후 모름

- 카드 3: 정답 → interval=6일, repetitions=1
- 카드 3 (6일 후): 모름 → interval=1일, repetitions=0 (초기화)

## 결론

SM2 알고리즘을 2단계로 단순화하면 사용자 경험이 개선되고 코드가 단순해지지만, 세밀한 조정 기능은 제한됩니다.
옵션 B (중간 접근)와 옵션 2 (기존 공식 활용)를 조합하는 것을 권장합니다.
