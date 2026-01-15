# SM2 알고리즘 기반 자동 학습 시작 구현 가이드

## 개요

대시보드 2번째 슬라이드의 "학습 시작" 버튼을 클릭하면 SM2 알고리즘을 기반으로 자동으로 학습을 시작하는 기능 구현 가이드입니다.

## 구현 목표

- 대시보드에서 "학습 시작" 버튼 클릭 시 자동으로 학습 시작
- SM2 알고리즘에 따라 복습해야 할 카드 자동 선별
- Pack 선택 단계 건너뛰고 바로 학습 화면으로 이동
- 학습 중 품질 평가 및 SM2 데이터 자동 업데이트

---

## 구현 단계

### 1단계: 데이터베이스 스키마 확장

**목적**: SM2 알고리즘에 필요한 필드를 `cards` 테이블에 추가

**작업 내용**:
- `database/db.js`의 `initializeDatabase()` 함수 수정
- `cards` 테이블에 다음 필드 추가:
  ```sql
  ALTER TABLE cards ADD COLUMN interval INTEGER DEFAULT 1;
  ALTER TABLE cards ADD COLUMN ease_factor REAL DEFAULT 2.5;
  ALTER TABLE cards ADD COLUMN repetitions INTEGER DEFAULT 0;
  ALTER TABLE cards ADD COLUMN last_reviewed_at DATETIME;
  ALTER TABLE cards ADD COLUMN next_review_at DATETIME;
  ALTER TABLE cards ADD COLUMN quality INTEGER;
  ```

**필드 설명**:
- `interval`: 다음 복습까지의 일수 (기본값: 1일)
- `ease_factor`: 난이도 조정 계수 (기본값: 2.5, 최소값: 1.3)
- `repetitions`: 연속 성공 횟수 (기본값: 0)
- `last_reviewed_at`: 마지막 복습 시간 (NULL 허용)
- `next_review_at`: 다음 복습 예정 시간 (NULL 허용)
- `quality`: 마지막 복습 품질 점수 0-5 (NULL 허용)

**주의사항**:
- 기존 카드 데이터는 기본값으로 자동 초기화됨
- 마이그레이션 시 기존 데이터 손실 없이 필드만 추가

---

### 2단계: SM2 알고리즘 서비스 구현

**목적**: SM2 계산 로직을 별도 서비스로 분리

**작업 내용**:
- `services/sm2Service.js` 파일 생성
- 다음 함수들 구현:

#### `calculateSM2(card, quality)`
- **입력**: 
  - `card`: 현재 카드 객체 (interval, ease_factor, repetitions 포함)
  - `quality`: 품질 점수 (0-5)
- **출력**: 업데이트된 SM2 데이터 객체
  ```javascript
  {
    interval: 새로운 interval,
    ease_factor: 새로운 ease_factor,
    repetitions: 새로운 repetitions,
    last_reviewed_at: 현재 시간,
    next_review_at: 계산된 다음 복습 시간,
    quality: quality
  }
  ```
- **로직**:
  1. Ease Factor 업데이트 공식 적용
  2. Quality에 따른 Interval 계산
  3. Repetitions 업데이트
  4. next_review_at 계산 (현재 시간 + interval)

#### `updateCardReview(cardId, quality)`
- **입력**: 
  - `cardId`: 카드 ID
  - `quality`: 품질 점수 (0-5)
- **출력**: 업데이트된 카드 객체
- **로직**:
  1. 카드 정보 조회
  2. `calculateSM2()` 호출하여 새로운 값 계산
  3. 데이터베이스에 업데이트
  4. 업데이트된 카드 반환

**참고**: `docs/SM2_ALGORITHM.md`의 공식 및 예시 참조

---

### 3단계: Card 모델 확장

**목적**: SM2 관련 메서드를 Card 모델에 추가

**작업 내용**:
- `models/Card.js`에 다음 메서드 추가:

#### `getDueCards(deckId)`
- **목적**: 오늘 복습해야 할 카드 조회
- **조건**: 
  - `next_review_at IS NULL` (새 카드)
  - `next_review_at <= 현재 날짜/시간` (복습 기한이 된 카드)
