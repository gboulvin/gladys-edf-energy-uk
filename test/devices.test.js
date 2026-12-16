import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  SCENE_TRIGGER_KEYS,
  buildDiscoveredDevices,
  createPoller,
} from '../src/devices/index.js';
import { account, refreshAccount, resetSnapshot } from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { fakeEdf } from './helpers.js';

const config = normalizeConfig({ account_number: 'A-1', api_key: 'k' });
const realFetch = globalThis.fetch;
const useEdf = (options) => {
  globalThis.fetch = fakeEdf(options).fetchImpl;
};

afterEach(() => {
  globalThis.fetch = realFetch;
  resetSnapshot();
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries name, min, max, read_only and has_feedback', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
      }
    }
  }
});

test('the device id derives from the account number', () => {
  const gladys = createFakeGladys();
  assert.notEqual(
    account.deviceExternalId(gladys, config),
    account.deviceExternalId(gladys, normalizeConfig()),
  );
});

test('onPoll publishes rates in pounds and the consumption, and fires nothing the first time', async () => {
  useEdf();
  const gladys = createFakeGladys();
  await account.onPoll(gladys, config);
  const states = gladys.fake.states.map((s) => s.state).sort((a, b) => a - b);
  assert.deepEqual(
    states,
    [0.095, 0.285, 0.5, 12.345].sort((a, b) => a - b),
  );
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a rate change and a new day fire the triggers', async () => {
  const gladys = createFakeGladys();
  useEdf();
  await refreshAccount(gladys, config);
  useEdf({ dayPence: 30, day: '2026-12-16', kwh: 8 });
  await refreshAccount(gladys, config);
  const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(keys, ['new_consumption', 'rates_changed']);
  const changed = gladys.fake.sceneEvents.find((e) => e.key === 'rates_changed');
  assert.equal(changed.data.day_rate, 0.3);
  for (const key of keys) assert.ok(SCENE_TRIGGER_KEYS.includes(key));
});

test('an identical read fires no event', async () => {
  const gladys = createFakeGladys();
  useEdf();
  await refreshAccount(gladys, config);
  await refreshAccount(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a read without credentials fails with a clear message', async () => {
  await assert.rejects(refreshAccount(createFakeGladys(), normalizeConfig()), /Fill in/);
});

test('test_connection action reports the tariff in four languages', async () => {
  useEdf();
  const message = await account.actions.test_connection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /GOELEC/);
});

test('the poller reads at the configured interval', async (t) => {
  useEdf();
  const gladys = createFakeGladys();
  const device = { external_id: account.deviceExternalId(gladys, config) };
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false, 'not due yet');
  assert.equal(await poll(gladys, { external_id: 'other' }, config), false, 'unknown device');
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  t.mock.timers.tick(config.poll_frequency * 1000);
  assert.equal(await poll(gladys, device, config), true);
});
