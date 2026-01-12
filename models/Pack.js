const db = require('../database/db');

class Pack {
  // 특정 덱의 모든 팩 조회
  static getByDeckId(deckId) {
    return db.prepare(`
      SELECT * FROM packs 
      WHERE deck_id = ? 
      ORDER BY created_at DESC
    `).all(deckId);
  }

  // 특정 팩 조회
  static getById(id) {
    return db.prepare('SELECT * FROM packs WHERE id = ?').get(id);
  }

  // 팩 생성
  static create(deckId, name, description = null) {
    const result = db.prepare(`
      INSERT INTO packs (deck_id, name, description) 
      VALUES (?, ?, ?)
    `).run(deckId, name, description);
    
    return this.getById(result.lastInsertRowid);
  }

  // 팩 수정
  static update(id, name, description = null) {
    db.prepare(`
      UPDATE packs 
      SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(name, description, id);
    
    return this.getById(id);
  }

  // CSV 경로 설정
  static setCSVPath(id, csvPath) {
    db.prepare(`
      UPDATE packs 
      SET csv_path = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(csvPath, id);
    
    return this.getById(id);
  }

  // CSV 경로 제거
  static removeCSVPath(id) {
    db.prepare(`
      UPDATE packs 
      SET csv_path = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(id);
    
    return this.getById(id);
  }

  // 팩 삭제
  static delete(id) {
    return db.prepare('DELETE FROM packs WHERE id = ?').run(id);
  }
}

module.exports = Pack;

