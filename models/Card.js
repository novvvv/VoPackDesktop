const db = require('../database/db');

class Card {
  // 특정 팩의 모든 카드 조회
  static getByPackId(packId) {
    return db.prepare(`
      SELECT * FROM cards 
      WHERE pack_id = ? 
      ORDER BY created_at DESC
    `).all(packId);
  }

  // 특정 카드 조회
  static getById(id) {
    return db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  }

  // 카드 생성 (Basic 타입)
  static create(packId, front, back = null, cardType = 'basic', word = null, pronounce = null, mean = null, example = null, exampleMean = null) {
    const result = db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type, word, pronounce, mean, example, example_mean) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(packId, front, back, cardType, word, pronounce, mean, example, exampleMean);
    
    return this.getById(result.lastInsertRowid);
  }

  // 카드 수정
  static update(id, front, back = null, cardType = 'basic', word = null, pronounce = null, mean = null, example = null, exampleMean = null) {
    db.prepare(`
      UPDATE cards 
      SET front = ?, back = ?, card_type = ?, word = ?, pronounce = ?, mean = ?, example = ?, example_mean = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(front, back, cardType, word, pronounce, mean, example, exampleMean, id);
    
    return this.getById(id);
  }

  // 카드 삭제
  static delete(id) {
    return db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  }
}

module.exports = Card;

