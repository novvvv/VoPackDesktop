# Anki에서의 SM2 알고리즘 구현

## 개요

Anki는 Piotr Wozniak이 개발한 **SM2 (SuperMemo 2) 알고리즘**을 기반으로 간격 반복 학습을 구현합니다. 
Anki는 원본 SM2 알고리즘을 그대로 사용하는 것이 아니라, **Learning Phase**와 **Review Phase**로 학습 과정을 구분하여 적용합니다.

**출처**: [Anki Manual - Studying](https://docs.ankiweb.net/studying.html), [Anki Manual - Deck Options](https://docs.ankiweb.net/deck-options.html)

## Anki의 학습 단계

Anki는 카드 학습을 두 가지 단계로 구분합니다:

### 1. Learning Phase (학습 단계)

**새로운 카드**나 **다시 학습해야 하는 카드**에 적용됩니다.

#### 특징
- **SM2 알고리즘 미사용**
- 사용자가 설정한 **Learning Steps** 간격으로 반복
- 고정된 간격으로 반복 (예: 1분 → 10분 → 하루 → 4일)
- 목적: 카드를 처음 익히는 단계

#### Learning Steps 설정
- **New Cards** 섹션에서 설정 가능
- 기본값: `1m 10m` (1분, 10분)
- 사용자가 원하는 간격으로 설정 가능 (예: `1m 10m 1d 4d`)

#### Graduating Interval (졸업 간격)
- Learning Steps를 모두 통과하면 **Review Phase**로 전환
- 기본값: 1일
- 이 간격 후부터 SM2 알고리즘이 적용됨

#### Easy Interval
- Learning Phase에서 **Easy** 버튼을 선택했을 때의 간격
- 기본값: 4일
- Easy를 선택하면 바로 Review Phase로 전환

**출처**: [Anki Manual - Deck Options: New Cards](https://docs.ankiweb.net/deck-options.html#new-cards)

### 2. Review Phase (복습 단계)

**Learning Phase를 통과한 카드**에 적용됩니다.

#### 특징
- **SM2 알고리즘 적용**
- 사용자의 응답 품질에 따라 복습 간격 동적 조정
- Ease Factor (EF)를 기반으로 간격 계산

**출처**: [Anki Manual - Studying: Reviewing](https://docs.ankiweb.net/studying.html#reviewing)

## Anki의 응답 버튼

Anki는 4개의 응답 버튼을 제공합니다:

| 버튼 | 의미 | Quality | 설명 |
|------|------|---------|------|
| **Again** | 다시 | 1 | 정답을 맞추지 못함 |
| **Hard** | 어려움 | 2 | 정답을 맞췄지만 어려웠음 |
| **Good** | 좋음 | 3 | 정답을 맞췄고 적절한 난이도 |
| **Easy** | 쉬움 | 4-5 | 정답을 맞췄고 매우 쉬웠음 |

**출처**: [Anki Manual - Studying: Answer Buttons](https://docs.ankiweb.net/studying.html#answer-buttons)

## SM2 알고리즘 적용 (Review Phase)

### 기본 개념

- **Ease Factor (EF)**: 카드의 난이도 조정 계수 (기본값 2.5, 최소값 1.3)
- **Interval (I)**: 다음 복습까지의 일수
- **Repetitions (n)**: 연속으로 성공한 횟수

### 공식

#### 1. Ease Factor 업데이트

```
EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
```

- `q`: Quality 점수 (Again=1, Hard=2, Good=3, Easy=4-5)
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

#### 3. 응답에 따른 처리

- **Again (Quality = 1)**: 
  - Learning Phase로 돌아감
  - EF 감소
  - Interval = 1일, repetitions = 0

- **Hard (Quality = 2)**:
  - Interval = 현재 간격 * 1.2 (또는 설정에 따라 다름)
  - EF 소폭 감소
  - repetitions 유지

- **Good (Quality = 3)**:
  - Interval = I(n) * EF
  - EF 변화 없음
  - repetitions = n + 1

- **Easy (Quality = 4-5)**:
  - Interval = I(n) * EF * Easy Bonus (기본값 1.3)
  - EF 증가
  - repetitions = n + 1

**출처**: [Anki Manual - Deck Options: Reviews](https://docs.ankiweb.net/deck-options.html#reviews)

## Anki의 추가 설정

### Interval Modifier (간격 수정자)
- 모든 복습 간격에 곱해지는 배수
- 기본값: 100% (1.0)
- 예: 150%로 설정하면 모든 간격이 1.5배 증가

### Easy Bonus (쉬움 보너스)
- Easy 버튼 선택 시 적용되는 배수
- 기본값: 130% (1.3)
- 예: Good 간격이 10일이면 Easy는 13일

### Hard Interval (어려움 간격)
- Hard 버튼 선택 시 적용되는 배수
- 기본값: 120% (1.2)
- 예: 현재 간격이 10일이면 Hard는 12일

**출처**: [Anki Manual - Deck Options: Reviews](https://docs.ankiweb.net/deck-options.html#reviews)

## 학습 흐름 예시

```
[새 카드 추가]
  ↓
[Learning Phase]
  - 1분 후 복습 → Good 선택
  - 10분 후 복습 → Good 선택
  - Learning Steps 통과
  ↓
[Review Phase] ← 여기서부터 SM2 알고리즘 적용
  - 1일 후 복습 (I(1)) → Good 선택
  - 6일 후 복습 (I(2)) → Good 선택
  - 15일 후 복습 (I(3) = 6 * 2.5) → Good 선택
  - 38일 후 복습 (I(4) = 15 * 2.5) → Easy 선택
  - 49일 후 복습 (I(5) = 38 * 2.5 * 1.3) → Good 선택
  ...
```

## 원본 SM2와의 차이점

### 1. Learning Phase 추가
- 원본 SM2: 새 카드도 바로 SM2 알고리즘 적용
- Anki: 새 카드는 Learning Phase를 거쳐 Review Phase로 전환

### 2. 응답 버튼
- 원본 SM2: Quality 0-5 척도
- Anki: Again, Hard, Good, Easy 4개 버튼

### 3. 추가 설정
- Anki는 Interval Modifier, Easy Bonus, Hard Interval 등 추가 설정 제공
- 원본 SM2에는 없는 기능

### 4. Quality 매핑
- Anki의 버튼을 Quality로 변환:
  - Again = 1
  - Hard = 2
  - Good = 3
  - Easy = 4 또는 5 (설정에 따라 다름)

## 참고 자료

### Anki 공식 문서
- [Anki Manual - Studying](https://docs.ankiweb.net/studying.html)
- [Anki Manual - Deck Options](https://docs.ankiweb.net/deck-options.html)
- [Anki Manual - Deck Options: New Cards](https://docs.ankiweb.net/deck-options.html#new-cards)
- [Anki Manual - Deck Options: Reviews](https://docs.ankiweb.net/deck-options.html#reviews)
- [Anki Manual - Studying: Answer Buttons](https://docs.ankiweb.net/studying.html#answer-buttons)

### 원본 SM2 알고리즘
- [SuperMemo 2 Algorithm (공식 문서)](https://www.supermemo.com/en/archives1990-2015/english/ol/sm2)
- Wozniak, P. (1990). "Optimization of learning", Master's Thesis, University of Technology in Poznan

## 결론

Anki는 SM2 알고리즘을 기반으로 하되, **Learning Phase**와 **Review Phase**를 구분하여 더욱 체계적인 학습을 지원합니다. 

- **Learning Phase**: 새 카드를 처음 익히는 단계 (SM2 미사용)
- **Review Phase**: 이미 학습한 카드를 복습하는 단계 (SM2 알고리즘 적용)

이러한 구조를 통해 Anki는 사용자가 효율적으로 정보를 장기 기억에 저장할 수 있도록 돕습니다.
