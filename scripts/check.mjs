// All checks; when to run which: CONTRIBUTING.md. Unit tests and build run side by side, then the browser specs.
// npm run check            all browser specs      npm run check -- stage1   only matching specs      npm run check -- --no-e2e

import { spawn } from 'node:child_process';

const args = process.argv.slice(2), t0 = Date.now();
const run = (name, cmd, env = {}) => new Promise((done) => {
  let out = '';
  const p = spawn('npx', cmd, { env: { ...process.env, ...env } });
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => { console.log(`${code ? '✗' : '✓'} ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${code ? out : out.trim().split('\n').slice(-6).join('\n')}`); done(code === 0); });
});
let ok = (await Promise.all([run('unit tests', ['vitest', 'run']), run('build', ['vite', 'build'])])).every(Boolean);
if (ok && !args.includes('--no-e2e')) ok = await run('browser', ['playwright', 'test', '--trace', 'off', ...args], { E2E_PREBUILT: '1' });
process.exit(ok ? 0 : 1);
