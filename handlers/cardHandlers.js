const { ipcMain } = require('electron');
const Card = require('../models/Card');
const csvSyncService = require('../services/csvSyncService');
const imageService = require('../services/imageService');

function setupCardHandlers() {
  ipcMain.handle('card:getByPackId', (event, packId) => {
    return Card.getByPackId(packId);
  });

  ipcMain.handle('card:getById', (event, id) => {
    return Card.getById(id);
  });

  ipcMain.handle('card:getByDeckId', (event, deckId) => {
    return Card.getByDeckId(deckId);
  });

  // SM2 복습 처리
  ipcMain.handle('card:review', (event, cardId, quality) => {
    const updatedCard = Card.review(cardId, quality);
    // CSV 연동된 Pack이면 CSV 파일에도 반영
    if (updatedCard) {
      csvSyncService.onCardChanged(updatedCard.pack_id);
    }
    return updatedCard;
  });

  // 특정 팩의 복습할 카드 목록 조회
  ipcMain.handle('card:getDueCards', (event, packId) => {
    return Card.getDueCards(packId);
  });

  // 특정 덱의 복습할 카드 목록 조회
  ipcMain.handle('card:getDueCardsByDeckId', (event, deckId) => {
    return Card.getDueCardsByDeckId(deckId);
  });

  ipcMain.handle('card:create', (event, packId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) => {
    const result = Card.create(packId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion);
    // CSV 연동된 Pack이면 CSV 파일에도 반영
    csvSyncService.onCardChanged(packId);
    return result;
  });

  ipcMain.handle('card:update', (event, id, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) => {
    const card = Card.getById(id);
    
    // 기존 이미지가 있고 새 이미지가 다르면 기존 이미지 삭제
    if (card && card.image_path && card.image_path !== imagePath) {
      imageService.deleteCardImage(card.image_path);
    }
    
    const result = Card.update(id, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion);
    // CSV 연동된 Pack이면 CSV 파일에도 반영
    if (card) {
      csvSyncService.onCardChanged(card.pack_id);
    }
    return result;
  });

  ipcMain.handle('card:delete', (event, id) => {
    const card = Card.getById(id);
    const result = Card.delete(id);
    // CSV 연동된 Pack이면 CSV 파일에도 반영
    if (card) {
      csvSyncService.onCardChanged(card.pack_id);
    }
    return result;
  });

  // 모든 카드의 SM2 학습 데이터 초기화
  ipcMain.handle('card:resetAll', (event) => {
    const count = Card.resetAll();
    return { success: true, count };
  });

  // 이미지 파일 업로드 및 저장
  ipcMain.handle('card:uploadImage', async (event, sourcePath, cardId) => {
    try {
      if (!sourcePath || !cardId) {
        throw new Error('이미지 경로와 카드 ID가 필요합니다.');
      }
      
      const imagePath = imageService.saveCardImage(sourcePath, cardId);
      return { success: true, imagePath };
    } catch (error) {
      console.error('이미지 업로드 실패:', error);
      return { success: false, error: error.message };
    }
  });

  // 즐겨찾기 토글
  ipcMain.handle('card:toggleFavorite', (event, cardId) => {
    return Card.toggleFavorite(cardId);
  });

  // 즐겨찾기된 모든 카드 조회
  ipcMain.handle('card:getFavorites', (event) => {
    return Card.getFavorites();
  });

  ipcMain.handle('card:setMemorizationStatus', (event, cardId, status) => {
    try {
      const updated = Card.setMemorizationStatus(cardId, status);
      console.log(`[card:setMemorizationStatus] card#${cardId} -> ${status} (saved=${updated && updated.memorization_status})`);
      return updated;
    } catch (err) {
      console.error(`[card:setMemorizationStatus] failed card#${cardId} status=${status}`, err);
      throw err;
    }
  });
}

module.exports = setupCardHandlers;

