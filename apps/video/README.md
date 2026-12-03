# Videos

Short tutorial videos of Urahn, made from code so a changed interface means a new render, not a new shoot.

Each video has two halves:

1. **Recording** (`scripts/record.ts`): Playwright opens the production build of the web app in a fresh Chromium, imports the demo family and clicks through the steps. It writes the recording to `public/recordings/<video>.mp4` (not committed) and, next to the video's code, `src/<video>/marks.json`: when each step happened and where on the page. The page is laid out at 1280 × 720 and recorded twice as sharp, so the video can zoom in.
2. **Video** (`src/<video>/video.tsx`, [Remotion](https://www.remotion.dev)): title, question, the recording in a browser window with camera moves, pointer, dragged file and captions, the gains, and the closing card. Camera, pointer and captions are placed from `marks.json`, so a new recording moves them along.

What is said and when lives in `src/<video>/script.ts`: the scenes, the spoken lines and their times. Video, voice and subtitles all read it from there.

Only the demo family appears; no real data goes into a recording.

## Voice, music and subtitles

- **Voice**: one file per spoken line in `public/voice/<video>/<line>.wav` (not committed). `bun run voice` makes them on a Mac with the system voice (`SAY_VOICE`, default "Anna"; a Premium voice from the system settings sounds far better), or with [Piper](https://github.com/rhasspy/piper) when `PIPER_MODEL` points to a voice such as Thorsten (German, CC0). To speak them yourself, `bun run voice --list` prints each line with the time it has; save each as its own file under that name. A line without a file is simply left silent. Only offline voices: the text is demo content, but nothing goes to a speech service.
- **Music**: a licence-free piece (YouTube Audio Library, Pixabay Music) at `public/music/<video>.mp3` (not committed). It fades in and out and steps back while someone speaks.
- **Subtitles**: `bun run subtitles` writes `out/<video>.de.srt` from the spoken lines, for the upload to YouTube. The step captions in the video stay, for viewers without sound.

## Commands

```sh
bun run --filter @urahn/web build      # the app the recording shows
bun run --filter @urahn/video record   # recording + marks.json
bun run --filter @urahn/video studio   # preview and adjust in Remotion Studio
bun run --filter @urahn/video voice    # public/voice/gedcom-oeffnen/*.wav (Mac or Piper)
bun run --filter @urahn/video render   # out/gedcom-oeffnen.mp4
bun run --filter @urahn/video subtitles # out/gedcom-oeffnen.de.srt
```

The recording needs the Chromium of Playwright 1.64 (`bunx playwright install chromium` in this folder), or another one through `CHROMIUM_PATH`. Remotion downloads its own browser on the first render; where it cannot (a sandbox without that network), pass one with `--browser-executable`.

## Videos

| Id | Title | Length |
| --- | --- | --- |
| `gedcom-oeffnen` | GEDCOM-Datei öffnen, kostenlos und ohne Anmeldung | about 48 s |

## Licence

Remotion is free for individuals and companies of up to three people; above that it needs a company licence (`remotion-license` skill).
