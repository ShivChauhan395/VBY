const path = require('path');
const chokidar = require('chokidar');

function setupWatcher(app, mainWindow, config, rootDir) {
  if (!config.watch || !config.watch.enabled) return null;

  const debounceMs = config.watch.debounceMs || 150;
  let rendererTimer = null;
  let mainTimer = null;

  // 1. Renderer Watcher (HTML, CSS, JS) -> Instant window reload (no restart needed)
  const rendererGlobs = (config.watch.rendererPaths || []).map((p) => path.join(rootDir, p));
  const rendererWatcher = chokidar.watch(rendererGlobs, {
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 100,
      pollInterval: 50
    }
  });

  rendererWatcher.on('all', (event, filePath) => {
    const relPath = path.relative(rootDir, filePath);
    console.log(`[Dev Auto-Reload] (${event}) ${relPath}`);

    clearTimeout(rendererTimer);
    rendererTimer = setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        console.log('[Dev Auto-Reload] Refreshing window without restarting Electron...');
        mainWindow.webContents.reloadIgnoringCache();
      }
    }, debounceMs);
  });

  // 2. Main Process Watcher (src, config) -> Automatic application restart
  // Only register internal restart if NOT running under nodemon
  const isNodemon = Boolean(process.env.RUN_BY_NODEMON);
  let mainWatcher = null;

  if (!isNodemon && config.watch.mainPaths && config.watch.mainPaths.length > 0) {
    const mainGlobs = (config.watch.mainPaths || []).map((p) => path.join(rootDir, p));
    mainWatcher = chokidar.watch(mainGlobs, {
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 150,
        pollInterval: 50
      }
    });

    mainWatcher.on('all', (event, filePath) => {
      const relPath = path.relative(rootDir, filePath);
      console.log(`[Dev Auto-Restart] Main process file changed: ${relPath}`);

      clearTimeout(mainTimer);
      mainTimer = setTimeout(() => {
        console.log('[Dev Auto-Restart] Restarting Electron application...');
        app.relaunch();
        app.exit(0);
      }, debounceMs);
    });
  }

  // Clean up watchers on app exit
  app.on('before-quit', () => {
    if (rendererWatcher) rendererWatcher.close();
    if (mainWatcher) mainWatcher.close();
  });

  return { rendererWatcher, mainWatcher };
}

module.exports = setupWatcher;
