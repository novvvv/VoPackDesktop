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

  // 카드 생성
  static create(packId, front, back = null, cardType = 'basic') {
    const result = db.prepare(`
      INSERT INTO cards (pack_id, front, back, card_type) 
      VALUES (?, ?, ?, ?)
    `).run(packId, front, back, cardType);
    
    return this.getById(result.lastInsertRowid);
  }

  // 카드 수정
  static update(id, front, back = null, cardType = 'basic') {
    db.prepare(`
      UPDATE cards 
      SET front = ?, back = ?, card_type = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(front, back, cardType, id);
    
    return this.getById(id);
  }

  // 카드 삭제
  static delete(id) {
    return db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  }
}

module.exports = Card;

