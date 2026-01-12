const { ipcMain, dialog } = require('electron');
const fs = require('fs');

function setupGalleryHandlers() {
  // 이미지 파일 선택 다이얼로그
  ipcMain.handle('gallery:selectImage', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (result.canceled) {
      return null;
    }

    const imagePath = result.filePaths[0];
    
    // 이미지를 base64로 변환
    try {
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');
      const ext = imagePath.split('.').pop().toLowerCase();
      const mimeType = ext === 'png' ? 'image/png' : 
                       ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
                       ext === 'gif' ? 'image/gif' :
                       ext === 'bmp' ? 'image/bmp' :
                       ext === 'webp' ? 'image/webp' : 'image/png';
      
      return {
        data: `data:${mimeType};base64,${base64Image}`,
        path: imagePath
      };
    } catch (error) {
      console.error('이미지 읽기 실패:', error);
      return null;
    }
  });
}

module.exports = setupGalleryHandlers;