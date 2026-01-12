const { ipcMain } = require('electron');
const fs = require('fs');
const Pack = require('../models/Pack');

// CSV 파일 존재 여부 확인 함수
function checkCSVExists(pack) {
  if (!pack) return pack;
  if (pack.csv_path) {
    pack.csv_exists = fs.existsSync(pack.csv_path);
  } else {
    pack.csv_exists = null; // 연동 안됨
  }
  return pack;
}

function setupPackHandlers() {
  ipcMain.handle('pack:getByDeckId', (event, deckId) => {
    const packs = Pack.getByDeckId(deckId);
    return packs.map(checkCSVExists);
  });

  ipcMain.handle('pack:getById', (event, id) => {
    const pack = Pack.getById(id);
    return checkCSVExists(pack);
  });

  ipcMain.handle('pack:create', (event, deckId, name, description, type) => {
    return Pack.create(deckId, name, description, type);
  });

  ipcMain.handle('pack:update', (event, id, name, description, type) => {
    return Pack.update(id, name, description, type);
  });

  ipcMain.handle('pack:delete', (event, id) => {
    return Pack.delete(id);
  });
}

module.exports = setupPackHandlers;

