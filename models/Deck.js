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
  static create(name, description = null) {
    const result = db.prepare(`
      INSERT INTO decks (name, description) 
      VALUES (?, ?)
    `).run(name, description);
    
    return this.getById(result.lastInsertRowid);
  }

  // 덱 수정
  static update(id, name, description = null) {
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

