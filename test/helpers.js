// Fake EDF (Kraken) API: no network in the tests.
export const TARIFF = 'E-2R-GOELEC-A';

export function fakeEdf({
  dayPence = 28.5,
  nightPence = 9.5,
  day = '2026-12-15',
  kwh = 12.345,
} = {}) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const path = new URL(url).pathname.replace('/v1', '');
    const ok = (body) => ({ ok: true, status: 200, json: async () => body });
    const rate = (value) =>
      ok({
        results: [{ value_inc_vat: value, valid_from: '2020-01-01T00:00:00Z', valid_to: null }],
      });
    if (path.startsWith('/accounts/')) {
      return ok({
        properties: [
          {
            electricity_meter_points: [
              {
                mpan: '1234567890123',
                meters: [{ serial_number: 'SN1' }],
                agreements: [
                  {
                    tariff_code: 'E-1R-OLD-A',
                    valid_from: '2010-01-01T00:00:00Z',
                    valid_to: '2020-01-01T00:00:00Z',
                  },
                  { tariff_code: TARIFF, valid_from: '2020-01-01T00:00:00Z', valid_to: null },
                ],
              },
            ],
          },
        ],
      });
    }
    if (path.endsWith('/day-unit-rates/')) return rate(dayPence);
    if (path.endsWith('/night-unit-rates/')) return rate(nightPence);
    if (path.endsWith('/standard-unit-rates/')) return rate(dayPence);
    if (path.endsWith('/standing-charges/')) return rate(50);
    if (path.includes('/consumption/')) {
      return ok({ results: [{ interval_start: `${day}T00:00:00Z`, consumption: kwh }] });
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { fetchImpl, calls };
}
