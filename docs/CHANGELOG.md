# Changelog

All notable changes to this project will be documented in this file.

The format is (read: strives to be) based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

- proper local cache db backfill
- bad quality, appended red B letter
- run boolean represented as color
- 2D status in Nav HUD
- chart title and chart units
- add report group names to json
- filenaming for exports based on report groupname available
- dockerize 
- Plotting currently requires explicit IDCS tag identification, but in the future I would like to add a search and autocomplete feature.

---

## [0.0.27] – 2026-12-12

### Changed:

- Redact sensitive information from the README.

---

## [0.0.26] – 2026-12-11

### Changed:

- Allow lat and lon to be null. They will still show in the telemetry HUD but not the map.

---

## [0.0.25] – 2026-12-11

### Added:

- Log earlier in start CLI command, with try/catch.

---

## [0.0.24] – 2026-12-11

### Added:

- Logging for the CLI "plantmap-sv start" command to the ~/.plantmap-sv/log/ folder.

---

## [0.0.23] – 2026-12-11

### Changed:

- Add explicit prepack to publish.yml

---

## [0.0.22] – 2026-12-11

### Changed:

- Remove three-geo dep.

---

## [0.0.21] – 2026-12-11

### Changed:

- Prepack with copy:cesium.

---

## [0.0.20] – 2026-12-11

### Changed:

- publish.yml, linked to npm

---

## [0.0.19] – 2026-12-11

### Changed:

- Separate out npm run copy:cesium from dev and build.
- Allow scripts set to false for three-geo.

---

## [0.0.18] – 2026-12-10

### Changed:

- Sharpen viewport graphics resolution in viewer instance.
- Improve readme with npm installation, JSON example, plot and download URL information, more screenshots, and more.
- Use differing colors for each geojson asset.

---

## [0.0.17] – 2026-12-07

### Changed:

- Explicitly identify user app data instance folder in .env file so that geojson assets load even when a task is scheduled from another user.
- GeoJSON is succeeding.

---

## [0.0.16] – 2026-12-07

### Changed:

- Adjust instance fallback to app dir over demo for sensors, groups, and geojson. Separation for security.
- Import multiple geojson files, rather than just plant.geojson.

---

## [0.0.15] – 2026-12-04

### Changed:

- Remove postinstall build
- include build in npm pack

---

## [0.0.14] – 2026-12-04

### Changed:

- Postinstall build
- Prevent build from being included in npm pack
- Plot diagnostic removed.

---

## [0.0.11] – 2026-11-30

### Changed:

- Use tsx for bin entry. Move tsx to deps.

---

## [0.0.10] – 2026-11-30

### Changed:

- private: false
- Remove bun uses, standardize to npm

### Added

- start CLI command help and dev flag.

---

## [0.0.9] – 2026-11-29

### Changed:

- Zoom threshold improved with close and far regime.
- Telemetry HUD now includes units.
- Navigation HUD width decreased to accomodate phone screen with no overlap of Telemetry HUD.
- CSV and JSON exports improved to include units and description, and IDCS instead of IESS.
- Multiple axes scaling and normalization with shared unit representation.

### Added:

- Make map center and camera altitude configurable.
- Email process console feedback.

---

## [0.0.8] – 2026-11-19

### Changed:

- Svelte 2 -> Svelte 3

---

## [0.0.7] – 2026-11-02

### Added:

- appServer.host is now configured, but the only use case is for the probe. Because whenyou set this thing up on a machine as self-hosted, it doesn't need to know it's own url. Ergo, the only use case is for 'npx plantmap-sv' CLI commands status, download, and plot, which use src/lib/status/probe.ts:discoverServer() to first check for sa local server and then for the configured appServer host.
- Email settings are now configured in the 'npx plantmap-sv setup' CLI experience, and retained in the relevant config and secret files.
- function getNowSecondsRoundedToTheMostRecentHalfHour() now used to assess now time of it is not provided.

---

## [0.0.6] – 2026-10-29

### Added:

- Plotting, download, cli, status, and tabular requests.
- Plotting Hover HUD, independent with pipeline-eds style CLI call, and in map view on hover.
- Hover telemetry calls data from cached database.
- Email functionality tested, ready to link to cli or curl call download for external transmission.

### Internal:

- Telemetry HUD needs a vertical scrollbar, and for the minimization key to possibly be lower and unmoving.
- We need text size adjustment, and possibly roll controls.

---

## [0.0.5] – 2026-10-15

### Changed:

- Increase memphis-settings to v0.0.8, to use MemphisEnv.requireValue()
- Copy cesium assets in run dev and run build calls, namely targeted at Windows pathing gaps. `node scripts/copy-cesium.mjs`.

---

## [0.0.4] – 2026-10-08

### Changed:

- Polling restructure to keep client instance and not log out for every call.

### Added:

- hook entry point
- bootstrappers for memphis-config, memphis-secret, and memphis-env
- memphis-secret machination, to replace memphis-env usage

---

## [0.0.3] – 2026-10-07

### Changed:

- memphis-secret is now in service.
- plantmap-sv CLI now supports config and secret listing.

---

## [0.0.2] – 2026-10-06

### Changed:

- Linted successfully.
- Exposed plantmap-sv CLI entry
