const { ipcMain, shell, dialog } = require('electron');
const imageService = require('../services/imageService');

function setupSystemHandlers() {
  // 외부 URL 열기
  ipcMain.handle('system:openExternal', async (event, url) => {
    try {
      await shell.openExternal(url);
      return { success: true };
    } catch (error) {
      console.error('외부 URL 열기 실패:', error);
      return { success: false, error: error.message };
    }
  });

  // 이미지 파일 선택 다이얼로그
  ipcMain.handle('system:selectImageFile', async (event) => {
    try {
      const result = await dialog.showOpenDialog({
        title: '이미지 파일 선택',
        filters: [
          { name: '이미지 파일', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] },
          { name: '모든 파일', extensions: ['*'] }
        ],
        properties: ['openFile']
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, canceled: true };
      }

      return { success: true, filePath: result.filePaths[0] };
    } catch (error) {
      console.error('이미지 파일 선택 실패:', error);
      return { success: false, error: error.message };
    }
  });

  // 이미지 절대 경로 가져오기
  ipcMain.handle('system:getImageAbsolutePath', (event, imagePath) => {
    try {
      if (!imagePath) {
        return { success: false, path: null };
      }
      const absolutePath = imageService.getImageAbsolutePath(imagePath);
      return { success: true, path: absolutePath };
    } catch (error) {
      console.error('이미지 경로 가져오기 실패:', error);
      return { success: false, path: null, error: error.message };
    }
  });
}

module.exports = setupSystemHandlers;
