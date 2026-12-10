module.exports = {
  env: 'production',
  isDev: false,
  window: {
    width: 1300,
    height: 850,
    minWidth: 1000,
    minHeight: 650,
    title: 'VBY - CA Office Management System',
    backgroundColor: '#f3f6fb',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: false
    }
  },
  devTools: {
    open: false
  },
  watch: {
    enabled: false
  }
};
