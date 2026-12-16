// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. Handlers are
// registered BEFORE connect(); the logic lives in src/.
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Fill in the EDF account number and API key.',
  fr: "Renseignez le numéro de compte EDF et la clé d'API.",
  de: 'EDF-Kontonummer und API-Schlüssel eintragen.',
  es: 'Indique el número de cuenta EDF y la clave de API.',
};

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Polling -----------------------------------------------------------------
// Gladys polls once a minute; the poller reads at the user's own interval.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  try {
    if (!hasCredentials(config)) {
      throw new Error('Account number and API key are not configured.');
    }
    if (await pollDevice(gladys, device, config)) {
      await gladys.setConnectionStatus(true);
      refreshWidgets(gladys);
    }
  } catch (err) {
    await gladys.setConnectionStatus(false, {
      en: 'Cannot read the EDF account, check the credentials and the logs.',
      fr: 'Lecture du compte EDF impossible, vérifiez les identifiants et les logs.',
      de: 'EDF-Konto nicht lesbar, Zugangsdaten und Logs prüfen.',
      es: 'No se puede leer la cuenta EDF, revise las credenciales y los logs.',
    });
    throw err;
  }
});

// --- Manifest actions: buttons of the Configuration screen -------------------
for (const blueprint of DEVICE_BLUEPRINTS) {
  for (const [actionKey, handler] of Object.entries(blueprint.actions ?? {})) {
    gladys.onAction(actionKey, () => handler(gladys, { config }));
  }
}

// --- Scene actions -----------------------------------------------------------
// Scene TRIGGERS need no handler: the device fires them (src/devices/account.js).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // The device id derives from the account number: re-publish (upsert).
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  if (!hasCredentials(config)) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
  }
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    // Application-level status, distinct from the container state.
    if (hasCredentials(config)) {
      await gladys.setConnectionStatus(true);
    } else {
      await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    }
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, Logs der Integration prüfen.',
        es: 'La inicialización falló, revise los logs de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the EDF Energy UK integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
