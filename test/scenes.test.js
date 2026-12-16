import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetSnapshot } from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { fakeEdf } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ account_number: 'A-1', api_key: 'k' });
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  resetSnapshot();
});

test('refresh_data reads EDF and returns exactly the declared outputs', async () => {
  globalThis.fetch = fakeEdf().fetchImpl;
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_data')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
  assert.equal(outputs.day_rate, 0.285);
  assert.equal(outputs.consumption_kwh, 12.345);
  assert.ok(gladys.fake.states.length > 0, 'the states are published too');
});

test('refresh_data fails without credentials', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_data(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
  );
});
