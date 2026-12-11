---
name: tutorial-videos
description: Makes and revises the Urahn tutorial videos in apps/video (Playwright recording, Remotion video, Kokoro voice, music on the beat). Use when adding a tutorial, changing its camera, captions, texts, voice, music or typography, or when a video looks hectic, stutters or sounds wrong.
---

# Tutorial videos

How the pipeline works is in `apps/video/README.md`. This skill holds the rules Manuel agreed to over several rounds (December 2026) and how to check a render against them. A render takes about 5 minutes per video in the cloud; run each `remotion render` on its own, in the background, with a long timeout.

## Camera

The camera lives in `src/parts/camera.ts`; a tutorial only lists its shots (`shots` in `src/<id>/index.ts`). `src/parts/__tests__/camera.test.ts` checks every tutorial against the rules below, so `bun test apps/video` fails before a hectic video is rendered.

Where the rules come from: screen-recording tools (Screen Studio, Screenify, 240fps, Dina) agree on a zoom of about 1.5 to 2 times, holding at least 1.5 to 3 s, no more than one zoom every 3 to 4 s, clicks close together sharing one zoom, ease-in-out curves; cinematography adds that every move needs a motivation, and that a move overused loses its effect (M. David Mullen); van Wijk and Nuij's work on zooming and panning (d3.interpolateZoom) shows that pan and zoom must be one motion.

1. **Wide is home.** Start wide and come back to wide. Charts, trees and anything about how things lie to each other stay wide.
2. **Come closer only to read or find something small**: a dialog, a popover, a small menu, a result in words. Not for a button that is plainly visible.
3. **Three distances only**: `wide`, `near` (1.45, a dialog with what is around it), `close` (1.85, a dialog or popover alone). No in-between values, no small corrections.
4. **One frame for a passage.** Several steps that happen in one area share one shot; find a frame that holds them all (a dialog that opens and the place it adds to) instead of moving between them. If the next step is outside the frame, go wide first, at the moment the pointer sets off (`<step>:move`).
5. **Every move has a reason**: an action is about to happen there, or its result appears. Start it at that mark, not "somewhere around".
6. **Hold**: after a move lands, the frame stays still for at least 2 s (`HOLD_S`). A move that hardly changes the picture is left out. Both are test failures.
7. **One motion**: the frame scales about the point that stays put on the screen; never animate x, y and zoom on separate curves, and never clamp the frame to the window edges along the way (that made the camera jerk sideways mid-move). Clamp the shot's target instead.
8. **Timing**: 1 to 1.5 s per move, by distance; ease `bezier(0.45, 0, 0.2, 1)`, a soft start and a softer landing. No springs, no overshoot.
9. **The pointer is not followed.** It moves inside a still frame; its own travel (0.95 s) is drawn smoothly from the marks.

## The opening shot (mood)

Every tutorial opens with one short shot that breaks the calm on purpose (`src/parts/opener.tsx`, picture by `bun run opener --video <id>`): the camera glides low over the app's own drawing (a tree, a fan chart, a kinship path) of the demo family, seen from very close in a steep perspective, in the dark, while the title opens the topic. Manuel asked for it in December 2026 once the rest had become calm.

What it is called: a **hero shot** or **slow reveal** in product films (Apple style), a **flyover** with a wide-angle look when the camera travels over a plane, an **establishing shot** where it opens a topic. In editing terms it is a **pattern interrupt**: a deliberate change of picture that makes people look again. Placed under the title it is a **title sequence** (a cold open would come before the title).

Rules (from product-film and editing guides: Manfrotto on Apple-style tech films, the "cinematic-shot" UI skill, CapCut on B-roll pacing, Soundstripe on low-angle shots):

1. **One per video**, at the opening, while the topic is named. A mood shot works by contrast; a second one makes it a sizzle reel. The app part stays as it is.
2. **Short**: the title scene, one or two bars (about 3 to 4.5 s). Punctuation shots in product films last 2 to 3.5 s, cutaways in tutorials 3 to 6 s.
3. **The app's own picture**, never stock: the drawing that belongs to the topic, taken dark (`colorScheme: "dark"`), laid out at 2560 × 1440 and drawn three times as sharp, so coming close never enlarges pixels. Only the demo family.
4. **Steep but fixed perspective**: plane tilted about 66°, eye distance about 0.4 of the frame width (760 px), magnified about 3 times at the focus. The angle does not change during the shot: no roll, no swoop, no shake.
5. **One straight glide**, along the drawing (from the person into the past, along the path). It eases out of rest over the first third, then keeps a steady speed and is still moving when the shot ends; it never comes to a stop. A slight push towards the plane adds depth. Pace: the focus travels about 350 to 450 CSS px of the page.
6. **Shallow focus**: a sharp band through the focus, the rest out of focus, as with a macro lens. The out-of-focus layer is a copy of the picture at a quarter of the size, blurred once by `scripts/opener.ts` and drawn on the same plane, so it blurs more the nearer it comes. Do not use a CSS `blur()` over the moving 3D plane: it made every frame take seconds (141 frames at half size: almost 6 minutes). Haze in the distance, a warm pool of light on the focus, dark edges, a dark stage (`#0f0f0e`).
7. **Text stays legible**: the title rises 0.7 s in, light on a dark gradient at the bottom, logo in its light tone. Nothing else is to be read in the shot.
8. **Out with a hard cut on the bar** into the light question scene. A crossfade from dark to light passes through a dull grey.

