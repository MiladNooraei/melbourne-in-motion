# Local Melbourne geography — sources, licence and preparation

The geographical background is derived exclusively from official **State of Victoria / Department of Transport and Planning Vicmap** vector datasets. No OpenStreetMap features, commercial tiles, satellite imagery, logos or hand-drawn geographic features are used. Map rendering makes no external runtime request.

## Sources verified and acquired

All active extracts were acquired on **26 December 2026**; exact URLs, query parameters, acquisition times, file sizes and SHA-256 fingerprints are recorded in [geography_acquisition.json](geography_acquisition.json). The publisher's ArcGIS item metadata explicitly licenses these datasets under **Creative Commons Attribution 4.0 International**. Item licence notices and layer metadata are preserved alongside the original GeoJSON responses.

| Source | Publisher / official resource | Download layers | Included context |
|---|---|---|---|
| Vicmap Transport | [Official catalogue](https://www.land.vic.gov.au/maps-and-spatial/spatial-data/vicmap-catalogue/vicmap-transport), [DataVic road record](https://discover.data.vic.gov.au/dataset/vicmap-transport-road-line), [publisher item/licence](https://www.arcgis.com/sharing/rest/content/items/9642c88db1284027b41a91b0abd72dfe?f=json) | [Roads, layer 1](https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Transport/FeatureServer/1), [rail infrastructure, layer 2](https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Transport/FeatureServer/2) | Real street/track centre-lines and named railway-station points |
| Vicmap Hydro | [Official service](https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Hydro/FeatureServer), [publisher item/licence](https://www.arcgis.com/sharing/rest/content/items/1e37a8817bc7497da0fbe6abdf5fade5?f=json) | Water area polygons, layer 1; watercourse lines, layer 4 | Yarra River and other real water areas; source-derived river label anchors |
| Vicmap Features of Interest | [Official service](https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Features_of_Interest/FeatureServer), [publisher item/licence](https://www.arcgis.com/sharing/rest/content/items/57b2690423b14af89ae67c6c47606e9f?f=json) | Named points, layer 1; reserve polygons, layer 3 | Actual park/reserve footprints and selected named landmarks |

Attribution: **© State of Victoria (Department of Transport and Planning), Vicmap Transport, Hydro and Features of Interest. CC BY 4.0. Clipped, simplified and labelled by Melbourne in Motion. No endorsement implied.** This appears in full in the guide and asset metadata, with a compact map credit/linked licence beside every view. [Licence text](https://creativecommons.org/licenses/by/4.0/).

No provider API, tile service, key or database is needed to use the finished website. The public feature services are used only by the one-off download script. They are not website dependencies.

## Bounded snapshot and actual contents

Required local context extent (WGS84): **144.922°–145.002° E, −37.828°–−37.800° latitude**. This approximately 7 × 3.1 km strip supplies the wide desktop viewport and pan buffer around the narrow monitored-point extent. It includes adjoining streets for orientation; it is **not** the municipal boundary, a coverage polygon or an analytical catchment. Every analytical point remains one of the 26 qualifying City of Melbourne references.

| Layer | Original features in bounded query |
|---|---:|
| Roads / tracks | 6,134 |
| Named rail-station points (`feature_type_code = 'rail_station'`) | 15 |
| Water area polygons | 7 |
| Watercourse lines | 17 |
| Reserve polygons (`feature_type = 'reserve'`) | 153 |
| Named features-of-interest points | 499 |

The browser asset contains **1,323 grouped road records**, **248 water/park polygon parts**, **66 source-derived labels**, and flat context meshes (534 water triangles, 1,621 park triangles). Labels include actual streets, Flinders Street/Southern Cross/Melbourne Central stations, Flagstaff/Carlton gardens, Melbourne Town Hall, State Library and Yarra River. Labels are deliberately decluttered, not an exhaustive inventory; 3D shows a smaller subset.

Final asset: `website/public/geography/melbourne-context.json`, **468,568 bytes**; diagnostic gzip **137,069 bytes**. The server need not serve a separate `.gz` file. Analytical assets remain unchanged at 2,119,220 bytes; total browser data with geography is **2,587,788 bytes**. Geography is requested only when Places loads. Originals are under `data/raw/geography_vicmap/central_context_v2/` and excluded from Git.

## Reproducible acquisition and preprocessing

Install the project requirements, including pinned Shapely 2.1.2. From the repository root:

```sh
.venv/bin/python scripts/prepare_places_map.py --download
.venv/bin/python scripts/validate_geography.py --require-raw
```

With the preserved originals already present, reproduce without network access:

```sh
.venv/bin/python scripts/prepare_places_map.py
.venv/bin/python scripts/validate_geography.py --require-raw
```

The exact active snapshot reproduces the same asset SHA-256 offline. A first download at a later date may return a different publisher snapshot; it does not recreate an unavailable historical release.

The script:

1. Preserves publisher licence and layer-metadata responses, then makes spatial-envelope queries with explicit WGS84 geometry.
2. Saves every paginated response unchanged, using exclusive file creation. Existing originals are never overwritten. Cached URL changes or fingerprint changes are rejected.
3. Verifies result counts against the publisher's count query and rejects duplicate feature identifiers across pages. The 1,000-record pages avoid silent service-limit truncation.
4. Clips source geometry to the stated bounds and repairs invalid cartographic geometry with GEOS `make_valid`, then uses the same local equirectangular display projection as the existing sensor diagram: east = `(lon − 144.96) × 111195 × cos(−37.81°)`, north = `(lat + 37.81) × 111195`. This is an approximate local display plane, not a survey CRS or new analytical distance calculation.
5. Simplifies **basemap geometry only** by 1.5 m, preserves topology, rounds basemap coordinates to 0.1 m, merges compatible named road segments, and omits line fragments under 3 m / polygon parts under 15 m² for cartographic clarity. No pedestrian observations are modified or aggregated.
6. Derives labels from actual feature names. Station display names append “Station” to the source station name. Road labels use points on actual source lines; water labels use real watercourse geometry nearest the local projection origin. Park labels use representative points on real polygons. Screen label positions may be displaced with leader lines to avoid collisions; **sensor markers are never moved**.
7. Triangulates only the actual water/park footprints for a flat 3D basemap, excluding triangles outside polygons or inside holes. These are geographical context surfaces, not interpolated pedestrian activity.

The 2D view is north-up and has uniform east/north scale. The 3D view uses a fixed reference-point focus extent plus cartographic buffer, an equal horizontal metre scale, and a separate numerical movement-rate z axis. Column bases are 120-metre display glyphs, **not** buildings, sensing footprints or demand areas.

## Investigation notes and limitations

- Official City of Melbourne catalog searches were investigated first; a catalog request was inaccessible through the web reader. An official municipal basemap park layer was discoverable, but did not expose a sufficiently clear dataset-specific reuse notice in that inspection. The consistent, explicitly licensed Victorian Government layers above were used instead.
- An initial smaller extract left excessive empty margins in the wide viewport. It is preserved under `data/raw/geography_vicmap/`; the active bounded strip is separately cached under `central_context_v2/`.
- An initial station filter using a human-readable description returned zero records. Inspection identified the actual publisher code `rail_station`; the original empty response is preserved and the corrected query has a distinct cache key. No station was invented or positioned from a name.
- OpenStreetMap/Overpass and its ODbL were investigated as alternatives but **not integrated**, because suitable official data was available.
- Contemporary geography and 2026 source reference positions do not certify 2025 historical positions. Stations/streets may have changed; they are orientation context. The analytical metadata screen does not turn current coordinates into a surveyed location history.
- Source spatial accuracy and completeness vary. Simplification, label selection and cartographic display do not improve source accuracy. No administrative boundary, route, unmonitored footfall surface or historical relocation is inferred.

Validation evidence is in [geography_validation.json](geography_validation.json) and the interaction/layout review in [places_review.md](places_review.md).
