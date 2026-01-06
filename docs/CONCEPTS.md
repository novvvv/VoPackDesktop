# Electron 개념 설명

## IPC (Inter-Process Communication)란?

**IPC = 프로세스 간 통신**

Electron 앱은 **두 개의 프로세스**로 나뉩니다:

### 1. 메인 프로세스 (Main Process) - `main.js`
- **역할**: 앱의 생명주기 관리, 창 생성, **데이터베이스 접근**
- **특징**: Node.js 환경, 파일 시스템/데이터베이스 직접 접근 가능
- **위치**: `main.js` 파일

### 2. 렌더러 프로세스 (Renderer Process) - `index.html`
- **역할**: UI 표시, 사용자 인터랙션 처리
- **특징**: 브라우저 환경 (HTML/CSS/JavaScript), 보안상 DB 직접 접근 불가
- **위치**: `index.html` + JavaScript 파일들

### 왜 IPC가 필요한가?

```
렌더러 프로세스 (UI)  ❌  데이터베이스 직접 접근 불가
         ↓
      IPC 통신
         ↓
메인 프로세스 (main.js)  ✅  데이터베이스 접근 가능
```

**보안상의 이유로** 렌더러 프로세스는 데이터베이스에 직접 접근할 수 없습니다.
대신 **IPC를 통해 메인 프로세스에 요청**하고, 메인 프로세스가 DB 작업을 수행한 후 결과를 반환합니다.

### IPC 동작 예시

#### 1. 렌더러 프로세스에서 덱 목록 요청
```javascript
// renderer.js (index.html에서 실행되는 스크립트)
const { ipcRenderer } = require('electron');

// 메인 프로세스에 덱 목록 요청
const decks = await ipcRenderer.invoke('deck:getAll');
console.log(decks); // [{id: 1, name: "일본어 학습 덱", ...}, ...]
```

#### 2. 메인 프로세스에서 요청 처리
```javascript
// main.js
const { ipcMain } = require('electron');
const Deck = require('./models/Deck');

// 렌더러 프로세스의 요청을 받아서 처리
ipcMain.handle('deck:getAll', async () => {
  const decks = await Deck.getAll(); // DB에서 덱 목록 조회
  return decks; // 렌더러 프로세스로 결과 반환
});
```

### IPC 흐름도

```
[사용자가 덱 클릭]
        ↓
[renderer.js] 
  ipcRenderer.invoke('deck:getById', 1)
        ↓
[IPC 통신]
        ↓
[main.js]
  ipcMain.handle('deck:getById', ...)
        ↓
[Deck.js 모델]
  DB.query('SELECT * FROM decks WHERE id = ?', [1])
        ↓
[SQLite 데이터베이스]
        ↓
[결과 반환]
  Deck.js → main.js → IPC → renderer.js → UI 업데이트
```

---

## 모델 (Model)이란?

**모델 = 데이터베이스 테이블을 다루는 코드**

데이터베이스의 각 테이블(decks, packs, cards)에 대해 **CRUD 작업**을 수행하는 함수들을 모아놓은 파일입니다.

### CRUD란?
- **C**reate: 생성
- **R**ead: 조회
- **U**pdate: 수정
- **D**elete: 삭제

### 모델 예시: Deck.js

```javascript
// models/Deck.js
const db = require('../database/db');

class Deck {
  // 모든 덱 조회
  static getAll() {
    return db.prepare('SELECT * FROM decks ORDER BY created_at DESC').all();
  }

  // 특정 덱 조회
  static getById(id) {
    return db.prepare('SELECT * FROM decks WHERE id = ?').get(id);
  }

  // 덱 생성
  static create(name, description) {
    const result = db.prepare(`
      INSERT INTO decks (name, description) 
      VALUES (?, ?)
    `).run(name, description);
    
    return this.getById(result.lastInsertRowid);
  }

  // 덱 수정
  static update(id, name, description) {
    db.prepare(`
      UPDATE decks 
      SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(name, description, id);
    
    return this.getById(id);
  }

  // 덱 삭제
  static delete(id) {
    return db.prepare('DELETE FROM decks WHERE id = ?').run(id);
  }
}

module.exports = Deck;
```

### 모델 사용 예시

```javascript
// main.js에서 사용
const Deck = require('./models/Deck');

// 덱 목록 가져오기
const allDecks = Deck.getAll();

// 새 덱 생성
const newDeck = Deck.create('일본어 학습 덱', '일본어 단어를 학습하는 덱입니다');

// 덱 수정
Deck.update(1, '일본어 초급 덱', '수정된 설명');

// 덱 삭제
Deck.delete(1);
```

---

## 전체 구조 요약

```
┌─────────────────────────────────────┐
│   렌더러 프로세스 (UI)              │
│   - index.html                     │
│   - renderer.js                    │
│   - UI 업데이트                     │
└──────────────┬──────────────────────┘
               │ IPC 통신
               ↓
┌─────────────────────────────────────┐
│   메인 프로세스                      │
│   - main.js                         │
│   - IPC 핸들러 (ipcMain.handle)     │
└──────────────┬──────────────────────┘
               │
               ↓
┌─────────────────────────────────────┐
│   모델 (Models)                     │
│   - Deck.js (덱 CRUD)               │
│   - Pack.js (팩 CRUD)               │
│   - Card.js (카드 CRUD)             │
└──────────────┬──────────────────────┘
               │
               ↓
┌─────────────────────────────────────┐
│   데이터베이스                       │
│   - database/db.js (연결)            │
│   - SQLite (better-sqlite3)         │
└─────────────────────────────────────┘
```

---

## 요약

1. **IPC**: 메인 프로세스와 렌더러 프로세스 간 통신 방법
2. **모델**: 데이터베이스 테이블을 다루는 CRUD 함수들의 모음
3. **데이터 흐름**: UI → IPC → 모델 → 데이터베이스

