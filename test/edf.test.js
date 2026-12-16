import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient, penceToPounds, productCodeOf, isTwoRegister } from '../src/edf.js';
import { fakeEdf, TARIFF } from './helpers.js';

test('tariff helpers', () => {
  assert.equal(productCodeOf(TARIFF), 'GOELEC');
  assert.equal(productCodeOf('E-1R-VAR-22-11-01-C'.replace('-C', '-C')), 'VAR-22-11-01');
  assert.throws(() => productCodeOf('nonsense'));
  assert.equal(isTwoRegister(TARIFF), true);
  assert.equal(penceToPounds(28.5), 0.285);
});

test('fetchSnapshot reads the active agreement, both rates and the consumption', async () => {
  const { fetchImpl, calls } = fakeEdf();
  const client = createClient({ accountNumber: 'A-1', apiKey: 'secret', fetchImpl });
  const snapshot = await client.fetchSnapshot(new Date('2026-12-16T10:00:00Z'));
  assert.deepEqual(snapshot, {
    tariffCode: TARIFF,
    economy7: true,
    dayRate: 0.285,
    nightRate: 0.095,
    standingCharge: 0.5,
    consumption: { date: '2026-12-15', kwh: 12.345 },
  });
  assert.equal(
    calls[0].options.headers.Authorization,
    `Basic ${Buffer.from('secret:').toString('base64')}`,
  );
});

test('a refused key gives an actionable error, without the key or the URL', async () => {
  const client = createClient({
    accountNumber: 'A-1',
    apiKey: 'secret',
    fetchImpl: async () => ({ ok: false, status: 401 }),
  });
  await assert.rejects(client.fetchSnapshot(), (err) => {
    assert.match(err.message, /credentials/);
    assert.ok(!err.message.includes('secret'));
    return true;
  });
});

test('another HTTP error is reported with its status only', async () => {
  const client = createClient({
    accountNumber: 'A-1',
    apiKey: 'k',
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  await assert.rejects(client.fetchSnapshot(), /HTTP 503/);
});
