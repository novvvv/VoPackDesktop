const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

// 데이터베이스 초기화
require('./database/db');

// IPC 핸들러 불러오기
const setupAllHandlers = require('./handlers');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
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

// 앱 시작 시 기존 CSV 파일 감시 복원
function restoreCSVWatchers() {
  try {
    const Pack = require('./models/Pack');
    const csvSyncService = require('./services/csvSyncService');
    const allPacks = Pack.getAll();

    for (const pack of allPacks) {
      if (pack.csv_path && fs.existsSync(pack.csv_path)) {
        console.log(`🔄 CSV watcher 복원: Pack ${pack.id} → ${pack.csv_path}`);
        csvSyncService.watchCSVFile(pack.csv_path, pack.id);
      }
    }
    console.log(`✅ CSV watcher 복원 완료`);
  } catch (error) {
    console.error('❌ CSV watcher 복원 실패:', error);
  }
}

app.whenReady().then(() => {

  setupAllHandlers();
  createWindow();

  // 윈도우 생성 후 CSV watcher 복원
  restoreCSVWatchers();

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

