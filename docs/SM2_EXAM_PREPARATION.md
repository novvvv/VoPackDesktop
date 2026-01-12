# SM2 알고리즘 시험 대비 조정 전략

## 개요

SM2 알고리즘은 장기 기억 강화에 최적화되어 있어, 일반적인 복습 간격이 비교적 길게 설정됩니다 (2차 복습이 6일 후). 
하지만 1-2주 후 시험을 대비할 때는 이런 긴 간격이 문제가 될 수 있습니다.

**문제점:**
- 2차 복습이 6일 후 → 시험 전에 1-2번 밖에 복습할 수 없음
- 카드를 충분히 반복하지 못해 시험에 대비하기 어려움

## 해결 방안

### 1. Ease Factor 조정 전략

#### 방법 1: 초기 Ease Factor 감소
기본 Ease Factor를 2.5에서 낮춰서 복습 간격을 단축합니다.

```
기본: EF = 2.5 → Interval 증가 속도 빠름
시험 대비: EF = 1.5-1.8 → Interval 증가 속도 느림
```

**장점:**
- 간단한 구현
- 모든 카드에 일괄 적용 가능

**단점:**
- 시험 후에도 계속 짧은 간격 유지 (별도 복원 필요)
- 개별 카드 난이도 반영 안됨

#### 방법 2: 동적 Ease Factor 조정
시험 날짜까지 남은 일수에 따라 Ease Factor를 동적으로 조정합니다.

```
EF_adjusted = EF * (1 - (days_until_exam / total_days) * reduction_factor)
```

**예시:**
- 시험까지 14일, reduction_factor = 0.5인 경우
- 14일 전: EF = 2.5 * (1 - 0.5) = 1.25
- 7일 전: EF = 2.5 * (1 - 0.25) = 1.875
- 시험 당일: EF = 2.5 (원래대로)

### 2. Interval 조정 전략

#### 방법 1: 최대 Interval 제한
시험일까지 남은 일수를 고려하여 최대 Interval을 제한합니다.

```
max_interval = min(calculated_interval, days_until_exam / 2)
```

**예시:**
- 시험까지 14일 남음
- 계산된 interval = 15일
- 실제 interval = min(15, 14/2) = 7일

#### 방법 2: Interval 스케일링
시험 날짜에 맞춰 Interval을 비례적으로 축소합니다.

```
scaled_interval = interval * (days_until_exam / target_review_cycle)
```

**예시:**
- 시험까지 14일, 목표 복습 사이클 = 21일
- 계산된 interval = 15일
- 실제 interval = 15 * (14 / 21) = 10일

#### 방법 3: 고정 간격 모드 (Intensive Mode)
시험 기간에는 계산된 interval을 무시하고 고정된 짧은 간격을 사용합니다.

```
시험 모드 활성화 시:
- interval = min(calculated_interval, fixed_interval)
- fixed_interval = 1-3일 (설정 가능)
```

### 3. 새 카드 추가 제한

시험 전 1-2주 동안은 새 카드 추가를 제한하고 기존 카드 복습에 집중합니다.

```
새 카드 추가 제한:
- 시험 7일 전: 새 카드 추가 중지
- 시험 14일 전: 일일 새 카드 제한 (예: 5장)
```

### 4. 복습 빈도 증가

시험 기간에는 복습 우선순위를 높이고, 하루에 복습할 수 있는 카드 수를 늘립니다.

## 구체적인 구현 예시

### 시나리오 1: 2주 후 시험

**목표:**
- 시험 전에 모든 카드를 최소 3번 복습
- 마지막 복습은 시험 1-2일 전

**전략:**
1. **Ease Factor 감소**: 2.5 → 1.6
2. **최대 Interval 제한**: 4일
3. **새 카드 제한**: 시험 7일 전부터 중지

**예시 타임라인:**
```
카드: "Apple → 사과"
초기 상태: EF=1.6, n=0

1일차 (Quality=3): interval=1일, EF=1.46, n=1
2일차 (Quality=3): interval=1일 (고정), EF=1.32, n=2
3일차 (Quality=3): interval=1일 * 1.32 = 1일, EF=1.18, n=3
4일차 (Quality=3): interval=1일 * 1.18 = 1일, EF=1.3 (최소값), n=4
5일차 (Quality=3): interval=1일 * 1.3 = 1일, n=5
...
12일차 (Quality=3): 마지막 복습
14일차: 시험
```

