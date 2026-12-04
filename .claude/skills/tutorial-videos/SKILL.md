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
- Voice: Kokoro `af_heart`, English first. "Urahn" in Kokoro's own reading (no IPA override; Manuel found the forced German one awkward). Every line must fit its slot (`bun run voice --video <id> --list`).

## Content

- Only the demo family; no person data goes to any service, also not to the voice.
- Say it when the video shows one of several ways.
- Optional steps are called optional, with a short reason why someone would take them.
