const { spawn } = require('child_process');
const electron = require('electron');

// Ensure ELECTRON_RUN_AS_NODE is completely absent so Electron runs with full desktop APIs
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electron, ['.'], {
  stdio: 'inherit',
  env: env
});

child.on('close', (code) => {
  process.exit(code || 0);
});