- **정렬**: 
  1. `next_review_at IS NULL` 우선 (새 카드)
  2. `next_review_at` 오름차순 (오래된 카드 우선)
  3. `ease_factor` 오름차순 (어려운 카드 우선)
- **반환**: 복습 대기 카드 배열

#### `updateReview(cardId, quality)`
- **목적**: 카드 복습 결과를 SM2 알고리즘으로 계산 후 업데이트
- **로직**:
  1. `sm2Service.calculateSM2()` 호출
  2. 계산된 값으로 카드 업데이트
  3. 업데이트된 카드 반환

#### `getByDeckId(deckId)`
- **목적**: 덱의 모든 Pack에 속한 카드 조회
- **로직**:
  1. `Pack.getByDeckId(deckId)`로 Pack 목록 조회
  2. 각 Pack의 카드 조회
  3. 모든 카드 합쳐서 반환

---

### 4단계: IPC 핸들러 추가

**목적**: 프론트엔드에서 SM2 기능을 호출할 수 있도록 IPC 통신 설정

**작업 내용**:
- `handlers/cardHandlers.js`에 핸들러 추가:

#### `card:getDueCards`
```javascript
ipcMain.handle('card:getDueCards', (event, deckId) => {
  return Card.getDueCards(deckId);
});
```

#### `card:updateReview`
```javascript
ipcMain.handle('card:updateReview', (event, cardId, quality) => {
  return Card.updateReview(cardId, quality);
});
```

- `src/api.js`에 API 함수 추가:

#### `cardAPI.getDueCards(deckId)`
```javascript
getDueCards: async (deckId) => {
  return await window.electronAPI.invoke('card:getDueCards', deckId);
}
```

#### `cardAPI.updateReview(cardId, quality)`
```javascript
updateReview: async (cardId, quality) => {
  return await window.electronAPI.invoke('card:updateReview', cardId, quality);
}
```

---

### 5단계: 자동 학습 시작 로직 구현

**목적**: 대시보드에서 버튼 클릭 시 자동으로 학습 시작

**작업 내용**:
- `src/App.jsx` 수정:

#### `handleAutoStudyStart(deckId)` 함수 추가
```javascript
async function handleAutoStudyStart(deckId) {
  try {
    // 1. 덱 정보 조회
    const deck = await deckAPI.getById(deckId);
    
    // 2. SM2 기반으로 복습할 카드 자동 조회
    const dueCards = await cardAPI.getDueCards(deckId);
    
    // 3. 복습할 카드가 없으면 처리
    if (dueCards.length === 0) {
      alert('오늘 복습할 카드가 없습니다.');
      return;
    }
    
    // 4. StudyMode에 카드 전달하고 자동 시작
    setStudyDeckId(deckId);
    setStudyPacks([]); // Pack 선택 건너뛰기
    setIsStudyMode(true);
    setAutoStudyCards(dueCards); // 자동 학습 카드 설정
  } catch (error) {
    console.error('자동 학습 시작 실패:', error);
    alert('학습을 시작할 수 없습니다.');
  }
}
```

#### State 추가
```javascript
const [autoStudyCards, setAutoStudyCards] = useState([]);
```

#### `Dashboard.jsx`의 `onStudyStart` prop 수정
- 기존: `onStudyStart={handleStartStudy}`
- 변경: `onStudyStart={handleAutoStudyStart}`

---

### 6단계: StudyMode 컴포넌트 수정

**목적**: 자동 학습 모드를 지원하도록 StudyMode 수정

**작업 내용**:
- `src/components/StudyMode.jsx` 수정:

#### Props 추가
```javascript
function StudyMode({ 
  deck, 
  packs, 
  onExit, 
  loadCardsForPacks,
  autoStart = false,      // 자동 시작 여부
  initialCards = []      // 미리 로드된 카드 목록
}) {
```

