import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, hasCredentials, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies the defaults and trims the credentials', () => {
  const config = normalizeConfig({
    account_number: ' A-1 ',
    api_key: ' k ',
    poll_frequency: '600',
  });
  assert.equal(config.account_number, 'A-1');
  assert.equal(config.api_key, 'k');
  assert.equal(config.poll_frequency, 600);
  assert.equal(normalizeConfig().poll_frequency, DEFAULT_CONFIG.poll_frequency);
});

test('hasCredentials needs both the account number and the key', () => {
  assert.equal(hasCredentials(normalizeConfig()), false);
  assert.equal(hasCredentials(normalizeConfig({ account_number: 'A-1' })), false);
  assert.equal(hasCredentials(normalizeConfig({ account_number: 'A-1', api_key: 'k' })), true);
});
