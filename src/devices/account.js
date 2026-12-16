// -----------------------------------------------------------------------------
// Device type: EDF ACCOUNT. One device per configured account, refreshed by
// polling: day / night unit rates (Economy 7, GoElectric...), standing charge
// and the latest daily consumption. Rates are published in pounds.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { createClient } from '../edf.js';
import { hasCredentials } from '../config.js';

const DEVICE_TYPE = 'account';
export const RATES_CHANGED_TRIGGER = 'rates_changed';
export const NEW_CONSUMPTION_TRIGGER = 'new_consumption';

const logger = createLogger({ name: 'edf-account' });

// Feature keys, in one place so discovery and polling always agree.
const FEATURE = {
  DAY_RATE: 'day-rate',
  NIGHT_RATE: 'night-rate',
  STANDING_CHARGE: 'standing-charge',
  CONSUMPTION: 'daily-consumption',
};

// The platform id of the device is the account number (never a label).
// Before the user fills it in, a placeholder keeps the discovery id stable.
const platformId = (config) => config.account_number || 'unconfigured';

const currencyFeature = (ids, key, name, min, max) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.POUND_STERLING,
  min,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

// Last values read, shared with the widget and the change detection.
let lastSnapshot = null;
export const getLastSnapshot = () => lastSnapshot;
export function resetSnapshot() {
  lastSnapshot = null;
}

export const account = {
  key: DEVICE_TYPE,
  sceneTriggers: [RATES_CHANGED_TRIGGER, NEW_CONSUMPTION_TRIGGER],

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    return {
      name: 'EDF Energy account',
      external_id: ids.device,
      // Read once at creation: the user's own interval is applied by the poll
      // dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        currencyFeature(ids, FEATURE.DAY_RATE, 'Day unit rate (per kWh)', 0, 10),
        currencyFeature(ids, FEATURE.NIGHT_RATE, 'Night unit rate (per kWh)', 0, 10),
        currencyFeature(ids, FEATURE.STANDING_CHARGE, 'Standing charge (per day)', 0, 10),
        {
          name: 'Daily consumption',
          external_id: ids.feature(FEATURE.CONSUMPTION),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          min: 0,
          max: 1000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  // Manifest action: the "Test the connection" button.
  actions: {
    async test_connection(gladys, { config }) {
      const snapshot = await createClientFor(config).fetchSnapshot();
      return {
        en: `Connected: tariff ${snapshot.tariffCode}.`,
        fr: `Connecté : tarif ${snapshot.tariffCode}.`,
        de: `Verbunden: Tarif ${snapshot.tariffCode}.`,
        es: `Conectado: tarifa ${snapshot.tariffCode}.`,
      };
    },
  },

  async onPoll(gladys, config) {
    await refreshAccount(gladys, config);
  },
};

/**
 * Read the account, publish the states and fire the scene triggers for what
 * changed since the previous read (nothing fires on the very first read).
 * @returns {Promise<object>} the snapshot
 */
export async function refreshAccount(gladys, config, now = new Date()) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
  const snapshot = await createClientFor(config).fetchSnapshot(now);
  const previous = lastSnapshot;
  lastSnapshot = snapshot;
  logger.info(`Read tariff ${snapshot.tariffCode}`);

  const states = [
    [FEATURE.DAY_RATE, snapshot.dayRate],
    [FEATURE.NIGHT_RATE, snapshot.nightRate],
    [FEATURE.STANDING_CHARGE, snapshot.standingCharge],
    [FEATURE.CONSUMPTION, snapshot.consumption?.kwh],
  ]
    .filter(([, state]) => typeof state === 'number')
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }

  if (previous) {
    const ratesChanged =
      previous.dayRate !== snapshot.dayRate ||
      previous.nightRate !== snapshot.nightRate ||
      previous.standingCharge !== snapshot.standingCharge;
    if (ratesChanged) {
      await gladys.publishSceneEvent(RATES_CHANGED_TRIGGER, {
        device: ids.device,
        tariff_code: snapshot.tariffCode,
        day_rate: snapshot.dayRate,
        night_rate: snapshot.nightRate,
        standing_charge: snapshot.standingCharge,
      });
    }
    if (snapshot.consumption && previous.consumption?.date !== snapshot.consumption.date) {
      await gladys.publishSceneEvent(NEW_CONSUMPTION_TRIGGER, {
        device: ids.device,
        date: snapshot.consumption.date,
        kwh: snapshot.consumption.kwh,
      });
    }
  }
  return snapshot;
}

function createClientFor(config) {
  if (!hasCredentials(config)) {
    throw new Error('Fill in the account number and the API key first.');
  }
  return createClient({ accountNumber: config.account_number, apiKey: config.api_key });
}
