const { app, BrowserWindow } = require('electron');
const path = require('path');

// 데이터베이스 초기화
require('./database/db');

// IPC 핸들러 불러오기
const setupAllHandlers = require('./handlers');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.loadFile('dist/index.html');
  
  // 개발자 도구 열기 (디버깅용)
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  
  setupAllHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

