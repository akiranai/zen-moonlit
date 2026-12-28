// Opens a small window that draws the northern light, and closes it when the film is done. Started by bake.py.
const { app, BrowserWindow, ipcMain } = require('electron'); const path = require('path');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 200, height: 120, frame: false, webPreferences: { nodeIntegration: true, contextIsolation: false, backgroundThrottling: false } });
  win.webContents.on('console-message', (e) => console.log(e.message));
  ipcMain.on('done', (_e, good) => app.exit(good ? 0 : 1));
  win.loadFile(path.join(__dirname, 'render.html'));
});
