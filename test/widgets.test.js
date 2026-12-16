import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetSnapshot } from '../src/devices/account.js';
import { EDF_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeEdf } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ account_number: 'A-1', api_key: 'k' });
const widget = WIDGETS[EDF_STATUS_WIDGET];
const realFetch = globalThis.fetch;
const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

afterEach(() => {
  globalThis.fetch = realFetch;
  resetSnapshot();
});

test('the content is valid, before and after a first read', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  globalThis.fetch = fakeEdf().fetchImpl;
  await widget.action(gladys, { actionKey: 'refresh', params: {}, settings: {}, config });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(status.items.some((i) => i.value === '£0.2850'));
});

test('without credentials the widget asks to configure', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the live tile references a published feature', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the refresh button reads EDF and an unknown action throws', async () => {
  globalThis.fetch = fakeEdf().fetchImpl;
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    config,
  });
  assert.ok(message.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }));
});

test('refreshWidgets nudges every widget', () => {
  const nudged = [];
  refreshWidgets({ requestWidgetRefresh: (key) => nudged.push(key) });
  assert.deepEqual(nudged, Object.keys(WIDGETS));
});
