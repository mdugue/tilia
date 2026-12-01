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

GitHub Actions runs the same gates on every pull request and on `main` (`.github/workflows/qa.yml`, on Linux, so without the WKWebView smoke tests). The two jobs to require in the branch protection of `main` are `Format, types, lint, tests, builds` and `Desktop shell (cargo check)`.

## Layout

| Workspace | What it holds |
| --- | --- |
| `packages/core` | Domain: Drizzle SQLite schema and migrations, historical dates, phonetics, kinship, plausibility checks, GEDCOM 5.5.1 / 7.0, GEDZIP, `.tilia` archives, storage ports |
| `packages/ui` | The whole frontend: person pages, registers, one tree page (graph, fan chart, pedigree), tools, DE/EN/ES/FR/PT |
| `apps/web` | PWA shell; SQLite WASM in OPFS inside a worker, optional project folders (Chromium) |
| `apps/desktop` | Tauri shell; project folders `Name.tilia/` with `tree.sqlite` and `media/` |

## File formats

- **Project folder** (desktop, Chromium): `Name.tilia/tree.sqlite` + `media/<aa>/<sha256>.<ext>`
- **`.tilia`**: ZIP of manifest, `tree.sqlite` and media — the lossless way between desktop, web and iPhone
- **`.ged` / `.gdz`**: GEDCOM 5.5.1 and 7.0 import and export, GEDZIP with media

### Media formats

The import (button, drag & drop, media strip) accepts the extensions in `SUPPORTED_MEDIA_EXTENSIONS` (`packages/core/src/media/formats.ts`); anything else — archives such as `.zip` included — is refused with a message naming the file. Files are stored byte for byte, never transcoded.

| Kind | Extensions | Thumbnail | Preview |
| --- | --- | --- | --- |
| Images | jpg, jpeg, png, gif, webp, avif, bmp, svg, heic, heif, tif, tiff | yes, if the engine decodes the format (HEIC/HEIF/TIFF usually only in WebKit) | image with regions |
| Video | mov, mp4, m4v, webm, mkv, avi, mpg, mpeg, 3gp | poster frame, if the engine decodes the codec | native player |
| Audio | mp3, m4a, aac, wav, ogg, oga, opus, flac, aif, aiff | icon | native player |
| Documents | pdf · txt, md, csv · rtf, doc, docx, odt, xls, xlsx, ods | icon | PDF viewer · text (first 200 KB) · icon and "Save a copy" |

- **Playback depends on the engine, not on Tilia.** The container (`.mov`, `.mp4`) says little; the codec inside decides. Measured with generated samples (320×240 and 1080p HEVC with AAC): WebKit (Safari, and the WKWebView of the macOS desktop app) plays H.264 and HEVC in `.mov`/`.mp4`; headless Chrome 158 plays H.264 in `.mov`, `.mp4` and `.mkv`, but for HEVC it reports `canPlayType() === ""`, `mediaCapabilities.decodingInfo().supported === false` and plays the sound only (regular Chrome can decode HEVC only where the device offers a hardware decoder; not measured). `.avi` plays in neither. When a file cannot be played, Tilia says so, keeps the file unchanged and offers "Save a copy"; such videos also get no poster frame.
- **Playback copies.** For a video an engine cannot play, Tilia can keep an H.264/AAC MP4 next to the untouched original (`createPlaybackCopy` in `packages/core/src/media/playback.ts`). The copy is its own `media_items` row (`derived_from_id`, `derivative_kind = "playback"`): it is hidden from the gallery and from GEDCOM/GEDZIP export, travels in `.tilia` archives and project folders, and is deleted with its original. The preview then plays the copy and says so. The desktop app converts with the system's `/usr/bin/avconvert` on macOS (preset `Preset1920x1080`, so larger videos are scaled down; 4 s of 1080p HEVC took about 2 s) or with `ffmpeg` from the `PATH` elsewhere — nothing is bundled — and does so automatically for HEVC videos after import. The web app has the adapter (`apps/web/src/platform/playback.ts`, loaded lazily through `loadPlaybackTranscoder`) but ships **no converter yet**: the usual FFmpeg-WebAssembly build (`@ffmpeg/core`) is GPL because it contains x264, which needs a licensing decision first. Until then the browser plays copies made on the desktop and otherwise explains that it cannot play the file.
- **Large files are held in memory.** Import, preview and export read a file completely into RAM. Originals above 150 MB are therefore not loaded for preview until you press "Load".
- **`.tilia` export is built in memory** (`zipSync` in `packages/core/src/archive/tilia.ts`): all media plus the finished archive exist in RAM at the same time. Measured on an Apple-silicon Mac: a single 300 MB and a single 1 GB video import and export fine in WebKit (export about 1 s and 4 s); in Bun, 0.9 GB and 2.1 GB of media export in 2.5 s and 6 s with a peak of roughly 4.5 GB and 9 GB of process memory, and 4.4 GB fails with `RangeError: Out of memory`. Treat about 2 GB of media per project as the upper bound for `.tilia` export on a desktop machine and expect far less on phones (not measured); for larger collections use a project folder, which needs no export.

## Documentation

`AGENTS.md` (rules for contributors and agents), `docs/DOMAIN_ANALYSIS.md`, `docs/DECISIONS.md`, `docs/adr/`, `PROGRESS.md`.

Demo data: [`docs/DEMO_FAMILIES.md`](docs/DEMO_FAMILIES.md) lists both demo projects and every showcase case with its ids.