### 시나리오 2: 1주 후 시험

**목표:**
- 시험 전에 모든 카드를 최소 2-3번 복습
- 마지막 복습은 시험 당일 또는 전날

**전략:**
1. **Ease Factor 감소**: 2.5 → 1.4
2. **최대 Interval 제한**: 2일
3. **고정 Interval 모드**: 1-2일
4. **새 카드 제한**: 즉시 중지

**예시 타임라인:**
```
카드: "Apple → 사과"
초기 상태: EF=1.4, n=0

1일차 (Quality=3): interval=1일, EF=1.26, n=1
2일차 (Quality=3): interval=1일 (고정), EF=1.3 (최소값), n=2
3일차 (Quality=3): interval=1일, n=3
4일차 (Quality=3): interval=1일, n=4
5일차 (Quality=3): interval=1일, n=5
6일차 (Quality=3): interval=1일, n=6
7일차: 마지막 복습
8일차: 시험
```

## 권장 계수 값

### 2주 후 시험 (14일)

| 파라미터 | 값 | 설명 |
|---------|-----|------|
| 초기 Ease Factor | 1.6-1.8 | 기본값 2.5에서 감소 |
| 최대 Interval | 4일 | 14일을 3-4번 복습 가능하도록 |
| 새 카드 제한일 | 시험 7일 전 | 기존 카드 복습에 집중 |
| 고정 Interval | - | 사용 안함 |

### 1주 후 시험 (7일)

| 파라미터 | 값 | 설명 |
|---------|-----|------|
| 초기 Ease Factor | 1.4-1.5 | 더 공격적으로 감소 |
| 최대 Interval | 2일 | 매일 복습 가능하도록 |
| 새 카드 제한일 | 즉시 | 새 카드 추가 중지 |
| 고정 Interval | 1-2일 | 고정 간격 모드 활성화 |

### 3주 후 시험 (21일)

| 파라미터 | 값 | 설명 |
|---------|-----|------|
| 초기 Ease Factor | 1.8-2.0 | 약간 감소 |
| 최대 Interval | 6일 | 기본 SM2와 유사 |
| 새 카드 제한일 | 시험 10일 전 | 여유 있게 제한 |
| 고정 Interval | - | 사용 안함 |

## 구현 방안

### 데이터베이스 스키마 확장

```sql
-- 시험 일정 테이블 추가
CREATE TABLE exam_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER,
  exam_date DATETIME NOT NULL,
  exam_mode INTEGER DEFAULT 0, -- 0: 비활성, 1: 활성
  ease_factor_adjustment REAL DEFAULT 1.0,
  max_interval INTEGER,
  fixed_interval INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
);

-- 카드에 시험 모드 관련 필드 추가 (선택사항)
ALTER TABLE cards ADD COLUMN exam_mode_interval INTEGER;
ALTER TABLE cards ADD COLUMN exam_mode_ease_factor REAL;
```

### 알고리즘 조정 로직

