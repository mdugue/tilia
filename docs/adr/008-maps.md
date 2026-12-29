# ADR 008 — Maps

**Status:** accepted · 2026-11-30

**Context.** Places have coordinates; the app should show them: the place itself, and a person's life as a journey. Urahn is local-first, so anything that talks to the network needs a reason and an off switch.

**Decision.**

- **MapLibre GL JS with OpenFreeMap vector tiles** (styles `positron` / `dark`, following the app theme). No account, no token, BSD / OSM licences. MapLibre is loaded lazily (`MapFrame` → `map-canvas`), its worker through the bundler (`?worker&url`).
- **One frame.** `MapFrame` (any points) for the register of places and `PlaceMap`; since 2026-12-24 a life, a family, a tree and the moves of a place are drawn on `MapStage` (ADR 019). `PlaceMap` on the place page with the places inside as small dots; while editing, a click puts the place on it and its pin is dragged (`put` of `MapCanvas`, D-149).
- **Missing coordinates are inherited** from the nearest enclosing place and drawn as "approximate" (dashed pin).
- **Network.** Tiles are requested only while a map is on screen. Settings → Maps switches them off entirely; offline or without WebGL the frame says so instead. The lookup of a place (Nominatim) runs only on an explicit click and sends the name of the place with the places around it. Which service answers is named by `urahn.app/place-lookup.json`, asked once per session, so it can change without an update of the app (D-149).

**Consequences.** Maps need a connection (no offline tiles yet). The tile host sees which areas are viewed, never tree data. Reverse geocoding is not built. The names on the map are in the language of the app (`words.ts`); the tiles carry them all.
