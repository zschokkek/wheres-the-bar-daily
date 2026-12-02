# Where’s the bar?

A small daily map guessing game for NYC and the Boston area, including Cambridge, Somerville, and Brookline. Everyone gets the same five bars or restaurants in the same order for each city, one guess per round. New challenges arrive at midnight Eastern (America/New_York), including daylight-saving changes.

[Play NYC](https://zschokkek.github.io/wheres-the-bar-daily/?city=nyc) · [Play Boston](https://zschokkek.github.io/wheres-the-bar-daily/?city=boston)

## Run locally

```sh
python3 -m http.server 4173 --directory docs
```

Open http://localhost:4173. No install or build step. The map requires internet access and a browser with WebGL.

## Edit

- `docs/bars.json`: 100 places per city, venue types, addresses, coordinates, and source links.
- `docs/app.mjs`: map and five-round game flow.
- `docs/core.mjs`: distance, scoring, Eastern dates, and deterministic daily selection.
- `docs/hold.mjs`: hold-to-guess gesture, with early-release and drag cancellation.
- `docs/style.css`: plain responsive layout.

Scores run from 0 to 100 per round. A guess within 100 meters earns 100; after that the score falls exponentially with distance. Starting with the December 1, 2026 challenge, the decay distance is 800 meters: about 61 points at 500 m, 32 at 1 km, and 9 at 2 km. Earlier challenges retain the previous 1,600-meter curve so existing results remain comparable. Rounds are weighted ×1, ×1, ×2, ×3, ×3, for a maximum of 1,000, matching [MapTap’s round weights](https://maptap.gg/faq). Progress and completed scores are saved in localStorage by city and Eastern calendar date, so refreshing or switching cities preserves that day’s attempt. If storage is blocked, progress lasts for the current page only. There are no accounts or shared leaderboards.

Starting December 3, 2026, daily selection advances five places through a shared, deterministically shuffled 100-place deck for each city. Every rolling 20-day window covers the full deck with no repeats, including across cycle boundaries. The fixed order repeats after 20 days. Earlier challenges retain the previous city/date seed. Stable venue IDs and Eastern dates give everyone the same five places in the same order regardless of their device’s time zone. The static app uses the device clock and schedules the next Eastern midnight; it also checks the date when returning to the page or placing a guess. Completed games can be reviewed until the next challenge, without rerolling the places.

Hold the left mouse button (or a finger) still on the map for 650 ms to place and submit a guess. A short click only places a pin; dragging pans without guessing. The Guess button remains available.

After five rounds, Copy score copies the city, challenge date, weighted total, five round-color squares, and a link to play. It never includes the bar names or locations. Supported devices also show a Share button for the native share sheet. If clipboard access is blocked, selectable score text appears instead.

## Data and map

100 NYC places and 100 Boston-area places, mixing bars and restaurants. Boston has 40 in Boston, 25 in Cambridge, 20 in Somerville, and 15 in Brookline. The expanded catalog and no-repeat rotation begin December 3, 2026 at midnight Eastern; all earlier challenges and saved progress keep their original answers. Distinct branches have location labels in their prompts.

The December 2 catalog expansion uses [NYC DOHMH restaurant inspection records](https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j), [Boston active food establishment licenses](https://data.boston.gov/dataset/active-food-establishment-licenses), [Cambridge food establishment permits](https://data.cambridgema.gov/Inspectional-Services/Food-Establishment-Permits/iect-ma2e), and the [City of Somerville business directory](https://cos-explore.somervillema.gov/explore-somerville/). These public municipal records supply names, addresses, and coordinates; the selection is curated, not a full directory. Brookline addresses come from the venues’ own sites, with coordinates from the US Census geocoder. Catalog entries retain source links, source identifiers where available, and the date checked. License/inspection listings are a dated snapshot, not a guarantee of current opening hours or operation.

The original 43 entries retain their November 28/30 venue website checks and NYC Planning / US Census address points. The 100-meter scoring allowance accounts for address interpolation and building entrances. Each revealed address links to its source.

Map data © OpenStreetMap contributors, rendered with Leaflet 1.9.4, MapLibre GL JS 5.24.0 and the MapLibre Leaflet adapter 0.1.4. Tiles and base style from OpenFreeMap / OpenMapTiles. Business labels are excluded from the map. Street and water labels remain. Vendored libraries retain their own licenses.

## Test

```sh
npm test
```

## Hosting

GitHub Pages serves the `docs/` directory on `main`. Push changes to update the site.
