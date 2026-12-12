# Nearby Exoplanet Atlas

Canonical, byte-deterministic `CC0-1.0` records for 30 confirmed nearby and benchmark exoplanets queried from the live NASA Exoplanet Archive (`pscomppars` table).

[Review a worked example](docs/QUALITY-GAUNTLET.md) and check its source, arithmetic and presentation.

## Interactive Atlas & Live Exports

- Interactive viewer: https://loopfunder.github.io/exoplanet-atlas/
- Usage guide: https://loopfunder.github.io/exoplanet-atlas/use.txt
- Verified catalogue (`loopfunder-data-catalog-v1`): https://loopfunder.github.io/exoplanet-atlas/catalog.json
- Bulk NDJSON export: https://loopfunder.github.io/exoplanet-atlas/data.ndjson
- Bulk CSV export: https://loopfunder.github.io/exoplanet-atlas/data.csv
- Frictionless Data Package: https://loopfunder.github.io/exoplanet-atlas/datapackage.json

## Local Verification & Build

```sh
npm test
npm run check -- --all
npm run build
npm run registry
npm run catalog
npm run release
```

To refresh canonical records from the live NASA Exoplanet Archive TAP endpoint (`pscomppars`):

```sh
npm run fetch
```

## Licences

- Data records (`data/`), SVG cards (`thumbs/`), and `datapackage.json`: `CC0-1.0` (Public Domain Dedication, see `LICENSE-ASSETS`).
- Tooling, viewer, tests, and workflows (`tools/`, `src/`, `test/`, `index.html`): `Apache-2.0` (see `LICENSE`).
