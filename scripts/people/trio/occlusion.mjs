import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
const folder = resolve('scripts/people/work/trio', process.argv[2]);
const tc = spawn(
  process.env.TC || 'texturecraft-cli',
  ['mcp', '--headless', '--read-root', folder, '--write-root', folder, '--no-prefs', '--threads', '4'],
  { stdio: ['pipe', 'pipe', 'inherit'] },
);
const result = createInterface({ input: tc.stdout })[Symbol.asyncIterator]();
let num = 0;
async function send(method, params, notify = false) {
  tc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: notify ? undefined : ++num, method, params }) + '\n');
  if (notify) return;
  const r = JSON.parse((await result.next()).value);
  if (r.error || r.result?.isError) throw Error(JSON.stringify(r));
  console.log(method, r.result.content?.[0]?.text.slice(0, params?.arguments?.id === 'export.presets' ? 2500 : 650));
}
const call = (name, args) => send('tools/call', { name, arguments: args });
try {
  await send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'model', version: '1' } });
  await send('notifications/initialized', {}, true);
  await call('mesh_import', { path: 'model.obj', resolution: 512 });
  await call('command_run', { id: 'bake.settings', params: { ao: { rays: 48, maxDistance: 0.055 } } });
  await call('bake', { cpu: true, maps: ['ambientOcclusion', 'curvature'], resolution: 512 });
  await call('project_save', { path: 'model.tcraft' });
  await call('textures_export', { dir: 'maps', preset: 'Mesh maps', format: 'png' });
} finally {
  tc.stdin.end();
}