```javascript
function calculateSM2ForExam(card, quality, examDate) {
  const today = new Date();
  const daysUntilExam = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));
  
  // 시험까지 7일 이하: 고정 간격 모드
  if (daysUntilExam <= 7) {
    return calculateFixedInterval(card, quality, daysUntilExam);
  }
  
  // 시험까지 14일 이하: 조정된 Ease Factor
  if (daysUntilExam <= 14) {
    return calculateAdjustedSM2(card, quality, daysUntilExam);
  }
  
  // 기본 SM2 알고리즘
  return calculateSM2(card, quality);
}

function calculateFixedInterval(card, quality, daysUntilExam) {
  // 고정 간격: 1-2일
  const fixedInterval = daysUntilExam <= 3 ? 1 : 2;
  
  let newInterval = fixedInterval;
  let newRepetitions = quality >= 3 ? card.repetitions + 1 : 0;
  
  // Ease Factor는 최소값으로 유지
  let newEaseFactor = Math.max(card.ease_factor, 1.3);
  
  if (quality >= 3) {
    newEaseFactor = Math.max(1.3, card.ease_factor - 0.05);
  } else {
    newEaseFactor = Math.max(1.3, card.ease_factor - 0.1);
  }
  
  const now = new Date();
  const nextReviewAt = new Date(now);
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval);
  
  return {
    interval: newInterval,
    ease_factor: newEaseFactor,
    repetitions: newRepetitions,
    last_reviewed_at: now,
    next_review_at: nextReviewAt,
    quality: quality
  };
}

function calculateAdjustedSM2(card, quality, daysUntilExam) {
  // Ease Factor 조정 (시험일 가까울수록 낮음)
  const reductionFactor = 0.6; // 60% 감소
  const progress = (14 - daysUntilExam) / 14; // 0 (14일 전) ~ 1 (당일)
  const adjustment = 1 - (progress * reductionFactor);
  
  const baseEaseFactor = 2.5;
  const adjustedEaseFactor = baseEaseFactor * adjustment;
  
  // 기존 SM2 계산에 조정된 Ease Factor 적용
  const result = calculateSM2(card, quality);
  result.ease_factor = Math.max(adjustedEaseFactor, 1.3);
  
  // 최대 Interval 제한
  const maxInterval = Math.floor(daysUntilExam / 3); // 최소 3번 복습
  result.interval = Math.min(result.interval, maxInterval);
  
  return result;
}
```

## 사용자 인터페이스 제안

### 시험 모드 설정 화면

1. **시험 일정 등록**
   - 시험 날짜 선택
   - 덱 선택 (특정 덱 또는 전체)
   - 모드 선택 (1주/2주/3주/커스텀)

2. **자동 조정 옵션**
   - ✅ Ease Factor 자동 조정
   - ✅ Interval 최대값 제한
   - ✅ 새 카드 추가 제한
   - ✅ 고정 간격 모드 (1주 이하)

3. **수동 설정**
   - Ease Factor 값 직접 입력
   - 최대 Interval 직접 설정
   - 고정 Interval 값

### 대시보드 표시

- 시험까지 D-Day 표시
- 시험 모드 활성화 상태 표시
- 오늘 복습할 카드 수 (시험 관련 강조)

## 주의사항

### 1. 시험 후 복원
시험 모드가 종료되면 원래 SM2 알고리즘으로 복원해야 합니다.

**복원 전략:**
- 시험 모드 종료 시 자동 복원
- Ease Factor를 점진적으로 원래대로 증가
- Interval 재계산 (시험 전 마지막 복습 기준)

### 2. 장기 학습 영향
시험 대비로 Ease Factor를 낮추면, 시험 후에도 짧은 간격이 유지될 수 있습니다.

**해결책:**
- 시험 모드 종료 후 복원 프로세스 필수
- 시험 모드와 일반 모드를 분리하여 관리

### 3. 과부하 방지
시험 기간에 모든 카드를 매일 복습하려 하면 과부하가 될 수 있습니다.

**해결책:**
- 일일 복습 카드 수 제한 설정
- 우선순위 기반 복습 (가장 오래된 카드 우선)
- 학습 세션 시간 제한

## 비교표: 기본 SM2 vs 시험 대비 SM2

| 항목 | 기본 SM2 | 2주 시험 대비 | 1주 시험 대비 |
|------|----------|--------------|--------------|
| 초기 Ease Factor | 2.5 | 1.6-1.8 | 1.4-1.5 |
| 2차 복습 간격 | 6일 | 2-3일 | 1일 |
| 3차 복습 간격 | 15일 | 4-5일 | 1-2일 |
| 최대 Interval | 제한 없음 | 4일 | 2일 |
| 시험 전 복습 횟수 | 1-2회 | 3-4회 | 5-7회 |
| 장기 기억 강화 | 최적 | 보통 | 약함 |
| 단기 암기 | 보통 | 최적 | 최적 |

## 결론

시험 대비를 위해서는 SM2 알고리즘의 파라미터를 조정하여 복습 간격을 단축하는 것이 효과적입니다.

**권장 접근:**
1. **2주 이상**: Ease Factor 감소 + 최대 Interval 제한
2. **1주 이하**: 고정 간격 모드 (1-2일)
3. **시험 후**: 자동 복원 프로세스 필수

이러한 조정을 통해 시험 전에 충분한 복습 기회를 확보하면서도, 기본 SM2 알고리즘의 효과는 유지할 수 있습니다.
