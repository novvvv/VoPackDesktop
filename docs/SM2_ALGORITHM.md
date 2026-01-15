# SM2 (SuperMemo 2) 간격 반복 학습 알고리즘

## 개요

SM2 (SuperMemo 2)는 Piotr Wozniak이 1987년 개발한 간격 반복 학습(Spaced Repetition) 알고리즘입니다.
학습자가 카드를 얼마나 잘 기억했는지에 따라 다음 복습 시점을 동적으로 조정합니다.

**출처**: Wozniak, P. (1990). "Optimization of learning", Master's Thesis, University of Technology in Poznan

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

전개한 형태 (위 공식을 전개하면 아래와 같음):

```
EF' = EF - 0.8 + 0.28*q - 0.02*q*q
```

- `q`: Quality 점수 (0-5)
- `EF`: 현재 Ease Factor
- `EF'`: 업데이트된 Ease Factor

**EF 업데이트 규칙:**

- 최소값: 1.3 (더 낮아지지 않음)
- Quality = 4일 때 EF 변화 없음
- Quality > 4일 때 EF 증가, Quality < 4일 때 EF 감소

#### 2. Interval 계산

```
I(1) = 1일
I(2) = 6일
I(n) = I(n-1) * EF  (n > 2)
```

- Interval이 소수일 경우 가장 가까운 정수로 반올림

#### 3. Quality 평가

| Quality | 의미               | 설명                             |
| ------- | ------------------ | -------------------------------- |
| 5       | 완벽한 응답        | 즉시 정답을 기억함               |
| 4       | 정답 (약간 망설임) | 정답을 기억했지만 약간 망설임    |
| 3       | 정답 (어려움)      | 정답을 기억했지만 상당한 어려움  |
| 2       | 오답 (쉬운 정답)   | 틀렸지만 정답을 보니 쉽게 기억됨 |
| 1       | 오답 (기억함)      | 틀렸지만 정답을 기억함           |
| 0       | 완전히 망각        | 정답을 전혀 기억하지 못함        |

#### 4. Quality에 따른 처리

- **Quality < 3**: Interval = 1일, repetitions = 0 (처음부터 다시 시작)
- **Quality ≥ 3**: Interval = I(n) \* EF, repetitions = n + 1

#### 5. 하루 세션 후 재복습 규칙

하루 복습 세션이 끝난 후, Quality < 4인 항목들을 다시 복습합니다.
모든 항목이 Quality ≥ 4가 될 때까지 반복합니다.

### Quality vs Ease Factor 변화

| Quality (q) | EF 변화량 | 설명           |
| ----------- | --------- | -------------- |
| 0           | -0.8      | EF가 크게 감소 |
| 1           | -0.54     | EF가 많이 감소 |
| 2           | -0.32     | EF가 감소      |
| 3           | -0.14     | EF가 약간 감소 |
| 4           | 0         | EF 변화 없음   |
| 5           | +0.1      | EF가 증가      |

**계산 예시:**

```
EF = 2.5, Quality = 0
EF' = 2.5 + (0.1 - (5-0) * (0.08 + (5-0) * 0.02))
    = 2.5 - 0.8
    = 1.7

EF = 2.5, Quality = 5
EF' = 2.5 + (0.1 - (5-5) * (0.08 + (5-5) * 0.02))
    = 2.5 + 0.1
    = 2.6
```

### Interval 증가 패턴 예시

**EF = 2.5, Quality = 3인 경우:**

- 1차 복습 (n=0): 1일
- 2차 복습 (n=1): 6일
- 3차 복습 (n=2): 6 \* 2.5 = 15일
- 4차 복습 (n=3): 15 \* 2.5 = 38일
- 5차 복습 (n=4): 38 \* 2.5 = 95일

## 데이터베이스 스키마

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

## 구현 예시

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
    // Quality < 3: 처음부터 다시 시작
    newInterval = 1;
    newRepetitions = 0;
  } else {
    // Quality ≥ 3: 정상 진행
    if (card.repetitions === 0) {
      newInterval = 1;
    } else if (card.repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(card.interval * newEaseFactor);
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

## 참고 자료

- **[SuperMemo 2 Algorithm (공식 문서)](https://www.supermemo.com/en/archives1990-2015/english/ol/sm2)**
  - Piotr Wozniak의 원본 SM2 알고리즘 설명
- **Wozniak, P. (1990). "Optimization of learning"**
  - SM2 알고리즘의 원본 논문
