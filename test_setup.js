const { execSync } = require('child_process');
const path = require('path');
const setupExe = path.resolve('VBY-CA-Office-Setup.exe');
try {
  const out = execSync(`"${setupExe}"`, { encoding: 'utf8' });
  console.log('Setup output:', out);
} catch(e) {
  console.log('Setup exit error:', e.message);
  console.log('STDOUT:', e.stdout);
  console.log('STDERR:', e.stderr);
}
