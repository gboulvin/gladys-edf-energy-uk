// -----------------------------------------------------------------------------
// Dashboard widgets: declarative contents (see the SDK README), registered by
// index.js with `gladys.onWidgetGet` / `gladys.onWidgetAction`.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { account, getLastSnapshot, refreshAccount } from './devices/account.js';
import { hasCredentials } from './config.js';

const logger = createLogger({ name: 'widgets' });

export const EDF_STATUS_WIDGET = 'edf_status';
const ACTIONS = { REFRESH: 'refresh' };

const pounds = (value) => (typeof value === 'number' ? `£${value.toFixed(4)}` : '–');

// A live tile references a feature by its external_id, read from the discovery
// payload so the widget and the device never disagree.
const featureId = (gladys, config, predicate) =>
  account.buildDevice(gladys, config).features.find(predicate).external_id;

const row = (label, icon, value, color) => ({ label, icon, value, color });

export const WIDGETS = {
  [EDF_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${EDF_STATUS_WIDGET}`);
      if (!hasCredentials(config)) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'Fill in your EDF account number and API key in the integration settings.',
                fr: "Renseignez votre numéro de compte EDF et votre clé d'API dans la configuration.",
                de: 'Tragen Sie Ihre EDF-Kontonummer und Ihren API-Schlüssel in den Einstellungen ein.',
                es: 'Indique su número de cuenta EDF y su clave de API en la configuración.',
              },
            },
          ],
        };
      }
      const snapshot = getLastSnapshot();
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Daily consumption',
              fr: 'Consommation du jour',
              de: 'Tagesverbrauch',
              es: 'Consumo diario',
            },
            icon: 'zap',
            device_feature: featureId(
              gladys,
              config,
              (f) => f.category === DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
            ),
          },
          {
            type: 'status',
            items: [
              row(
                { en: 'Tariff', fr: 'Tarif', de: 'Tarif', es: 'Tarifa' },
                'tag',
                snapshot?.tariffCode ?? '–',
                WIDGET_COLORS.NEUTRAL,
              ),
              row(
                {
                  en: 'Day rate / kWh',
                  fr: 'Tarif jour / kWh',
                  de: 'Tagtarif / kWh',
                  es: 'Tarifa día / kWh',
                },
                'sun',
                pounds(snapshot?.dayRate),
                WIDGET_COLORS.INFO,
              ),
              row(
                {
                  en: 'Night rate / kWh',
                  fr: 'Tarif nuit / kWh',
                  de: 'Nachttarif / kWh',
                  es: 'Tarifa noche / kWh',
                },
                'moon',
                pounds(snapshot?.nightRate),
                WIDGET_COLORS.INFO,
              ),
              row(
                {
                  en: 'Standing charge / day',
                  fr: 'Abonnement / jour',
                  de: 'Grundgebühr / Tag',
                  es: 'Cargo fijo / día',
                },
                'calendar',
                pounds(snapshot?.standingCharge),
                WIDGET_COLORS.NEUTRAL,
              ),
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Actualiser',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${EDF_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshAccount(gladys, config);
        return {
          en: 'Data refreshed.',
          fr: 'Données actualisées.',
          de: 'Daten aktualisiert.',
          es: 'Datos actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
