const { ipcMain } = require('electron');
const Card = require('../models/Card');
const csvSyncService = require('../services/csvSyncService');

function setupCardHandlers() {
  ipcMain.handle('card:getByPackId', (event, packId) => {
    return Card.getByPackId(packId);
  });

  ipcMain.handle('card:getById', (event, id) => {
    return Card.getById(id);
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

  ipcMain.handle('card:create', (event, packId, front, back, cardType, word, pronounce, mean, example, exampleMean) => {
    const result = Card.create(packId, front, back, cardType, word, pronounce, mean, example, exampleMean);
    // CSV 연동된 Pack이면 CSV 파일에도 반영
    csvSyncService.onCardChanged(packId);
    return result;
  });

  ipcMain.handle('card:update', (event, id, front, back, cardType, word, pronounce, mean, example, exampleMean) => {
    const card = Card.getById(id);
    const result = Card.update(id, front, back, cardType, word, pronounce, mean, example, exampleMean);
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
}

module.exports = setupCardHandlers;

