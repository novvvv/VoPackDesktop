const { ipcRenderer } = require('electron');

// Deck 관련 API
export const deckAPI = {
  getAll: () => ipcRenderer.invoke('deck:getAll'),
  getById: (id) => ipcRenderer.invoke('deck:getById', id),
  create: (name, description) => ipcRenderer.invoke('deck:create', name, description),
  update: (id, name, description) => ipcRenderer.invoke('deck:update', id, name, description),
  delete: (id) => ipcRenderer.invoke('deck:delete', id)
};

// Pack 관련 API
export const packAPI = {
  getByDeckId: (deckId) => ipcRenderer.invoke('pack:getByDeckId', deckId),
  getById: (id) => ipcRenderer.invoke('pack:getById', id),
  create: (deckId, name, description, type) => ipcRenderer.invoke('pack:create', deckId, name, description, type),
  update: (id, name, description, type) => ipcRenderer.invoke('pack:update', id, name, description, type),
  delete: (id) => ipcRenderer.invoke('pack:delete', id)
};

// Card 관련 API
export const cardAPI = {
  getByPackId: (packId) => ipcRenderer.invoke('card:getByPackId', packId),
  getById: (id) => ipcRenderer.invoke('card:getById', id),
  create: (packId, front, back, cardType, word, pronounce, mean, example, exampleMean) => ipcRenderer.invoke('card:create', packId, front, back, cardType, word, pronounce, mean, example, exampleMean),
  update: (id, front, back, cardType, word, pronounce, mean, example, exampleMean) => ipcRenderer.invoke('card:update', id, front, back, cardType, word, pronounce, mean, example, exampleMean),
  delete: (id) => ipcRenderer.invoke('card:delete', id)
};

// CSV 관련 API
export const csvAPI = {
  selectFile: () => ipcRenderer.invoke('csv:selectFile'), // CSV 파일 선택 다이얼로그를 연다.
  connect: (packId, csvPath) => ipcRenderer.invoke('csv:connect', packId, csvPath), // Pack에 CSV 파일을 연결한다 (파일감시))
  disconnect: (packId) => ipcRenderer.invoke('csv:disconnect', packId), // CSV 파일 연결을 해제한다. 
  sync: (packId) => ipcRenderer.invoke('csv:sync', packId) // CSV 파일을 수동으로 다시 읽어 동기화한다. 
};

// Gallery 관련 API
export const galleryAPI = {
  selectImage: () => ipcRenderer.invoke('gallery:selectImage') // 이미지 파일 선택 다이얼로그를 연다.
};