#### 자동 시작 로직 추가
```javascript
useEffect(() => {
  if (autoStart && initialCards.length > 0) {
    // Pack 선택 화면 건너뛰고 바로 학습 시작
    const shuffled = [...initialCards].sort(() => Math.random() - 0.5);
    setStudyCards(shuffled);
    setStudyPhase('study');
  }
}, [autoStart, initialCards]);
```

#### `App.jsx`에서 StudyMode 호출 수정
```javascript
{isStudyMode && (
  <StudyMode 
    deck={decks.find(d => d.id === studyDeckId)}
    packs={studyPacks}
    onExit={handleExitStudy}
    loadCardsForPacks={loadCardsForPacks}
    autoStart={autoStudyCards.length > 0}
    initialCards={autoStudyCards}
  />
)}
```

---

### 7단계: Flashcard 컴포넌트에 SM2 평가 기능 추가

**목적**: 학습 중 품질 평가 및 SM2 데이터 자동 업데이트

**작업 내용**:
- `src/components/StudyMode.jsx`의 `Flashcard` 컴포넌트 수정:

#### Props 추가
```javascript
function Flashcard({ 
  cards, 
  onExit,
  onCardReview  // 카드 복습 결과 저장 함수
}) {
```

#### 평가 버튼 추가
- 카드 뒷면을 본 후 평가 버튼 표시:
  - **Again** (Quality 1): 완전히 틀림
  - **Hard** (Quality 2): 어려움
  - **Good** (Quality 3): 정답
  - **Easy** (Quality 4-5): 쉬움

#### 평가 처리 로직
```javascript
const handleQuality = async (quality) => {
  const currentCard = cards[currentIndex];
  
  // SM2 업데이트
  if (onCardReview) {
    await onCardReview(currentCard.id, quality);
  }
  
  // 다음 카드로 이동
  handleNext();
};
```

#### `App.jsx`에 `onCardReview` 핸들러 추가
```javascript
async function handleCardReview(cardId, quality) {
  try {
    await cardAPI.updateReview(cardId, quality);
  } catch (error) {
    console.error('카드 복습 결과 저장 실패:', error);
  }
}
```

#### StudyMode에 전달
```javascript
<StudyMode 
  // ... 기존 props
  onCardReview={handleCardReview}
/>
```

---

### 8단계: 복습 카드 우선순위 정렬

**목적**: 효율적인 학습 순서 제공

**작업 내용**:
- `models/Card.js`의 `getDueCards()` 메서드에서 정렬 로직 개선:

```javascript
static getDueCards(deckId) {
  const today = new Date().toISOString();
  
  return db.prepare(`
    SELECT c.* 
    FROM cards c
    INNER JOIN packs p ON c.pack_id = p.id
    WHERE p.deck_id = ?
      AND (c.next_review_at IS NULL OR c.next_review_at <= ?)
    ORDER BY 
      CASE WHEN c.next_review_at IS NULL THEN 0 ELSE 1 END,  -- 새 카드 우선
      c.next_review_at ASC,                                   -- 오래된 카드 우선
      c.ease_factor ASC                                       -- 어려운 카드 우선
  `).all(deckId, today);
}
```

**정렬 우선순위**:
1. 새 카드 (`next_review_at IS NULL`) 우선
2. `next_review_at`이 오래된 카드 우선
3. `ease_factor`가 낮은 카드(어려운 카드) 우선

---

### 9단계: 빈 복습 카드 처리

**목적**: 복습할 카드가 없을 때 사용자 경험 개선

**작업 내용**:
- `src/App.jsx`의 `handleAutoStudyStart()` 함수 개선:

#### 복습 카드가 없을 때 처리
```javascript
if (dueCards.length === 0) {
  // 다음 복습 예정 카드 조회
  const nextReviewCards = await cardAPI.getNextReviewCards(deckId);
  
  if (nextReviewCards.length > 0) {
    const nextDate = new Date(nextReviewCards[0].next_review_at);
    const message = `오늘 복습할 카드가 없습니다.\n다음 복습 예정일: ${nextDate.toLocaleDateString('ko-KR')}`;
    
    if (confirm(message + '\n\n새 카드를 학습하시겠습니까?')) {
      // 새 카드 학습 모드로 전환
      const newCards = await cardAPI.getNewCards(deckId);
      if (newCards.length > 0) {
        setAutoStudyCards(newCards);
        setIsStudyMode(true);
      } else {
        alert('학습할 새 카드가 없습니다.');
      }
    }
  } else {
    alert('학습할 카드가 없습니다.');
  }
  return;
}
```

