import { spawn } from 'node:child_process';

const procs = [
  spawn('node', ['server/index.js'], { stdio: 'inherit', shell: true }),
  spawn('npx.cmd', ['vite'], { stdio: 'inherit', shell: true }),
];

const shutdown = () => {
  for (const p of procs) {
    if (!p.killed) p.kill();
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
