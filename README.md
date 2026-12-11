# Where’s the bar?

Five daily map guesses, now across eight US cities: New York City, Boston, Chicago, Los Angeles, San Francisco, Washington DC, Seattle and Austin. Boston includes Cambridge, Somerville and Brookline. The design stays plain: choose a city, read a place name, guess on the map.

[Play the bar game](https://zschokkek.github.io/wheres-the-bar-daily/) · [Try bars + restaurants](https://zschokkek.github.io/wheres-the-bar-daily/test/) · [Original NYC/Boston game](https://zschokkek.github.io/wheres-the-bar-daily/classic/)

## Two builds

- Main: 150 bars per city, five per day, with no repeats in any rolling 30-day window.
- Restaurant test (`/test/`): the same 150-bar catalog plus 50 restaurants per city. Every challenge has three bars and two restaurants, with no repeats in any rolling 25-day window. Its scores and daily selection are separate from the main game.

Everyone gets the same places in the same order for a given city, date and build. Challenges reset at midnight Eastern, including daylight saving changes. Fixed, deterministically shuffled category decks advance daily from December 11, 2026; bar decks cycle after 30 days in the main game, and the mixed decks after 50 days (bars) and 25 days (restaurants). Catalog order does not affect selection. The static app uses the device clock.

The original game remains under `/classic/`, using the original data, rules and localStorage keys. Old saved attempts are preserved there. New attempts use separate keys by catalog version, mode, city and date. No accounts or shared leaderboard; blocking localStorage limits saving to the current tab.

## Play and scoring

Click to place a pin, then press Guess. Holding the left mouse button or a finger still for 650 ms places and submits the guess. Releasing early does not submit, and dragging pans. Keyboard players can focus the map, pan with arrows, zoom with +/- and press Enter to place a center pin, then use Guess.

Each round is 0–100. Within 100 meters is perfect; beyond that, `round(100 * exp(-(meters - 100) / 800))`. That gives about 61 points at 500 m, 32 at 1 km and 9 at 2 km. Rounds are weighted ×1, ×1, ×2, ×3, ×3, for a maximum of 1,000.

Copy score shares the city, date, build, weighted total, five colored squares and a playable link, without answers. Devices supporting native sharing also show Share. If clipboard access is unavailable, selectable text appears. Refreshing, changing cities, or returning from another tab preserves progress; a new day starts a new challenge.

## Run and test

```sh
python3 -m http.server 4173 --directory docs
npm test
```

Open http://localhost:4173. No install or build step. The map needs internet and WebGL. Tests cover all catalogs, deterministic daily selection, repeat-free windows, date/DST boundaries, storage isolation, score restoration, hold/drag behavior, share links and legacy rules.

## Edit

- `docs/cities.mjs`: city IDs, labels, coverage and catalog version.
- `docs/data/2026-12-11/*.json`: one 200-place catalog per city, including stable IDs, categories, addresses, coordinates and source links.
- `docs/core.mjs`: Eastern dates, decks, distance and scoring.
- `docs/session.mjs`: versioned save keys and validation of saved attempts.
- `docs/app.mjs`: map, city switching and five-round flow, shared by both builds.
- `docs/test/index.html`: the test entry point, selecting `data-mode="mixed"`.
- `docs/hold.mjs` / `docs/share.mjs`: gestures and spoiler-free score sharing.
- `docs/style.css`: responsive layout.
- `docs/classic/`: frozen original game; shared vendored map assets live one directory up.

To add a city, curate a catalog with 150 distinct bars and 50 distinct restaurants, add city configuration and selector options to both entry pages, and extend geographic validation in `game.test.mjs`. Every place needs `{id, city, name, kind, address, lat, lng, source}`. IDs must remain stable, coordinates must come from a source, and a missing street address must not be invented. Check branches, duplicate map objects, city boundaries and known closures. Preserve per-record attribution and update the data credits.

Do not silently edit an in-use catalog: it could change the daily answer for someone already playing. Publish a new versioned catalog and deliberately update the version/epoch, preserving the previous build when retaining old attempts is necessary. Keep the main and test HTML structure synchronized.

## Data and map

1,600 places total: 1,200 bars and 400 restaurants. [Data downloads, city coverage and credits](https://zschokkek.github.io/wheres-the-bar-daily/data-sources.html) are published with the game. Review date: December 11, 2026. This is a curated public-data snapshot, not a live business directory; source listings can lag closures and relocations. The 100-meter scoring allowance accommodates address/parcel coordinates.

Venue and map data © OpenStreetMap contributors. OSM-derived catalogs are distributed under ODbL 1.0; see `docs/data/LICENSE.txt`. NYC/Boston also use municipal and original venue sources. Chicago, LA, SF and DC entries were corroborated against municipal business/license records where available (200/200, 115/200, 182/200 and 174/200 respectively). Seattle and Austin use OSM with closure spot-checks. All final catalogs retain exact source URLs. No descriptions or reviews were copied.

Map tiles and style: OpenFreeMap / OpenMapTiles. Rendering: Leaflet 1.9.4, MapLibre GL JS 5.24.0 and the MapLibre Leaflet adapter 0.1.4. Business labels are removed; street and water labels remain. Vendored libraries retain their own licenses.

## Hosting

GitHub Pages serves `docs/` from `main`. No build workflow is required; `.nojekyll` keeps ES modules and versioned data paths intact. Push to deploy. If a Pages run becomes stuck, request a fresh Pages build via the GitHub API instead of repeatedly rerunning the old Actions job.
