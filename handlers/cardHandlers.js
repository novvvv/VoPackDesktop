const { ipcMain } = require('electron');
const Card = require('../models/Card');

function setupCardHandlers() {
  ipcMain.handle('card:getByPackId', (event, packId) => {
    return Card.getByPackId(packId);
  });

  ipcMain.handle('card:getById', (event, id) => {
    return Card.getById(id);
  });

  ipcMain.handle('card:create', (event, packId, front, back, cardType) => {
    return Card.create(packId, front, back, cardType);
  });

  ipcMain.handle('card:update', (event, id, front, back, cardType) => {
    return Card.update(id, front, back, cardType);
  });

  ipcMain.handle('card:delete', (event, id) => {
    return Card.delete(id);
  });
}

module.exports = setupCardHandlers;

