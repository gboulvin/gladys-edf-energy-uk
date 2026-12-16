# EDF Energy UK

Economy 7 / GoElectric rates and consumption from your EDF Energy UK account (cloud, United Kingdom only).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **EDF Energy UK** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Account number**: your EDF Energy account number (`A-12345678`);
- **API key**: the key of your online account (stored as a secret);
- **Refresh interval**: how often the account is read (5 minutes minimum, 30 by default).

Save, then use **Test the connection** to check the credentials.

## Usage

The **EDF Energy account** device appears in the Discovery tab. Create it to get: day unit rate, night unit rate (equal to the day rate on a single-rate tariff), standing charge (all in pounds) and the latest daily consumption in kWh. Rates are in £ per kWh and £ per day.

## Scenes and dashboards

- Triggers: **Rates changed** (variables `tariff_code`, `day_rate`, `night_rate`, `standing_charge`) and **New daily consumption** (`date`, `kwh`).
- Action: **Refresh EDF data** reads the account at once and returns the tariff code, the rates and the latest consumption.
- Widget **EDF Energy**: tariff, rates, daily consumption and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-edf-energy-uk/issues).
