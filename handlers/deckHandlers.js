const { ipcMain } = require('electron');
const Deck = require('../models/Deck');

function setupDeckHandlers() {
  ipcMain.handle('deck:getAll', () => {
    return Deck.getAll();
  });

  ipcMain.handle('deck:getById', (event, id) => {
    return Deck.getById(id);
  });

  ipcMain.handle('deck:create', (event, name, description) => {
    return Deck.create(name, description);
  });

  ipcMain.handle('deck:update', (event, id, name, description) => {
    return Deck.update(id, name, description);
  });

  ipcMain.handle('deck:delete', (event, id) => {
    return Deck.delete(id);
  });
}

module.exports = setupDeckHandlers;

