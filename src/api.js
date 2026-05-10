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
  getByDeckId: (deckId) => ipcRenderer.invoke('card:getByDeckId', deckId),
  getById: (id) => ipcRenderer.invoke('card:getById', id),
  create: (packId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) => ipcRenderer.invoke('card:create', packId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion),
  update: (id, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) => ipcRenderer.invoke('card:update', id, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion),
  delete: (id) => ipcRenderer.invoke('card:delete', id),
  // SM2 알고리즘 관련
  review: (cardId, quality) => ipcRenderer.invoke('card:review', cardId, quality),
  getDueCards: (packId) => ipcRenderer.invoke('card:getDueCards', packId),
  getDueCardsByDeckId: (deckId) => ipcRenderer.invoke('card:getDueCardsByDeckId', deckId),
  resetAll: () => ipcRenderer.invoke('card:resetAll'), // 모든 카드의 SM2 데이터 초기화
  // 이미지 관련
  uploadImage: (sourcePath, cardId) => ipcRenderer.invoke('card:uploadImage', sourcePath, cardId), // 이미지 파일 업로드 및 저장
  // 즐겨찾기 관련
  toggleFavorite: (cardId) => ipcRenderer.invoke('card:toggleFavorite', cardId), // 즐겨찾기 토글
  getFavorites: () => ipcRenderer.invoke('card:getFavorites'), // 즐겨찾기된 모든 카드 조회
  // 암기 모드 관련
  setMemorizationStatus: (cardId, status) => ipcRenderer.invoke('card:setMemorizationStatus', cardId, status)
};

// CSV 관련 API
export const csvAPI = {
  selectFile: () => ipcRenderer.invoke('csv:selectFile'), // CSV 파일 선택 다이얼로그를 연다.
  selectSavePath: (defaultFileName) => ipcRenderer.invoke('csv:selectSavePath', defaultFileName), // CSV 파일 저장 경로 선택 다이얼로그를 연다.
  connect: (packId, csvPath) => ipcRenderer.invoke('csv:connect', packId, csvPath), // Pack에 CSV 파일을 연결한다 (파일감시)
  disconnect: (packId) => ipcRenderer.invoke('csv:disconnect', packId), // CSV 파일 연결을 해제한다. 
  sync: (packId) => ipcRenderer.invoke('csv:sync', packId), // CSV 파일을 수동으로 다시 읽어 동기화한다.
  generateAndConnect: (packId, csvPath) => ipcRenderer.invoke('csv:generateAndConnect', packId, csvPath), // CSV 파일을 생성하고 연결한다.
  // CSV 동기화 완료 이벤트 수신 (callback: (packId) => void), 해제 함수 반환
  onSynced: (callback) => {
    const { ipcRenderer: ipc } = require('electron');
    const handler = (_event, data) => callback(data.packId);
    ipc.on('csv:synced', handler);
    return () => ipc.removeListener('csv:synced', handler);
  }
};

// Gallery 관련 API
export const galleryAPI = {
  selectImage: () => ipcRenderer.invoke('gallery:selectImage') // 이미지 파일 선택 다이얼로그를 연다.
};

// System 관련 API
export const systemAPI = {
  openExternal: (url) => ipcRenderer.invoke('system:openExternal', url), // 외부 URL을 기본 브라우저에서 엽니다.
  selectImageFile: () => ipcRenderer.invoke('system:selectImageFile'), // 이미지 파일 선택 다이얼로그를 엽니다.
  getImageAbsolutePath: (imagePath) => ipcRenderer.invoke('system:getImageAbsolutePath', imagePath) // 이미지 절대 경로 가져오기
};
