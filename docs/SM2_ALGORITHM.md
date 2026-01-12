# SM2 (SuperMemo 2) 간격 반복 학습 알고리즘

## 개요

SM2 (SuperMemo 2)는 Piotr Wozniak이 개발한 간격 반복 학습(Spaced Repetition) 알고리즘입니다.
학습자가 카드를 얼마나 잘 기억했는지에 따라 다음 복습 시점을 동적으로 조정합니다.

## 알고리즘 설명

### 기본 개념

- **Quality (Q)**: 학습자가 카드를 얼마나 잘 기억했는지 평가 (0-5 척도)
- **Ease Factor (EF)**: 카드의 난이도 조정 계수 (기본값 2.5, 최소값 1.3)
- **Interval (I)**: 다음 복습까지의 일수
- **Repetitions (n)**: 연속으로 성공한 횟수

### 공식

#### 1. Ease Factor 업데이트

```
EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
```

- `q`: Quality 점수 (0-5)
- `EF`: 현재 Ease Factor
- `EF'`: 업데이트된 Ease Factor

**EF 업데이트 규칙:**

- 최소값: 1.3 (더 낮아지지 않음)
- Quality가 높을수록 EF 증가
- Quality가 낮을수록 EF 감소

#### 2. Interval 계산

```
if n = 0:     I(1) = 1일
if n = 1:     I(2) = 6일
if n > 1:     I(n+1) = I(n) * EF
```

#### 3. Quality에 따른 처리

| Quality | 의미        | 처리                                            |
| ------- | ----------- | ----------------------------------------------- |
| 0-1     | 완전히 틀림 | Interval = 1일, n = 0                           |
| 2       | 어려움      | Interval = 1일 (또는 이전 interval 유지), n = 0 |
| 3       | 정답        | Interval = I(n) \* EF, n = n + 1                |
| 4       | 쉬움        | Interval = I(n) \* EF, n = n + 1                |
| 5       | 매우 쉬움   | Interval = I(n) _ EF _ 1.3, n = n + 1           |

## 계수 상관관계

### Quality vs Ease Factor 변화

| Quality (q) | EF 변화량 | 설명                         |
| ----------- | --------- | ---------------------------- |
| 0           | -0.8      | EF가 크게 감소 (매우 어려움) |
| 1           | -0.54     | EF가 많이 감소               |
| 2           | -0.32     | EF가 감소 (어려움)           |
| 3           | -0.14     | EF가 약간 감소               |
| 4           | 0         | EF 변화 없음                 |
| 5           | +0.1      | EF가 증가 (쉬움)             |

**EF 업데이트 계산 예시:**

```
EF = 2.5, Quality = 0
EF' = 2.5 + (0.1 - (5-0) * (0.08 + (5-0) * 0.02))
    = 2.5 + (0.1 - 5 * 0.18)
    = 2.5 + (0.1 - 0.9)
    = 2.5 - 0.8
    = 1.7

EF = 2.5, Quality = 5
EF' = 2.5 + (0.1 - (5-5) * (0.08 + (5-5) * 0.02))
    = 2.5 + (0.1 - 0)
    = 2.5 + 0.1
    = 2.6
```

### Interval 증가 패턴

**EF = 2.5, Quality = 3 (정답)인 경우:**

- 1차 복습 (n=0): 1일
- 2차 복습 (n=1): 6일
- 3차 복습 (n=2): 6 \* 2.5 = 15일
- 4차 복습 (n=3): 15 \* 2.5 = 37.5일 ≈ 38일
- 5차 복습 (n=4): 38 \* 2.5 = 95일
- 6차 복습 (n=5): 95 \* 2.5 = 237.5일 ≈ 238일

**EF = 2.0 (어려운 카드), Quality = 3인 경우:**

- 1차: 1일
- 2차: 6일
- 3차: 6 \* 2.0 = 12일
- 4차: 12 \* 2.0 = 24일
- 5차: 24 \* 2.0 = 48일

**EF = 2.5, Quality = 5 (매우 쉬움)인 경우:**

- 1차: 1일
- 2차: 6일
- 3차: 6 _ 2.5 _ 1.3 = 19.5일 ≈ 20일
- 4차: 20 _ 2.5 _ 1.3 = 65일
- 5차: 65 _ 2.5 _ 1.3 = 211.25일 ≈ 211일

## 데이터베이스 스키마 확장

### cards 테이블에 추가할 필드

```sql
ALTER TABLE cards ADD COLUMN interval INTEGER DEFAULT 1;
ALTER TABLE cards ADD COLUMN ease_factor REAL DEFAULT 2.5;
ALTER TABLE cards ADD COLUMN repetitions INTEGER DEFAULT 0;
ALTER TABLE cards ADD COLUMN last_reviewed_at DATETIME;
ALTER TABLE cards ADD COLUMN next_review_at DATETIME;
ALTER TABLE cards ADD COLUMN quality INTEGER;
```

**필드 설명:**

- `interval`: 다음 복습까지의 일수
- `ease_factor`: 난이도 조정 계수 (기본값 2.5, 최소값 1.3)
- `repetitions`: 연속 성공 횟수 (n)
- `last_reviewed_at`: 마지막 복습 시간
- `next_review_at`: 다음 복습 예정 시간 (last_reviewed_at + interval)
- `quality`: 마지막 복습 품질 점수 (0-5)

## 구현 예시 (의사코드)