#### 추가 메서드 필요 (선택사항)
- `Card.getNextReviewCards(deckId)`: 다음 복습 예정 카드 조회
- `Card.getNewCards(deckId)`: 아직 학습하지 않은 새 카드 조회

---

### 10단계: 학습 통계 표시 (선택사항)

**목적**: 대시보드에 학습 진행 상황 표시

**작업 내용**:
- `src/components/Dashboard.jsx`에 통계 표시 추가:

#### 통계 데이터 조회
```javascript
const [studyStats, setStudyStats] = useState({
  dueToday: 0,
  dueNext: 0,
  streak: 0
});

useEffect(() => {
  async function loadStats() {
    if (decks.length > 0) {
      // 모든 덱의 복습 대기 카드 수 집계
      let totalDue = 0;
      for (const deck of decks) {
        const dueCards = await cardAPI.getDueCards(deck.id);
        totalDue += dueCards.length;
      }
      setStudyStats(prev => ({ ...prev, dueToday: totalDue }));
    }
  }
  loadStats();
}, [decks]);
```

#### 대시보드에 통계 카드 추가
- 오늘 복습할 카드 수
- 다음 복습 예정 카드 수
- 학습 연속 일수

---

## 구현 순서 요약

1. ✅ **데이터베이스 스키마 확장** (1단계)
2. ✅ **SM2 알고리즘 서비스 구현** (2단계)
3. ✅ **Card 모델 확장** (3단계)
4. ✅ **IPC 핸들러 추가** (4단계)
5. ✅ **자동 학습 시작 로직** (5단계)
6. ✅ **StudyMode 컴포넌트 수정** (6단계)
7. ✅ **Flashcard에 평가 기능 추가** (7단계)
8. ✅ **복습 카드 정렬** (8단계)
9. ✅ **빈 복습 카드 처리** (9단계)
10. ⚠️ **학습 통계 표시** (10단계 - 선택사항)

---

## 주요 파일 수정 목록

### 백엔드 (Main Process)
- `database/db.js` - 스키마 확장
- `services/sm2Service.js` - **신규 파일**
- `models/Card.js` - SM2 메서드 추가
- `handlers/cardHandlers.js` - IPC 핸들러 추가

### 프론트엔드 (Renderer Process)
- `src/api.js` - API 함수 추가
- `src/App.jsx` - 자동 학습 시작 로직
- `src/components/StudyMode.jsx` - 자동 시작 모드 지원
- `src/components/Dashboard.jsx` - 통계 표시 (선택사항)

---

## 참고 문서

- `docs/SM2_ALGORITHM.md` - SM2 알고리즘 상세 설명
- `docs/DATABASE_DESIGN.md` - 데이터베이스 설계 문서
- `docs/SM2_EXAM_PREPARATION.md` - SM2 구현 예시
- `docs/SM2_EXAM_SCENARIOS.md` - SM2 시나리오 예시

---

## 주의사항

1. **데이터 마이그레이션**: 기존 카드 데이터에 SM2 필드를 추가할 때 기본값으로 초기화됨
2. **성능**: `getDueCards()` 쿼리에 인덱스 추가 고려 (`next_review_at` 필드)
3. **에러 처리**: 각 단계에서 적절한 에러 처리 및 사용자 피드백 필요
4. **테스트**: 각 단계별로 단위 테스트 및 통합 테스트 권장

---

## 추가 개선 사항 (향후)

- 학습 세션 통계 저장 및 분석
- 학습 목표 설정 및 달성률 추적
- 복습 알림 기능
- 학습 히스토리 시각화
- 개인화된 학습 계획 생성
