function getConfig(isPackaged = false) {
  const isDev = process.env.NODE_ENV === 'development' || (!isPackaged && process.env.NODE_ENV !== 'production');
  return isDev ? require('./dev.config') : require('./prod.config');
}

module.exports = getConfig;
