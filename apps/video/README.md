# Videos

Short tutorial videos of Urahn, made from code so a changed interface means a new render, not a new shoot.

Each video is made in English first and then in the other languages of the app: German, Spanish, French and Brazilian Portuguese (`src/parts/lang.ts`); every language is recorded on its own, so the app, the captions and the voice agree. Every command takes `--video <id>` for the tutorial (the first one without it) and `--lang de|es|fr|pt` for another language. Kokoro speaks English, Spanish, French and Portuguese, not German.

Each video has three parts:

1. **Recording** (`scripts/record.ts`, the steps of each tutorial in `scripts/steps/<video>.ts`): Playwright opens the production build of the web app in a fresh Chromium in the video's language, either empty or with the demo family already open (served as a project the app's e2e hook imports), and clicks through the steps, finding buttons by their i18n key. It writes the recording to `public/recordings/<video>.<lang>.mp4` (not committed) and, next to the video's code, `src/<video>/marks.<lang>.json`: when each step happened and where on the page. The page is laid out at 1280 × 720 and recorded twice as sharp, so the video can zoom in.
2. **Opening shot** (`src/parts/paper-opener.tsx`): a small landscape of paper that shows what the tutorial is about. `scripts/paper` at the root renders it, once as a still and once as a flight of 72 frames; `scripts/flight.ts` makes `public/paper/<id>.mp4` (as long as the title scene) and `<id>.jpg` from them. Both are committed and hold no word, so one pair serves every language. The YouTube thumbnail is the still with the words of `thumb`, exactly where the flight lands. The video about the name keeps the earlier flight over the app's own tree in the dark (`scripts/opener.ts`, `src/parts/opener.tsx`; its picture is not committed).
3. **Video** ([Remotion](https://www.remotion.dev), `src/parts/tutorial-video.tsx` for all of them): the opening shot with the title, question, the recording in a browser window with camera moves, pointer, dragged file and captions, the gains, and the closing card. Camera, pointer and captions are placed from `marks.json`, so a new recording moves them along. The camera keeps a few rules (`src/parts/camera.ts`, checked by a test); the `tutorial-videos` skill explains them and how to check a render.

A tutorial is `src/<video>/index.ts` (its steps on the marks, its camera, its music, its thumbnail) and `src/<video>/copy.ts` (what it shows and says, one block per language), listed in `src/videos.ts`. When everything happens is worked out in one place, `src/parts/tutorial.ts`; video, voice and subtitles all read it from there. A new tutorial is those two files, its steps in `scripts/steps/` and an entry in `src/videos.ts`, `scripts/record.ts` and `scripts/opener.ts`.

Only the demo family appears; no real data goes into a recording.

## Voice, music and subtitles

- **Voice**: one file per spoken line in `public/voice/<video>/<lang>/<line>.wav` (not committed). `bun run voice` makes them on this computer. A speech service would be fine too: the rule that nothing goes to a service covers family data while the app runs, not the making of videos (Manuel, 2026-12-06), and the scripts only hold the demo family anyway.
  - [Azure Speech](https://learn.microsoft.com/azure/ai-services/speech-service/) for German, Spanish, French and Brazilian Portuguese: set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` (the endpoint is built from the region). The voices per language are in `AZURE` in `scripts/voice.ts` (`AZURE_VOICE` tries another). An HD voice gets the text as it is; a standard one gets English program names marked as English and "Urahn" as a phoneme. A line longer than its slot is said up to 25 % faster; one that still does not fit is named and wants shorter words. An HD voice reads a little differently on every run.
  - [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (English, and Spanish, French, Brazilian Portuguese without Azure; no German; open weights under Apache 2.0, the most natural): download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from its release "model-files-v1.0" into a folder and set `KOKORO_DIR` to it; needs [uv](https://docs.astral.sh/uv/). `KOKORO_VOICE` picks the voice (default `af_heart`), `KOKORO_SPEED` the pace. "Urahn" is left to its own reading; `URAHN_IPA` tries another one (IPA).
  - [Piper](https://github.com/rhasspy/piper) with `PIPER_MODEL`, for German for example the voice Thorsten (CC0).
  - macOS `say` otherwise (`SAY_VOICE`; a Premium voice from the system settings sounds far better, but Apple's terms for published videos are unclear).

  To speak them yourself, `bun run voice --list` prints each line with the time it has; save each as its own file under that name. A line without a file is simply left silent.

- **Music**: `src/parts/music.ts` lists the pieces, their licence and their beat (tempo, first beat of a bar, the beats where the gains and the logo come in, how long it runs after the logo). The files go to `public/music/` and are not committed, as their licence does not allow passing them on alone. The scenes are laid on the bars of the music: each scene is fully in view on the first beat of a bar, the recording takes as many bars as it needs, the gains come in where the music has them and the logo cuts in on a hit. The video starts the music file wherever that works out, so a piece's beat is measured once and every tutorial can use it. The music fades in and out and steps back while someone speaks.
- **Subtitles**: `bun run subtitles` writes `out/<video>.<lang>.srt` from the spoken lines, for the upload to YouTube. The step captions in the video stay, for viewers without sound.

## Commands

```sh
bun run --filter @urahn/web build      # the app the recording shows
bun run --filter @urahn/video record --video add-relatives     # recording + marks.en.json
bun run --filter @urahn/video flight --video add-relatives --frames out/add-relatives --still out/add-relatives.png  # public/paper, from scripts/paper
bun run --filter @urahn/video studio                           # preview and adjust in Remotion Studio
bun run --filter @urahn/video voice --video add-relatives      # public/voice/add-relatives/en/*.wav
bunx remotion render src/index.ts add-relatives-en out/add-relatives.en.mp4
bun run --filter @urahn/video subtitles --video add-relatives  # out/add-relatives.en.srt
bunx remotion still src/index.ts add-relatives-thumb-en out/add-relatives.en.png  # YouTube thumbnail
```

The recording needs the Chromium of this folder's Playwright (`bunx playwright install chromium` in this folder), or another one through `CHROMIUM_PATH`. Remotion downloads its own browser on the first render; where it cannot (a sandbox without that network), pass one with `--browser-executable`.

## Videos

| Id | Title | Length |
| --- | --- | --- |
| `open-gedcom` | Open a GEDCOM file, free and without signing up (DE: GEDCOM-Datei öffnen) | about 51 s |
| `add-relatives` | Add relatives, right in the family tree | about 55 s |
| `kinship` | How are two people related? | about 50 s |
| `backup` | Back up and take it along | about 56 s |
| `views` | Three views of your family: tree, fan chart, pedigree | about 59 s |

### The name

`src/name/` is no tutorial but a short, self-mocking video about the name: the generated voice gets "Urahn" wrong (as it really does), takes the word apart, grows the rings of the logo from every "ur", and is put right by Manuel, who says it himself. It is made across (`name-en`, channel trailer, the site) and upright (`name-upright-en`, Shorts, Reels, X), from one set of scenes whose sizes go by the shorter side, with captions burnt in for viewing without sound. Its lines are in `src/name/index.ts`; lines with `ipa` are spoken as written there, and the line marked `recorded` is Manuel's own file, `public/voice/name/en/manuel.wav`, which `bun run voice` leaves alone.

```sh
bun run --filter @urahn/video voice --video name
bunx remotion render src/index.ts name-en out/name.en.mp4
bunx remotion render src/index.ts name-upright-en out/name-upright.en.mp4
bun run --filter @urahn/video subtitles --video name
```

## Licence

Remotion is free for individuals and companies of up to three people; above that it needs a company licence (see "Remotion License" in the `remotion-best-practices` skill).