```javascript
function calculateSM2(card, quality) {
  // Quality 유효성 검사
  if (quality < 0 || quality > 5) {
    throw new Error("Quality must be between 0 and 5");
  }

  // Ease Factor 업데이트
  let newEaseFactor =
    card.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // 최소값 제한
  if (newEaseFactor < 1.3) {
    newEaseFactor = 1.3;
  }

  // Interval 계산
  let newInterval;
  let newRepetitions;

  if (quality < 3) {
    // 틀리거나 어려움
    newInterval = 1;
    newRepetitions = 0;
  } else {
    // 정답 또는 쉬움
    if (card.repetitions === 0) {
      newInterval = 1;
    } else if (card.repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(card.interval * newEaseFactor);
    }

    // Quality가 5일 때는 1.3배 증가
    if (quality === 5) {
      newInterval = Math.round(newInterval * 1.3);
    }

    newRepetitions = card.repetitions + 1;
  }

  // 다음 복습 시간 계산
  const now = new Date();
  const nextReviewAt = new Date(now);
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval);

  return {
    interval: newInterval,
    ease_factor: newEaseFactor,
    repetitions: newRepetitions,
    last_reviewed_at: now,
    next_review_at: nextReviewAt,
    quality: quality,
  };
}
```

## 공식 문서 및 참고 자료

### ✅ 공식 문서

- **[SuperMemo 2 Algorithm (공식 문서)](https://www.supermemo.com/en/archives1990-2015/english/ol/sm2)**
  - Piotr Wozniak의 원본 SM2 알고리즘 설명
  - 공식 공식 및 구현 세부사항
- **Wozniak, P. (1990). "Optimization of learning"**

  - SM2 알고리즘의 원본 논문

- **[Anki Manual - Algorithm](https://docs.ankiweb.net/studying.html#algorithm)**
  - Anki에서 사용하는 SM2 구현 설명

### 구현 예시

- **[Anki](https://apps.ankiweb.net/)** - SM2 기반 간격 반복 학습 앱
- **[SM2 Python 구현 예제](https://github.com/iamlemec/sm2)** - GitHub 오픈소스 구현

### 관련 알고리즘

- **SM-2 (SuperMemo 2)**: 1987년 개발, 가장 널리 사용됨 (현재 문서)
- **SM-3 ~ SM-18**: 더 발전된 버전들
- **FSRS (Free Spaced Repetition Scheduler)**: 최신 알고리즘 (Anki 23.10+)

## SM2 vs 다른 알고리즘

### SM2의 장점

- **간단함**: 구현이 쉽고 이해하기 쉬움
- **검증됨**: 수십 년간 사용되어 검증됨
- **효과적**: 대부분의 학습자에게 효과적
- **투명함**: 알고리즘이 공개되어 있음

### SM2의 단점

- **단순함**: 개인별 학습 패턴을 고려하지 않음
- **고정 파라미터**: 모든 카드에 동일한 공식 적용
- **이상치 처리**: 연속 실패나 특수 상황 처리 부족

### 대안 알고리즘

- **FSRS**: 개인별 학습 패턴 분석 및 적응
- **SM-18**: 더 정교한 통계 모델
- **Neural Network 기반**: 최근 연구 중

## 구현 시 고려사항

### 1. Quality 평가 방식

- **5점 척도**: 0 (완전히 틀림) ~ 5 (매우 쉬움)
- **간소화 버튼**: Again, Hard, Good, Easy (4개 버튼)
  - Again = 1
  - Hard = 2
  - Good = 3
  - Easy = 4-5

### 2. 새 카드 처리

- 처음 학습하는 카드는 `repetitions = 0`
- 첫 복습 후 `repetitions = 1`, `interval = 1일`
- 두 번째 복습 후 `interval = 6일`

### 3. 실패 처리

- Quality < 3일 때: `repetitions = 0`, `interval = 1일`
- Ease Factor는 감소하지만 최소값 1.3 유지

### 4. 시간 계산

- `next_review_at = last_reviewed_at + interval (일)`
- 오늘 복습할 카드: `next_review_at <= 오늘`
- 밀린 복습: 여러 날 밀린 카드도 오늘 복습

### 5. 최적화

- `next_review_at`에 인덱스 추가
- 복습 대기 카드 조회 최적화
- 배치 업데이트 고려

## 예시 시나리오

### 시나리오 1: 완벽한 학습

```
카드: "Apple → 사과"
초기 상태: EF=2.5, n=0, interval=1

1일차 (Quality=5):
  EF = 2.6, n=1, interval=1일

2일차 (Quality=5):
  interval = 6일 (n=1이므로 고정)
  EF = 2.7, n=2

8일차 (Quality=5):
  interval = 6 * 2.7 * 1.3 = 21일
  EF = 2.8, n=3

29일차 (Quality=5):
  interval = 21 * 2.8 * 1.3 = 76일
  ...
```

### 시나리오 2: 어려운 카드

```
카드: "Sesquipedalian → 매우 긴 단어"
초기 상태: EF=2.5, n=0, interval=1

1일차 (Quality=2):
  EF = 2.18, n=0, interval=1일

2일차 (Quality=2):
  EF = 1.86, n=0, interval=1일

3일차 (Quality=3):
  EF = 1.72, n=1, interval=1일

4일차 (Quality=3):
  interval = 6일 (n=1이므로 고정)
  EF = 1.58, n=2

10일차 (Quality=3):
  interval = 6 * 1.58 = 9일
  ...
```

## 결론

SM2 알고리즘은 간단하면서도 효과적인 간격 반복 학습 알고리즘입니다.
Anki 등 많은 학습 앱이 기반으로 사용하고 있으며,
일반적인 학습 상황에서 충분히 효과적입니다.

구현 시 주의할 점:

- Quality 평가 방식 정립 (5점 vs 4버튼)
- 새 카드 처리 로직
- 실패 카드 재복습 전략
- 복습 대기 카드 조회 최적화
