import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

function loadTsModule(relPath) {
  const fullPath = resolve(import.meta.dirname, '..', relPath);
  const source = readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

const {
  CallAudioManager,
  selectPreferredDefaultRoute,
  toLiveKitOutputName,
} = await loadTsModule('src/lib/call-audio-manager.ts');

test('selectPreferredDefaultRoute prioritizes bluetooth > wired_headset > earpiece', () => {
  assert.equal(
    selectPreferredDefaultRoute(['speaker', 'earpiece', 'wired_headset', 'bluetooth']),
    'bluetooth',
  );
  assert.equal(selectPreferredDefaultRoute(['speaker', 'earpiece', 'wired_headset']), 'wired_headset');
  assert.equal(selectPreferredDefaultRoute(['speaker', 'earpiece']), 'earpiece');
  assert.equal(selectPreferredDefaultRoute(['speaker']), 'speaker');
});

test('CallAudioManager handles start, unavailable route rejection, Bluetooth disconnect fallback, mute independence, and cleanup', async () => {
  const calls = [];
  let available = ['bluetooth', 'earpiece', 'speaker'];
  const mgr = new CallAudioManager({
    configureCommunication: async () => { calls.push('configure'); },
    start: async () => { calls.push('start'); },
    stop: async () => { calls.push('stop'); },
    getAvailableRoutes: async () => available,
    selectOutput: async (r) => { calls.push(`output:${r}`); },
  });

  const started = await mgr.startSession();
  assert.equal(started.sessionActive, true);
  assert.equal(started.selectedRoute, 'bluetooth');

  // Mute is independent from routing
  mgr.setMuted(true);
  const bad = await mgr.selectRoute('wired_headset');
  assert.equal(bad.applied, false);
  assert.equal(bad.route, 'bluetooth');
  assert.equal(mgr.getState().muted, true);

  // Bluetooth disconnects -> falls back to earpiece (never unexpectedly loudspeaker)
  available = ['earpiece', 'speaker'];
  const afterDrop = await mgr.handleRouteDisconnected('bluetooth');
  assert.equal(afterDrop.selectedRoute, 'earpiece');
  assert.equal(afterDrop.muted, true);

  // Stop releases session & resets state
  await mgr.stopSession();
  assert.equal(mgr.getState().sessionActive, false);
  assert.equal(mgr.getState().muted, false);
  assert.ok(calls.includes('stop'));
  assert.equal(toLiveKitOutputName('speaker', 'ios'), 'force_speaker');
  assert.equal(toLiveKitOutputName('bluetooth', 'android'), 'bluetooth');
});
