const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');
const fs = require('fs');

// 플랫폼별 데이터베이스 파일 경로
// macOS: ~/Library/Application Support/VoPack Desktop/database.db
// Windows: %APPDATA%/VoPack Desktop/database.db
// Linux: ~/.config/VoPack Desktop/database.db
const userDataPath = app.getPath('userData');
const dbPath = path.join(userDataPath, 'database.db');

// userData 디렉토리가 없으면 생성
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

// 데이터베이스 연결
const db = new Database(dbPath);

// 외래키 제약 조건 활성화 ... 덱 삭제시 팩/카드 같이 제거 
db.pragma('foreign_keys = ON');

// 데이터베이스 초기화 (테이블 생성)
function initializeDatabase() {
  // decks 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS decks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // packs 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS packs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deck_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      type TEXT DEFAULT 'basic',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
    )
  `);

  // cards 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
      pack_id INTEGER NOT NULL,
      front TEXT NOT NULL,
      back TEXT,
      card_type TEXT DEFAULT 'basic',
      word TEXT,
      pronounce TEXT,
      mean TEXT,
      example TEXT,
      example_mean TEXT,
      interval INTEGER DEFAULT 1,
      ease_factor REAL DEFAULT 2.5,
      repetitions INTEGER DEFAULT 0,
      last_reviewed_at DATETIME,
      next_review_at DATETIME,
      quality INTEGER,
      memorization_status INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pack_id) REFERENCES packs(id) ON DELETE CASCADE
    )
  `);

  // uuid 컬럼에 UNIQUE 인덱스 생성 (새 테이블인 경우)
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cards_uuid ON cards(uuid)
  `);

  console.log('데이터베이스 초기화 완료');

  // CSV 경로 컬럼 추가 (마이그레이션 - 프로토타입)
  try {
    db.exec(`
      ALTER TABLE packs ADD COLUMN csv_path TEXT
    `);
  } catch (error) {
    // 컬럼이 이미 존재하는 경우 무시
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // packs 테이블에 type 컬럼 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE packs ADD COLUMN type TEXT DEFAULT 'basic'
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 Word 타입 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN word TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN pronounce TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN mean TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN example TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN example_mean TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // SM2 알고리즘 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN interval INTEGER DEFAULT 1
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN ease_factor REAL DEFAULT 2.5
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN repetitions INTEGER DEFAULT 0
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN last_reviewed_at DATETIME
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN next_review_at DATETIME
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN quality INTEGER
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 이미지 경로 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN image_path TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 즐겨찾기 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN is_favorite INTEGER DEFAULT 0
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 Cloze Rich 타입 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN title TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 암기 상태 필드 추가 (마이그레이션)
  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN memorization_status INTEGER DEFAULT 0
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN content_json TEXT
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  try {
    db.exec(`
      ALTER TABLE cards ADD COLUMN card_schema_version INTEGER DEFAULT 1
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column')) {
      console.error('마이그레이션 오류:', error);
    }
  }

  // cards 테이블에 uuid 컬럼 추가 (마이그레이션)
  // SQLite는 기존 데이터가 있는 테이블에 UNIQUE 컬럼을 직접 추가할 수 없으므로
  // 먼저 일반 컬럼으로 추가하고, 데이터를 채운 후 인덱스로 UNIQUE 제약 추가
  try {
    // 먼저 일반 TEXT 컬럼으로 추가
    db.exec(`
      ALTER TABLE cards ADD COLUMN uuid TEXT
    `);
    console.log('✅ uuid 컬럼 추가 완료');
  } catch (error) {
    if (error.message.includes('duplicate column')) {
      console.log('✅ uuid 컬럼 이미 존재');
    } else {
      console.error('uuid 컬럼 추가 오류:', error);
    }
  }

  // UUID가 없는 모든 카드에 UUID 생성
  try {
    const { randomUUID } = require('crypto');
    const cardsWithoutUuid = db.prepare('SELECT id FROM cards WHERE uuid IS NULL OR uuid = \'\'').all();
    const updateStmt = db.prepare('UPDATE cards SET uuid = ? WHERE id = ?');

    for (const card of cardsWithoutUuid) {
      const uuid = randomUUID();
      updateStmt.run(uuid, card.id);
    }

    if (cardsWithoutUuid.length > 0) {
      console.log(`✅ UUID가 없는 ${cardsWithoutUuid.length}개 카드에 UUID 생성 완료`);
    }
  } catch (error) {
    console.error('UUID 생성 마이그레이션 오류:', error);
  }

  // UUID 컬럼에 UNIQUE 인덱스 추가 (중복 방지)
  try {
    db.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_cards_uuid ON cards(uuid)
    `);
  } catch (error) {
    // 인덱스가 이미 존재하면 무시
  }
}

// 앱 시작 시 데이터베이스 초기화
initializeDatabase();

// 초기 데이터 삽입
const seedDatabase = require('./seed');
seedDatabase(db);

/**
 * SM2 알고리즘 마이그레이션: Quality 5단계 → 2단계 변환
 * 기존 quality 값 0-5를 0-1로 변환 (옵션 B: 3 이상을 정답으로)
 * Ease Factor는 그대로 유지
 */
function migrateQualityTo2Step() {
  try {
    const result = db.prepare(`
      UPDATE cards 
      SET quality = CASE 
        WHEN quality >= 3 THEN 1 
        WHEN quality IS NOT NULL THEN 0 
        ELSE NULL 
      END
      WHERE quality IS NOT NULL AND quality > 1
    `).run();

    if (result.changes > 0) {
      console.log(`SM2 마이그레이션: ${result.changes}개 카드의 Quality 값을 2단계로 변환했습니다.`);
    }
    return result.changes;
  } catch (error) {
    console.error('Quality 마이그레이션 중 오류:', error);
    return 0;
  }
}

// 앱 시작 시 한 번만 실행 (주석 처리하면 비활성화)
// migrateQualityTo2Step();

module.exports = db;
