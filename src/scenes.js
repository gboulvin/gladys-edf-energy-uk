// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// returned object holds the declared scalar `outputs`. Throwing fails this
// action only. Never fire a scene event as a consequence of a received action.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshAccount } from './devices/account.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the EDF account now instead of waiting for the next poll.
  async refresh_data(gladys, { config }) {
    logger.info('Scene action refresh_data');
    const snapshot = await refreshAccount(gladys, config);
    return {
      tariff_code: snapshot.tariffCode,
      day_rate: snapshot.dayRate ?? 0,
      night_rate: snapshot.nightRate ?? 0,
      consumption_kwh: snapshot.consumption?.kwh ?? 0,
    };
  },
};
