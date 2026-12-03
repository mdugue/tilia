# Videos

Short tutorial videos of Urahn, made from code so a changed interface means a new render, not a new shoot.

Each video has two halves:

1. **Recording** (`scripts/record.ts`): Playwright opens the production build of the web app in a fresh Chromium, imports the demo family and clicks through the steps. It writes the recording to `public/recordings/<video>.mp4` (not committed) and, next to the video's code, `src/<video>/marks.json`: when each step happened and where on the page. The page is laid out at 1280 × 720 and recorded twice as sharp, so the video can zoom in.
2. **Video** (`src/<video>/video.tsx`, [Remotion](https://www.remotion.dev)): title, question, the recording in a browser window with camera moves, pointer, dragged file and captions, the gains, and the closing card. Camera, pointer and captions are placed from `marks.json`, so a new recording moves them along.

Only the demo family appears; no real data goes into a recording.

## Commands

```sh
bun run --filter @urahn/web build      # the app the recording shows
bun run --filter @urahn/video record   # recording + marks.json
bun run --filter @urahn/video studio   # preview and adjust in Remotion Studio
bun run --filter @urahn/video render   # out/gedcom-oeffnen.mp4
```

The recording needs the Chromium of Playwright 1.64 (`bunx playwright install chromium` in this folder), or another one through `CHROMIUM_PATH`. Remotion downloads its own browser on the first render; where it cannot (a sandbox without that network), pass one with `--browser-executable`.

## Videos

| Id | Title | Length |
| --- | --- | --- |
| `gedcom-oeffnen` | GEDCOM-Datei öffnen, kostenlos und ohne Anmeldung | about 42 s |

## Licence

Remotion is free for individuals and companies of up to three people; above that it needs a company licence (`remotion-license` skill).
