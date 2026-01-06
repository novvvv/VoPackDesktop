# 데이터베이스 설계 문서

## Electron 로컬 데이터베이스 옵션

### 추천: SQLite (better-sqlite3)
**장점:**
- 파일 기반, 가볍고 빠름
- SQL 쿼리 지원 (관계형 데이터에 적합)
- Electron과 잘 통합됨
- 덱→팩→카드 같은 계층 구조에 적합
- 트랜잭션 지원

**설치:**
```bash
npm install better-sqlite3
```

**대안:**
1. **NeDB** - JSON 파일 기반, NoSQL 스타일
2. **Lowdb** - 작은 JSON 파일 기반, 매우 가벼움
3. **IndexedDB** - 브라우저 내장, 비동기 API

---

## 데이터 구조 설계

### 계층 구조
```
Deck (덱)
  └── Pack (팩)
      └── Card (카드)
```

### 데이터베이스 스키마

#### 1. decks 테이블
```sql
CREATE TABLE decks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**필드:**
- `id`: 고유 식별자
- `name`: 덱 이름 (예: "일본어 학습 덱")
- `description`: 덱 설명
- `created_at`: 생성일자
- `updated_at`: 수정일자

#### 2. packs 테이블
```sql
CREATE TABLE packs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
);
```

**필드:**
- `id`: 고유 식별자
- `deck_id`: 소속 덱 ID (외래키)
- `name`: 팩 이름
- `description`: 팩 설명
- `created_at`: 생성일자
- `updated_at`: 수정일자

#### 3. cards 테이블
```sql
CREATE TABLE cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pack_id INTEGER NOT NULL,
  front TEXT NOT NULL,
  back TEXT,
  card_type TEXT DEFAULT 'basic', -- 'basic', 'cloze', 'reverse'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pack_id) REFERENCES packs(id) ON DELETE CASCADE
);
```

**필드:**
- `id`: 고유 식별자
- `pack_id`: 소속 팩 ID (외래키)
- `front`: 카드 앞면 내용
- `back`: 카드 뒷면 내용
- `card_type`: 카드 타입 ('basic', 'cloze', 'reverse')
- `created_at`: 생성일자
- `updated_at`: 수정일자

---

## 프로젝트 구조 제안

```
VoPackDeskTop/
├── main.js                 # Electron 메인 프로세스
├── index.html              # 렌더러 프로세스 HTML
├── styles.css              # 스타일시트
├── package.json
│
├── database/
│   ├── db.js              # 데이터베이스 연결 및 초기화
│   └── schema.sql         # 스키마 정의
│
├── models/
│   ├── Deck.js            # Deck 모델 (CRUD)
│   ├── Pack.js            # Pack 모델 (CRUD)
│   └── Card.js            # Card 모델 (CRUD)
│
├── services/
│   └── dataService.js     # 데이터 조회/변경 서비스
│
└── renderer/
    ├── renderer.js        # 렌더러 프로세스 스크립트
    └── ui.js              # UI 업데이트 로직
```

---

## 데이터 흐름

### 1. 덱 목록 조회
```
사이드바 클릭 → renderer.js → IPC → main.js → Deck.getAll() → SQLite → 반환
```

### 2. 덱 선택
```
덱 클릭 → renderer.js → IPC → main.js → 
  - Deck.getById(id) → 덱 정보
  - Pack.getByDeckId(deckId) → 팩 목록
  → UI 업데이트
```

### 3. 덱 생성
```
덱 추가 버튼 → renderer.js → IPC → main.js → Deck.create(data) → SQLite 저장
```

### 4. 팩 생성
```
팩 추가 버튼 → renderer.js → IPC → main.js → Pack.create({deckId, ...}) → SQLite 저장
```

### 5. 카드 생성
```
카드 추가 버튼 → renderer.js → IPC → main.js → Card.create({packId, ...}) → SQLite 저장
```

---

## IPC (Inter-Process Communication) 구조

### main.js에서 처리할 IPC 이벤트
```javascript
// 덱 관련
ipcMain.handle('deck:getAll', ...)
ipcMain.handle('deck:getById', ...)
ipcMain.handle('deck:create', ...)
ipcMain.handle('deck:update', ...)
ipcMain.handle('deck:delete', ...)

// 팩 관련
ipcMain.handle('pack:getByDeckId', ...)
ipcMain.handle('pack:create', ...)
ipcMain.handle('pack:update', ...)
ipcMain.handle('pack:delete', ...)

// 카드 관련
ipcMain.handle('card:getByPackId', ...)
ipcMain.handle('card:create', ...)
ipcMain.handle('card:update', ...)
ipcMain.handle('card:delete', ...)
```

---

## 데이터베이스 파일 위치

```
macOS: ~/Library/Application Support/VoPack Desktop/database.db
Windows: %APPDATA%/VoPack Desktop/database.db
Linux: ~/.config/VoPack Desktop/database.db
```

`app.getPath('userData')`를 사용하여 플랫폼별 경로 자동 설정

---

## 구현 순서 제안

1. **데이터베이스 설정**
   - better-sqlite3 설치
   - db.js 생성 (연결 및 초기화)
   - schema.sql 실행

2. **모델 생성**
   - Deck.js (기본 CRUD)
   - Pack.js (기본 CRUD)
   - Card.js (기본 CRUD)

3. **IPC 통신 설정**
   - main.js에 IPC 핸들러 추가
   - renderer.js에 IPC 호출 함수 추가

4. **UI 연동**
   - 사이드바 덱 목록 동적 로드
   - 덱 선택 시 메인 영역 업데이트
   - 덱/팩/카드 생성 UI 추가

