const { spawn } = require('node:child_process');
const { resolve } = require('node:path');

const viteCli = resolve(__dirname, '../node_modules/vite/bin/vite.js');
const child = spawn(process.execPath, [viteCli, '--host', '0.0.0.0'], {
  cwd: process.cwd(),
  env: { ...process.env, HTTPS: 'true' },
  stdio: 'inherit',
});
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
