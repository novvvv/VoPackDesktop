const db = require('../database/db');
const sm2Service = require('../services/sm2Service');
const imageService = require('../services/imageService');
const { randomUUID } = require('crypto');

class Card {
  // 특정 팩의 모든 카드 조회
  static getByPackId(packId) {
    return db.prepare(`
      SELECT * FROM cards 
      WHERE pack_id = ? 
      ORDER BY created_at ASC, id ASC
    `).all(packId);
  }

  // 특정 덱의 모든 카드 조회
  static getByDeckId(deckId) {
    return db.prepare(`
      SELECT c.*, p.name AS pack_name
      FROM cards c
      JOIN packs p ON c.pack_id = p.id
      WHERE p.deck_id = ?
      ORDER BY c.created_at DESC
    `).all(deckId);
  }

  // 특정 카드 조회
  static getById(id) {
    return db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  }

  // UUID로 카드 조회
  static getByUuid(uuid) {
    return db.prepare('SELECT * FROM cards WHERE uuid = ?').get(uuid);
  }

  // 카드 생성 (Basic 타입)
  static create(packId, front, back = null, cardType = 'basic', word = null, pronounce = null, mean = null, example = null, exampleMean = null, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) {
    // UUID 생성
    const uuid = randomUUID();
    
    // 로컬 시간을 SQLite DATETIME 형식(YYYY-MM-DD HH:MM:SS)으로 명시적으로 설정
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const localDateTime = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

    const result = db.prepare(`
      INSERT INTO cards (uuid, pack_id, front, back, card_type, word, pronounce, mean, example, example_mean, image_path, title, content_json, card_schema_version, created_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuid,
      packId,
      front,
      back,
      cardType,
      word,
      pronounce,
      mean,
      example,
      exampleMean,
      imagePath,
      title,
      contentJson,
      cardSchemaVersion,
      localDateTime
    );

    return this.getById(result.lastInsertRowid);
  }

  // 카드 수정
  static update(id, front, back = null, cardType = 'basic', word = null, pronounce = null, mean = null, example = null, exampleMean = null, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) {
    db.prepare(`
      UPDATE cards 
      SET front = ?, back = ?, card_type = ?, word = ?, pronounce = ?, mean = ?, example = ?, example_mean = ?, image_path = ?, title = ?, content_json = ?, card_schema_version = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion, id);

    return this.getById(id);
  }

  // 카드 삭제
  static delete(id) {
    // 삭제 전에 이미지 경로 확인
    const card = this.getById(id);
    if (card && card.image_path) {
      // 이미지 파일도 함께 삭제
      imageService.deleteCardImage(card.image_path);
    }
    
    return db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  }

  // 카드 복습 처리 (SM2 알고리즘 적용)
  static review(cardId, quality) {

    // 카드 조회
    const card = this.getById(cardId);

    if (!card) {
      throw new Error('Card not found');
    }

    // SM2 알고리즘으로 복습 결과 계산
    const sm2Result = sm2Service.calculateSM2(card, quality);

    // 데이터베이스 업데이트
    db.prepare(`
      UPDATE cards 
      SET interval = ?,
          ease_factor = ?,
          repetitions = ?,
          last_reviewed_at = ?,
          next_review_at = ?,
          quality = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      sm2Result.interval,
      sm2Result.ease_factor,
      sm2Result.repetitions,
      sm2Result.last_reviewed_at,
      sm2Result.next_review_at,
      sm2Result.quality,
      cardId
    );

    return this.getById(cardId);
  }

  // 특정 팩의 복습할 카드 목록 조회
  static getDueCards(packId) {
    const cards = this.getByPackId(packId);
    return cards.filter(card => sm2Service.isDueForReview(card));
  }

  // 특정 덱의 모든 복습할 카드 목록 조회
  static getDueCardsByDeckId(deckId) {
    // packs 테이블에서 deck_id로 팩 목록 조회
    const packs = db.prepare(`
      SELECT id FROM packs WHERE deck_id = ?
    `).all(deckId);

    // 각 팩의 복습할 카드들을 수집
    const dueCards = [];
    for (const pack of packs) {
      const cards = this.getDueCards(pack.id);
      dueCards.push(...cards);
    }

    return dueCards;
  }

  // 암기 상태 업데이트 (1: 외움, 0: 안외움)
  static setMemorizationStatus(cardId, status) {
    if (status !== 0 && status !== 1) {
      throw new Error('Memorization status must be 0 or 1');
    }
    db.prepare(`
      UPDATE cards
      SET memorization_status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, cardId);
    return this.getById(cardId);
  }

  // 모든 카드의 SM2 학습 데이터 초기화
  static resetAll() {
    const result = db.prepare(`
      UPDATE cards 
      SET interval = 1,
          ease_factor = 2.5,
          repetitions = 0,
          last_reviewed_at = NULL,
          next_review_at = NULL,
          quality = NULL,
          updated_at = CURRENT_TIMESTAMP
    `).run();

    return result.changes; // 초기화된 카드 수 반환
  }

  // 즐겨찾기 토글
  static toggleFavorite(cardId) {
    const card = this.getById(cardId);
    if (!card) {
      throw new Error('Card not found');
    }
    
    const newFavoriteValue = card.is_favorite ? 0 : 1;
    db.prepare(`
      UPDATE cards 
      SET is_favorite = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(newFavoriteValue, cardId);

    return this.getById(cardId);
  }

  // 즐겨찾기된 모든 카드 조회
  static getFavorites() {
    return db.prepare(`
      SELECT * FROM cards 
      WHERE is_favorite = 1 
      ORDER BY updated_at DESC
    `).all();
  }
}

module.exports = Card;

