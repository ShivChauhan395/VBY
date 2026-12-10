module.exports = {
  packagerConfig: {
    name: 'VBY - CA Office Management System',
    executableName: 'vby-ca-office',
    asar: true,
    prune: true,
    ignore: [
      /^\/\.git/,
      /^\/backups/,
      /^\/supabase/,
      /^\/VBY_157_Applications_PnL_Complete\.html$/,
      /^\/scripts\/start-electron\.js$/
    ]
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'vby_ca_office',
        authors: 'Shiv CA Office',
        description: 'VBY - CA Office Management System',
        exe: 'vby-ca-office.exe',
        setupExe: 'VBY-CA-Office-Setup.exe'
      }
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32']
    }
  ]
};
