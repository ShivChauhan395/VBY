// Ensure Electron runs in full desktop mode even if IDE environment set ELECTRON_RUN_AS_NODE
delete process.env.ELECTRON_RUN_AS_NODE;

// Handle creating/removing shortcuts on Windows when installing/uninstalling via Squirrel
try {
  if (require('electron-squirrel-startup')) {
    process.exit(0);
  }
} catch (e) {
  // Ignore if electron-squirrel-startup is not present or non-windows
}

const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const getConfig = require('../config');

const rootDir = path.resolve(__dirname, '..');
let mainWindow = null;

function createWindow() {
  const config = getConfig(app.isPackaged);

  mainWindow = new BrowserWindow({
    width: config.window.width,
    height: config.window.height,
    minWidth: config.window.minWidth,
    minHeight: config.window.minHeight,
    title: config.window.title,
    backgroundColor: config.window.backgroundColor,
    autoHideMenuBar: !config.isDev,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: config.window.webPreferences.nodeIntegration,
      contextIsolation: config.window.webPreferences.contextIsolation,
      sandbox: config.window.webPreferences.sandbox,
      devTools: config.window.webPreferences.devTools
    }
  });

  // In development, clear cache so latest changes are immediately reflected
  if (config.isDev) {
    mainWindow.webContents.session.clearCache();
  }

  // Forward renderer console logs to terminal for easy debugging
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    const file = sourceId ? path.basename(sourceId) : 'inline';
    console.log(`[Renderer] ${message} (${file}:${line})`);
  });

  // Load the application
  mainWindow.loadFile(path.join(rootDir, 'index.html'));

  // Security Hardening: Block unauthorized external popups and new windows
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    console.warn(`[Security] Blocked window.open request to: ${url}`);
    return { action: 'deny' };
  });

  // Security Hardening: Prevent navigation outside local application files
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    try {
      const parsed = new URL(navigationUrl);
      if (parsed.protocol !== 'file:') {
        console.warn(`[Security] Blocked navigation attempt to: ${navigationUrl}`);
        event.preventDefault();
      }
    } catch (e) {
      event.preventDefault();
    }
  });

  // Open developer tools in development mode
  if (config.devTools && config.devTools.open) {
    mainWindow.webContents.openDevTools({ mode: config.devTools.mode || 'bottom' });
  }

  // Setup file watchers for automatic hot reloading in development
  if (config.isDev) {
    const setupWatcher = require('./watcher');
    setupWatcher(app, mainWindow, config, rootDir);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance lock to avoid duplicate processes
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Register IPC handler for automated daily local backup snapshots
    ipcMain.handle('backup:save-snapshot', async (event, backupData) => {
      try {
        const backupDir = app.isPackaged
          ? path.join(app.getPath('userData'), 'backups')
          : path.join(rootDir, 'backups');
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }
        const today = new Date().toISOString().split('T')[0];
        const filePath = path.join(backupDir, `backup_${today}.json`);
        fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf8');
        console.log(`[Backup] Automated snapshot saved to ${filePath}`);
        return { success: true, filePath };
      } catch (err) {
        console.error('[Backup] Failed to save automatic snapshot:', err);
        return { success: false, error: err.message };
      }
    });

    createWindow();

    // In dev, register convenient hotkeys (F5 to reload, F12 to toggle DevTools)
    const config = getConfig(app.isPackaged);
    if (config.isDev) {
      globalShortcut.register('F5', () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.reloadIgnoringCache();
        }
      });
      globalShortcut.register('F12', () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.toggleDevTools();
        }
      });
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
