// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. The SDK fetches it (`gladys.getConfig()`) and notifies each
// change (`gladys.onConfigUpdated()`); this module gives defaults and types.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest config_schema.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the EDF account. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  // Tariffs and daily consumption change slowly, 30 minutes is plenty.
  poll_frequency: 1800,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    account_number: String(raw.account_number ?? '').trim(),
    api_key: String(raw.api_key ?? '').trim(),
    // Forced to a number: it may arrive as a string from a form.
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** True when both credentials are filled in. */
export const hasCredentials = (config) => Boolean(config.account_number && config.api_key);
