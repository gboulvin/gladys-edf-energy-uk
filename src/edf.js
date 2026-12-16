// -----------------------------------------------------------------------------
// EDF Energy UK cloud client.
//
// EDF's customer platform is Kraken, which exposes an Octopus-style REST API:
// the account number plus the API key of the customer dashboard (Basic auth,
// key as user name, empty password). Everything here is read-only. Money is
// converted from pence (what the API returns) to pounds, the unit Gladys keeps.
// -----------------------------------------------------------------------------

export const API_BASE = 'https://api.edfgb-kraken.energy/v1';

const PENCE_PER_POUND = 100;
const round = (value, digits) => Number(value.toFixed(digits));

/** Pence → pounds, rounded to 1/100 of a penny. */
export const penceToPounds = (pence) => round(Number(pence) / PENCE_PER_POUND, 6);

/**
 * "E-2R-GOELEC-A-C" → "GOELEC-A": drop the fuel/register prefix and the
 * trailing distribution region letter of a tariff code.
 */
export function productCodeOf(tariffCode) {
  const match = /^[EG]-[12]R-(.+)-[A-Z]$/.exec(tariffCode);
  if (!match) {
    throw new Error(`Unexpected tariff code: ${tariffCode}`);
  }
  return match[1];
}

/** "E-2R-…" is a two-register (Economy 7 / GoElectric style) tariff. */
export const isTwoRegister = (tariffCode) => tariffCode.startsWith('E-2R-');

const isCurrent = (entry, now) =>
  (!entry.valid_from || new Date(entry.valid_from) <= now) &&
  (!entry.valid_to || new Date(entry.valid_to) > now);

/** The first rate valid at `now`, `null` when none. */
export function currentRate(results, now = new Date()) {
  const rate = (results ?? []).find((entry) => isCurrent(entry, now));
  return rate ? penceToPounds(rate.value_inc_vat) : null;
}

/**
 * @param {{ accountNumber: string, apiKey: string, fetchImpl?: typeof fetch }} options
 */
export function createClient({ accountNumber, apiKey, fetchImpl = globalThis.fetch }) {
  const authorization = `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;

  async function get(path) {
    const response = await fetchImpl(`${API_BASE}${path}`, {
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error('EDF refused the credentials: check the account number and the API key.');
    }
    if (!response.ok) {
      // The URL is not logged on purpose: it carries the account number.
      throw new Error(`EDF Energy HTTP ${response.status}`);
    }
    return response.json();
  }

  /** Active electricity agreement, with the meter to read. */
  async function getElectricityPoint(now) {
    const account = await get(`/accounts/${encodeURIComponent(accountNumber)}/`);
    for (const property of account.properties ?? []) {
      for (const point of property.electricity_meter_points ?? []) {
        const agreement = (point.agreements ?? []).find((a) => isCurrent(a, now));
        if (agreement) {
          return {
            mpan: point.mpan,
            serial: point.meters?.[0]?.serial_number,
            tariffCode: agreement.tariff_code,
          };
        }
      }
    }
    throw new Error('No active electricity agreement found on this account.');
  }

  async function getRates(tariffCode, now) {
    const base = `/products/${productCodeOf(tariffCode)}/electricity-tariffs/${tariffCode}`;
    const twoRegister = isTwoRegister(tariffCode);
    const [day, night, standing] = await Promise.all([
      get(`${base}/${twoRegister ? 'day' : 'standard'}-unit-rates/`),
      twoRegister ? get(`${base}/night-unit-rates/`) : null,
      get(`${base}/standing-charges/`),
    ]);
    const dayRate = currentRate(day.results, now);
    return {
      economy7: twoRegister,
      dayRate,
      // A single-rate tariff has one price, day and night alike.
      nightRate: twoRegister ? currentRate(night.results, now) : dayRate,
      standingCharge: currentRate(standing.results, now),
    };
  }

  /** Latest complete day of consumption (kWh) of the meter, `null` if none. */
  async function getConsumption({ mpan, serial }, now) {
    if (!mpan || !serial) {
      return null;
    }
    const from = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString();
    const body = await get(
      `/electricity-meter-points/${mpan}/meters/${serial}/consumption/` +
        `?group_by=day&order_by=-period&page_size=7&period_from=${encodeURIComponent(from)}`,
    );
    const latest = (body.results ?? [])[0];
    if (!latest) {
      return null;
    }
    return { date: latest.interval_start.slice(0, 10), kwh: round(Number(latest.consumption), 3) };
  }

  /**
   * One read of everything the integration shows.
   * @returns {Promise<{ tariffCode: string, economy7: boolean, dayRate: number|null,
   *   nightRate: number|null, standingCharge: number|null,
   *   consumption: { date: string, kwh: number }|null }>}
   */
  async function fetchSnapshot(now = new Date()) {
    const point = await getElectricityPoint(now);
    const rates = await getRates(point.tariffCode, now);
    const consumption = await getConsumption(point, now);
    return { tariffCode: point.tariffCode, ...rates, consumption };
  }

  return { fetchSnapshot };
}
