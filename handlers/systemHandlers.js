const { ipcMain, shell } = require('electron');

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
}

module.exports = setupSystemHandlers;
