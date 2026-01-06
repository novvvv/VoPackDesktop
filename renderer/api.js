const { ipcRenderer } = require('electron');

// Deck 관련 API
const deckAPI = {
  getAll: () => ipcRenderer.invoke('deck:getAll'),
  getById: (id) => ipcRenderer.invoke('deck:getById', id),
  create: (name, description) => ipcRenderer.invoke('deck:create', name, description),
  update: (id, name, description) => ipcRenderer.invoke('deck:update', id, name, description),
  delete: (id) => ipcRenderer.invoke('deck:delete', id)
};

// Pack 관련 API
const packAPI = {
  getByDeckId: (deckId) => ipcRenderer.invoke('pack:getByDeckId', deckId),
  getById: (id) => ipcRenderer.invoke('pack:getById', id),
  create: (deckId, name, description) => ipcRenderer.invoke('pack:create', deckId, name, description),
  update: (id, name, description) => ipcRenderer.invoke('pack:update', id, name, description),
  delete: (id) => ipcRenderer.invoke('pack:delete', id)
};

// Card 관련 API
const cardAPI = {
  getByPackId: (packId) => ipcRenderer.invoke('card:getByPackId', packId),
  getById: (id) => ipcRenderer.invoke('card:getById', id),
  create: (packId, front, back, cardType) => ipcRenderer.invoke('card:create', packId, front, back, cardType),
  update: (id, front, back, cardType) => ipcRenderer.invoke('card:update', id, front, back, cardType),
  delete: (id) => ipcRenderer.invoke('card:delete', id)
};

// 전역 변수로 노출 (브라우저 환경에서 사용)
if (typeof window !== 'undefined') {
  window.deckAPI = deckAPI;
  window.packAPI = packAPI;
  window.cardAPI = cardAPI;
}

// Node.js 환경에서도 사용 가능하도록
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    deckAPI,
    packAPI,
    cardAPI
  };
}