Each tutorial sets `opener: { from, to, turn }` in `src/<id>/index.ts`: two points of the picture in CSS pixels (a still of the picture at a known width helps to read them off) and how far the plane is turned. Text on the plane should read roughly upright at the end (the fan chart's names run along the arcs, so its plane is turned against them), and the shot should end on something that belongs to the topic: the oldest ancestors, the row of children, the term "6th great-grandfather". Check it with stills at frames 20 and 85 before rendering (`bunx remotion still … --frame=85 --scale=0.5`, a few seconds each).

What the five do: open-gedcom flies from Sabine Wolf up her line into the past; add-relatives over the top of the tree where it branches; backup sideways along the row of children; views outward over the fan chart; kinship up the path to the word between the two persons.

## Checking a render

Look at the result, and measure it:

- **Frozen frames during a move** (stutter): dump the video as small grey frames and mark each frame's change against the one before. A move must show change in every frame; a pattern like `OO.OO.` means every third frame stood still. That was the earlier camera averaging a step function at 48 sample points, which only changed when a sample crossed a shot.

  ```sh
  ffmpeg -v error -ss 9 -t 14 -i out/<id>.en.mp4 -vf scale=480:270,format=gray -f rawvideo /tmp/v.gray
  uv run --with numpy python -c "import numpy as n;a=n.fromfile('/tmp/v.gray',n.uint8).reshape(-1,270,480).astype(float);d=abs(n.diff(a,axis=0)).mean(axis=(1,2));print(''.join('.' if x<.05 else 'o' if x<.6 else 'O' for x in d))"
  ```

- **Stills**: `bunx remotion still … --frame=<n> --scale=0.5` before and during a move, side by side, to see framing and what the caption covers.

## Type

- Inter is loaded with its optical-size axis (`public/fonts/inter-latin-opsz-normal.woff2`, wght 100 to 900, opsz 14 to 32). At video sizes Chrome picks the Display cut on its own, which is tighter and finer; the text-size cut at 54 px looked spaced out and cheap. Do not load a weight-only Inter for large type.
- No extra letter-spacing on Inter at these sizes; Bricolage Grotesque headlines get about -0.023 em (`-3` at 132 px).
- Captions on the recording are a floating pill (white, hairline, soft shadow) at the bottom, step number in a dark circle.

## Sound

- The music sets the cuts: every scene is fully in view on the first beat of a bar, the gains come in on the drop or where the drums set in, the logo ("Urahn.") lands on a hit, and the claim follows on the next bar at 0.85 times the speed. Measure a new piece once in `src/parts/music.ts` and check the cuts against the kicks in the rendered mix.
- The music steps back under the voice: 0.32 alone, 0.1 under speech, 1.5 s fades.
- Voice: Kokoro `af_heart` for English, which comes first; German through Piper with `PIPER_MODEL` (the voice Thorsten, CC0; `apps/video/README.md`, "Voice"). "Urahn" in Kokoro's own reading (no IPA override; Manuel found the forced German one awkward). Every line must fit its slot (`bun run voice --video <id> --list`).

## Content

- Only the demo family; no person data goes to any service, also not to the voice.
- Say it when the video shows one of several ways.
- Optional steps are called optional, with a short reason why someone would take them.
- Where a choice has an answer that suits most people, the video takes it and names the other with its cost: the GEDCOM export ticks "Include media files" and says that leaving them out saves space but drops the pictures.

## On YouTube and the site

- Title, description and chapter names differ in shape from video to video (a question, a how-to, a plain phrase); the same template five times reads as machine-made. Links are written without `https://` until the channel has its phone verification, or Studio rejects the description.
- Each language is an upload of its own. Upload its SRT as the subtitles of that language ("with timing"); YouTube's automatic captions stay beside them. Video language the language spoken, not made for kids, altered or synthetic content "No" (the voice is named in the description).
- The YouTube ids are kept per language in two tables: `TUTORIALS` in `apps/site/src/links.ts` (the site's languages, DE and EN) and in `packages/ui/src/components/tutorials/tutorials.ts` (all five; the app plays English where a language has none). `apps/site/src/__tests__/tutorials.test.ts` fails when the two disagree, so a new upload goes into both.
- On urahn.app a tutorial is that entry in `TUTORIALS` (YouTube id per language, poster, length), its texts in `videos.items` of both content files, and its poster in `apps/site/public/video` as `<name>.webp` (1280×720) and `<name>-640.webp`, made from the YouTube thumbnail; a German version has its own `<name>-de.webp` and `<name>-de-640.webp`. The app's posters are in `packages/ui/src/components/tutorials/posters` (`<name>-<locale>.webp` beside the English one). The home page shows only the videos spoken in its language (`videosIn`); an article shows the one in `ARTICLE_VIDEOS` (`pages/guides.ts`). A new place for videos also goes into the privacy page, section "Videos".
