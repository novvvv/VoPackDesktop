const { ipcMain, dialog } = require('electron');
const Pack = require('../models/Pack');
const csvSyncService = require('../services/csvSyncService');

function setupCSVHandlers() {
  // CSV 파일 선택 다이얼로그
  ipcMain.handle('csv:selectFile', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (result.canceled) {
      return null;
    }

    return result.filePaths[0];
  });

  // Pack에 CSV 파일 연결
  ipcMain.handle('csv:connect', async (event, packId, csvPath) => {
    try {
      // 기존 CSV 감시가 있으면 중지
      csvSyncService.unwatchCSVFile(packId);
      
      // DB에 CSV 경로 저장
      Pack.setCSVPath(packId, csvPath);
      
      // CSV 파일에서 카드 로드
      await csvSyncService.loadCardsFromCSV(csvPath, packId);
      
      // 새 파일 감시 시작
      csvSyncService.watchCSVFile(csvPath, packId);
      
      return { success: true, packId, csvPath };
    } catch (error) {
      console.error('CSV 연결 실패:', error);
      return { success: false, error: error.message };
    }
  });

  // CSV 파일 연결 해제
  ipcMain.handle('csv:disconnect', async (event, packId) => {
    try {
      // 파일 감시 중지
      csvSyncService.unwatchCSVFile(packId);
      
      // DB에서 CSV 경로 제거
      Pack.removeCSVPath(packId);
      
      return { success: true, packId };
    } catch (error) {
      console.error('CSV 연결 해제 실패:', error);
      return { success: false, error: error.message };
    }
  });

  // CSV 수동 동기화 (파일 다시 읽기)
  ipcMain.handle('csv:sync', async (event, packId) => {
    try {
      const pack = Pack.getById(packId);
      if (!pack || !pack.csv_path) {
        return { success: false, error: 'CSV 파일이 연결되어 있지 않습니다.' };
      }

      await csvSyncService.loadCardsFromCSV(pack.csv_path, packId);
      return { success: true, packId };
    } catch (error) {
      console.error('CSV 동기화 실패:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = setupCSVHandlers;
