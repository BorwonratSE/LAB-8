const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;

let mainWindow;

function createWindow() {
  console.log('🚀 [MAIN] สร้าง window...');
  
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
  mainWindow.webContents.openDevTools();
  
  console.log('✅ [MAIN] Window พร้อมแล้ว');
}

// ===== FILE SYSTEM APIS =====

// 📂 เปิดไฟล์
ipcMain.handle('open-file', async () => {
  console.log('📂 [MAIN] เปิด file dialog...');
  
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'Text Files', extensions: ['txt', 'json', 'csv'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (!result.canceled && result.filePaths[0]) {
      const filePath = result.filePaths[0];
      const content = await fs.readFile(filePath, 'utf8');
      
      console.log('✅ [MAIN] อ่านไฟล์สำเร็จ:', path.basename(filePath));
      
      return {
        success: true,
        fileName: path.basename(filePath),
        filePath: filePath,
        content: content,
        size: content.length
      };
    }
    
    return { success: false, cancelled: true };
    
  } catch (error) {
    console.error('❌ [MAIN] Error:', error);
    return { success: false, error: error.message };
  }
});

// 💾 บันทึกไฟล์
ipcMain.handle('save-file', async (event, { content, fileName = 'export.txt' }) => {
  console.log('💾 [MAIN] บันทึกไฟล์...');
  
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: fileName,
      filters: [
        { name: 'Text Files', extensions: ['txt'] },
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'JSON Files', extensions: ['json'] }
      ]
    });

    if (!result.canceled && result.filePath) {
      await fs.writeFile(result.filePath, content, 'utf8');
      
      console.log('✅ [MAIN] บันทึกสำเร็จ:', path.basename(result.filePath));
      
      return {
        success: true,
        fileName: path.basename(result.filePath),
        filePath: result.filePath
      };
    }
    
    return { success: false, cancelled: true };
    
  } catch (error) {
    console.error('❌ [MAIN] Error:', error);
    return { success: false, error: error.message };
  }
});

/*
อธิบาย
app.whenReady().then(createWindow)
→ ใช้สำหรับสร้าง BrowserWindow ครั้งแรก ตอน Electron พร้อมแล้ว
→ ใช้ได้ทั้ง Windows และ macOS

app.on('activate', …)
→ เป็น พิเศษสำหรับ macOS
→ เวลาผู้ใช้กด icon แอปใน Dock หรือเปิด Spotlight หาแอปขึ้นมา
→ ถ้าไม่มี window → ต้อง createWindow() ใหม่
→ ถ้ามี window อยู่แล้ว (แค่ถูก hide) → mainWindow.show()

บน Windows ไม่มี event activate แบบนี้ แต่ใส่ไว้ก็ไม่เสียหาย
*/

//ใช้ได้ทั้ง Windows และ macOS + Tray
app.whenReady().then(() => {
  createWindow();

  // macOS: สร้าง window ใหม่เมื่อกด Dock icon ถ้าไม่มี window
  app.on('activate', () => {
    if (mainWindow === null) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });
});

// ป้องกันการปิด app เมื่อปิด window สุดท้าย
app.on('window-all-closed', () => {
  // ไม่ quit เพื่อให้ app ทำงานใน tray ต่อไป
  // app จะปิดเมื่อเลือก "ออกจากโปรแกรม" จาก tray menu
});

// เมื่อจะปิด app จริงๆ
app.on('before-quit', () => {
  app.isQuiting = true;
});

