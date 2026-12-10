module.exports = {
  env: 'development',
  isDev: true,
  window: {
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: 'VBY - CA Office Management System [DEV]',
    backgroundColor: '#f3f6fb',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: true
    }
  },
  devTools: {
    open: false,
    mode: 'bottom'
  },
  watch: {
    enabled: true,
    debounceMs: 150,
    // Renderer files: auto reload window without restarting app
    rendererPaths: [
      'index.html',
      'css/**/*.css',
      'js/**/*.js'
    ],
    // Main process files: automatically relaunch Electron
    mainPaths: [
      'src/**/*.js',
      'config/**/*.js'
    ]
  }
};
