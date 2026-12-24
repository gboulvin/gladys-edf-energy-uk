# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- EDF Energy UK integration: day and night unit rates (Economy 7, GoElectric), standing charge and latest daily consumption read from the EDF (Kraken) cloud API, with the `rates_changed` and `new_consumption` scene triggers, the `refresh_data` scene action, the `edf_status` dashboard widget and a connection test button.
- United Kingdom only (`countries: ["GB"]`), cloud transport, descriptions in English, French, German and Spanish.

### Fixed

- The `account_number` config field uses the `string` type (`text` is not accepted by the store).

### Changed

- The template demo code (weather, plug, light, camera...) is removed.
- Dependency `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest version.

[Unreleased]: https://github.com/gboulvin/gladys-edf-energy-uk/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-edf-energy-uk/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-edf-energy-uk/releases/tag/v1.1.0
