# Tilia

Local-first genealogy suite: one shared React frontend, shipped as a Tauri v2 desktop app and as an offline-capable PWA. Your tree lives in a SQLite file on your device.

## Start

```bash
bun install
bun run dev:web        # PWA at http://localhost:5173
bun run dev:desktop    # Tauri window (needs the Rust toolchain)
```

On the start screen, **Demo-Projekt laden** opens a nine-generation sample family.

## Check

```bash
bun run gates          # format, types, lint, tests, both builds, cargo check
```

Individually: `bun fmt --check`, `bun check`, `bun run lint`, `bun test`, `bun run --filter @tilia/web build`, `bun run --filter @tilia/desktop build`, `cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml`.

`bun test` includes real-browser smoke tests (WKWebView through `Bun.WebView`, macOS only) that need a web build in `apps/web/dist`; set `TILIA_SKIP_BROWSER=1` to skip them.

## Layout

| Workspace | What it holds |
| --- | --- |
| `packages/core` | Domain: Drizzle SQLite schema and migrations, historical dates, phonetics, kinship, plausibility checks, GEDCOM 5.5.1 / 7.0, GEDZIP, `.tilia` archives, storage ports |
| `packages/ui` | The whole frontend: worksheet, registers, family graph, fan chart, tools, DE/EN |
| `apps/web` | PWA shell; SQLite WASM in OPFS inside a worker, optional project folders (Chromium) |
| `apps/desktop` | Tauri shell; project folders `Name.tilia/` with `tree.sqlite` and `media/` |

## File formats

- **Project folder** (desktop, Chromium): `Name.tilia/tree.sqlite` + `media/<aa>/<sha256>.<ext>`
- **`.tilia`**: ZIP of manifest, `tree.sqlite` and media — the lossless way between desktop, web and iPhone
- **`.ged` / `.gdz`**: GEDCOM 5.5.1 and 7.0 import and export, GEDZIP with media

## Documentation

`AGENTS.md` (rules for contributors and agents), `docs/DOMAIN_ANALYSIS.md`, `docs/DECISIONS.md`, `docs/adr/`, `PROGRESS.md`.
