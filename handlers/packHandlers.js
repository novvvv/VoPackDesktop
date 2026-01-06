const { ipcMain } = require('electron');
const Pack = require('../models/Pack');

function setupPackHandlers() {
  ipcMain.handle('pack:getByDeckId', (event, deckId) => {
    return Pack.getByDeckId(deckId);
  });

  ipcMain.handle('pack:getById', (event, id) => {
    return Pack.getById(id);
  });

  ipcMain.handle('pack:create', (event, deckId, name, description) => {
    return Pack.create(deckId, name, description);
  });

  ipcMain.handle('pack:update', (event, id, name, description) => {
    return Pack.update(id, name, description);
  });

  ipcMain.handle('pack:delete', (event, id) => {
    return Pack.delete(id);
  });
}

module.exports = setupPackHandlers;

