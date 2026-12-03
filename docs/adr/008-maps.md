# ADR 008 — Maps

**Status:** accepted · 2026-11-30

**Context.** Places have coordinates; the app should show them: the place itself, and a person's life as a journey. Urahn is local-first, so anything that talks to the network needs a reason and an off switch.

**Decision.**

- **MapLibre GL JS with OpenFreeMap vector tiles** (styles `positron` / `dark`, following the app theme). No account, no token, BSD / OSM licences. MapLibre is loaded lazily (`MapFrame` → `map-canvas`), its worker through the bundler (`?worker&url`).
- **One frame, three uses.** `MapFrame` (any points), `JourneyMap` (numbered stops in chronological order, dashed path, the same stops as a list; map and list select each other) on the person page and, fed from the unsaved draft, in the edit view; `PlaceMap` on the place page with the places inside as small dots.
- **Missing coordinates are inherited** from the nearest enclosing place and drawn as "approximate" (dashed pin).
- **Network.** Tiles are requested only while a map is on screen. Settings → Maps switches them off entirely; offline or without WebGL the frame says so instead. Geocoding (Nominatim) runs only on an explicit click in the place form and sends just the place name.

**Consequences.** Maps need a connection (no offline tiles yet). The tile host sees which areas are viewed, never tree data. Reverse geocoding and a map of all places are not built.
