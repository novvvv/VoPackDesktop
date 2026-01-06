function seedDatabase(db) {
  // 덱 데이터 확인
  const deckCount = db.prepare('SELECT COUNT(*) as count FROM decks').get();
  
  // 데이터가 없을 때만 초기 데이터 삽입
  if (deckCount.count === 0) {
    console.log('초기 데이터 삽입 중...');
    
    // 기본 덱 생성
    const deck1 = db.prepare(`
      INSERT INTO decks (name, description) 
      VALUES (?, ?)
    `).run('일본어 학습 덱', '일본어 단어와 문법을 학습하는 덱');
    
    const deck2 = db.prepare(`
      INSERT INTO decks (name, description) 
      VALUES (?, ?)
    `).run('영어 단어장', '영어 단어를 외우는 덱');
    
    const deck3 = db.prepare(`
      INSERT INTO decks (name, description) 
      VALUES (?, ?)
    `).run('프로그래밍 개념', '프로그래밍 관련 개념을 정리한 덱');
    
    // 각 덱에 기본 팩 생성
    const pack1 = db.prepare(`
      INSERT INTO packs (deck_id, name, description) 
      VALUES (?, ?, ?)
    `).run(deck1.lastInsertRowid, '일본어 기초 단어', '일본어 기초 단어 모음');
    
    const pack2 = db.prepare(`
      INSERT INTO packs (deck_id, name, description) 
      VALUES (?, ?, ?)
    `).run(deck1.lastInsertRowid, '일본어 문법', '일본어 문법 정리');
    
    const pack3 = db.prepare(`
      INSERT INTO packs (deck_id, name, description) 
      VALUES (?, ?, ?)
    `).run(deck2.lastInsertRowid, '영어 단어 1000', '자주 쓰는 영어 단어');
    
    // 샘플 카드 생성
    db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type) 
      VALUES (?, ?, ?, ?)
    `).run(pack1.lastInsertRowid, 'こんにちは', '안녕하세요', 'basic');
    
    db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type) 
      VALUES (?, ?, ?, ?)
    `).run(pack1.lastInsertRowid, 'ありがとう', '감사합니다', 'basic');
    
    db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type) 
      VALUES (?, ?, ?, ?)
    `).run(pack3.lastInsertRowid, 'Hello', '안녕하세요', 'basic');
    
    db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type) 
      VALUES (?, ?, ?, ?)
    `).run(pack3.lastInsertRowid, 'Thank you', '감사합니다', 'basic');
    
    console.log('초기 데이터 삽입 완료');
  } else {
    console.log('이미 데이터가 존재합니다. seed를 건너뜁니다.');
  }
}

module.exports = seedDatabase;

