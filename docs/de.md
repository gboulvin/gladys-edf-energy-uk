# EDF Energy UK

Economy-7-/GoElectric-Tarife und Verbrauch Ihres EDF-Energy-UK-Kontos (Cloud, nur Vereinigtes Königreich).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **EDF Energy UK** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Kontonummer**: Ihre EDF-Energy-Kontonummer (`A-12345678`);
- **API-Schlüssel**: der Schlüssel Ihres Online-Kontos (wird geheim gespeichert);
- **Aktualisierungsintervall**: wie oft das Konto gelesen wird (mindestens 5 Minuten, standardmäßig 30).

Speichern Sie und prüfen Sie die Zugangsdaten mit **Verbindung testen**.

## Verwendung

Das Gerät **EDF Energy account** erscheint im Tab Erkennung. Legen Sie es an, um zu erhalten: Tagtarif, Nachttarif (bei einem Einheitstarif gleich dem Tagtarif), Grundgebühr (in Pfund) und den letzten Tagesverbrauch in kWh. Die Preise gelten pro kWh bzw. pro Tag.

## Szenen und Dashboards

- Auslöser: **Tarife geändert** (Variablen `tariff_code`, `day_rate`, `night_rate`, `standing_charge`) und **Neuer Tagesverbrauch** (`date`, `kwh`).
- Aktion: **EDF-Daten aktualisieren** liest das Konto sofort und liefert Tarifcode, Preise und letzten Verbrauch.
- Widget **EDF Energy**: Tarif, Preise, Tagesverbrauch und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-edf-energy-uk/issues).
