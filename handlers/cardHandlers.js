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
}

module.exports = setupCardHandlers;

