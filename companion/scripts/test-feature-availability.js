const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateFeatures, featureAvailability } = require('../src/feature-availability');
const { moduleStates } = require('../src/module-state');
const { fixture } = require('./test-browser-foundation');

async function main() {
  const manifests = new Map(['phone-deck', 'chat-archive', 'self-clips'].map(id => [id, require('../../modules/' + id + '/module.json')]));
  for (const manifest of manifests.values()) validateFeatures(manifest);
  const states = moduleStates([...manifests.values()].map(manifest => ({ manifest })), require('../package.json').version, new Set(['embedded-node']), [], false).states;
  assert.equal(states.get('chat-archive').state, 'ready');
  const context = { manifests, states, connected: false, services: new Map() };
  const evaluate = id => featureAvailability(manifests.get(id), context);
  assert.equal(evaluate('self-clips')[0].available, true);
  assert.equal(evaluate('self-clips')[1].available, false);
  context.services.set('phone-deck', { pid: 123, status: 'running', endpoint: { ready: true, details: { obsConnected: false, httpsAvailable: false } } });
  assert.deepEqual(evaluate('phone-deck').map(f => f.available), [true, false, false, false, false]);
  context.services.get('phone-deck').endpoint.details.obsConnected = 'true';
  assert.equal(evaluate('phone-deck')[2].available, false, 'Only confirmed boolean observations count');
  context.services.get('phone-deck').endpoint.details.obsConnected = true;
  assert.equal(evaluate('phone-deck')[2].available, true);
  context.services.set('chat-archive', { pid: 124, status: 'running', endpoint: { ready: true, details: { enabled: true, connected: false } } });
  assert.deepEqual(evaluate('chat-archive').map(f => f.available), [true, false]);
  const invalid = structuredClone(manifests.get('phone-deck'));
  invalid.features[0].url = 'http://example.com'; assert.throws(() => validateFeatures(invalid));
  delete invalid.features[0].url; invalid.features[0].health = ['private.path']; assert.throws(() => validateFeatures(invalid));
  const archiveDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-optional-feed-'));
  const archive = require('../../modules/chat-archive/service/runtime').createService({ dataDirectory: archiveDirectory, port: 0 });
  try {
    const port = await archive.start(), base = 'http://127.0.0.1:' + port;
    for (const route of ['/settings', '/api/archive/search', '/api/archive/export.json', '/api/archive/export.csv']) assert.equal((await fetch(base + route)).status, 200, route);
    assert.equal((await (await fetch(base + '/health')).json()).connected, false);
  } finally { await archive.stop(); fs.rmSync(archiveDirectory, {recursive:true,force:true}); }
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'companion-features-')); let test;
  try {
    test = await fixture(temporary);
    for (const [id] of manifests) fs.cpSync(path.join(__dirname, '../../modules', id), path.join(test.host.registry.dataDirectory, id), { recursive: true });
    test.host.registerInstalledServices();
    for (const service of test.host.services.services.values()) service.state = async () => { throw new Error('A stopped service must never be probed by feature inspection'); };
    const inventory = await test.host.listModules();
    assert.equal(inventory.modules.find(m => m.id === 'chat-archive').state, 'ready');
    assert.equal(inventory.modules.find(m => m.id === 'self-clips').features[0].available, true);
    const page = await fetch(test.base + '/api/public/assets/self-clips/self-clips/index.html');
    assert.equal(page.status, 200, 'Configuration is readable without the player');
    const registry = await (await fetch(test.base + '/api/public/modules')).json();
    assert.equal(registry.modules.find(m => m.packageId === 'self-clips').features[1].available, false);
    assert.equal(test.calls.length, 0, 'Inspection must not dispatch actions');
  } finally {
    test?.host.services.services.clear(); await test?.close(); fs.rmSync(temporary, { recursive: true, force: true });
  }
  console.log('Feature availability passed: independent history/editor/configuration, absent capture/playback/OBS, strict observations, public projection, no stopped-service probes or action dispatch.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
