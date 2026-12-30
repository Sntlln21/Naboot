import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {runInNewContext, Script} from 'node:vm';
import './build.mjs';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');
const context = {window: {}, structuredClone};
runInNewContext(await read('./worker/multiboot-model.js'), context);
const model = context.window.WOAMultiBootModel;

test('both pages build and inline JavaScript parses', async () => {
  for (const path of ['preview', 'widget-preview']) {
    const html = await read('./dist/' + path + '/index.html');
    assert.match(html, /NABOOT/i);
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/gi));
    assert.ok(scripts.length > 0);
    for (const [, source] of scripts) new Script(source);
    if (path === 'preview') {
      assert.match(html, /WOAMultiBootModel/);
      assert.match(html, /fluent-linux-regular/);
      assert.match(html, /\.nb-orbit/);
    }
  }
});

test('every sample has one running Android and protects unverified volumes', () => {
  for (const scenario of model.scenarios) {
    const state = model.create(scenario.id);
    assert.equal(state.running.id, 'android');
    assert.equal(state.profiles.filter(p => p.running).length, 1);
    assert.equal(state.profiles.filter(p => p.id === 'android').length, 1);
    for (const p of state.profiles.filter(p => !p.verified)) {
      assert.ok(!state.ready.includes(p));
      assert.ok(!model.writable(state.volumes.get(p.volume)));
    }
  }
});

test('separate Windows installs keep independent volumes', () => {
  const state = model.create('two-windows');
  const windows = state.profiles.filter(p => p.family === 'Windows');
  assert.equal(windows.length, 2);
  assert.notEqual(windows[0].volume, windows[1].volume);
});

test('Linux is read only and HakiOS is diagnostic only', () => {
  const state = model.create('mix-linux.hakios');
  assert.ok(model.readable(state.volumes.get('linux-root')));
  assert.ok(!model.writable(state.volumes.get('linux-root')));
  assert.equal(state.profiles.find(p => p.id === 'hakios').verified, false);
});
