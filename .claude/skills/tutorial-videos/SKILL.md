---
name: tutorial-videos
description: Makes and revises the Urahn tutorial videos in apps/video (Playwright recording, Remotion video, Kokoro voice, music on the beat, topic colours) and their YouTube side (thumbnails, end screens, playlists). Use when adding a tutorial, changing its camera, captions, texts, voice, music, colour or typography, when making its thumbnail or uploading it, or when a video looks hectic, stutters or sounds wrong.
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

## The topic's colour

Every tutorial has a colour of its own, the same in every language (Manuel, 2026-12-09): views blue, kinship berry, open-gedcom forest, backup umber (`backup`), add-relatives petrol. The tones are `TONES` in `src/parts/brand.ts` (deep, mid, high) and a tutorial names its own in `src/<id>/index.ts` (`tone`). The scenes around the recording stand on `toneGround(tone)`, the opening picture is taken on the tone's dark, and text on it uses `ON_TONE`. A new tutorial takes a new tone that sits apart from the others in the playlist; it never reuses one, and it is never the old linden green.

## Thumbnails (look A, "Licht-Objekt")

Manuel's pick (2026-12-09): one lit object on the topic's dark colour, a short headline in Bricolage, the ring mark, grain. The object stands for the topic: views a fan, kinship a gold path between two cards, open-gedcom a .ged page, backup file cards, add-relatives a card with a "+" slot. The generator is in the project folder `social/youtube-thumbs/source/gen2.cjs` (`node gen2.cjs <outDir> [topic…]`, needs `assets/` with the fonts and `fan.png`), the files are `social/youtube-thumbs/look-a/<topic>.<lang>.png` (1280×720), the headline in each language. A new tutorial gets an object and an entry there before it is uploaded; the site poster is made from the English one.

## End screen

Every tutorial ends on the logo with the top corners free for an end screen (Manuel asked for it, 2026-12-09): top left the next tutorial in the same language, top right Subscribe, both for the last 7 s (5 s where the closing is shorter). The next one follows the playlist and the last leads back to the first (English: open-gedcom, add-relatives, views, kinship, backup; the others without add-relatives). In Studio's End screen editor "Import from latest video" brings both elements at the right place and time (counted from the end); then only the video element is changed ("Choose specific video"). Studio writes times as seconds:frames, minutes:seconds:frames for a video of 60 s and longer. A new video in the middle of a playlist changes the end screen of the one before it. Cards (pop-ups during the video) are not used so far.

## Checking a render

Look at the result, and measure it:

- **Frozen frames during a move** (stutter): dump the video as small grey frames and mark each frame's change against the one before. A move must show change in every frame; a pattern like `OO.OO.` means every third frame stood still. That was the earlier camera averaging a step function at 48 sample points, which only changed when a sample crossed a shot. The same test on the recording itself (`ffmpeg -ss <mark> -t 1.4 -i public/recordings/<id>.<lang>.mp4 -vf mpdecimate,showinfo -f null -`) once found every sixth frame repeated: the concat demuxer had put the frames on a 25 fps grid. The recorder now lays them on the 30 fps grid itself.

How the recorder handles time (`scripts/recorder.ts`), learned the hard way on 2026-12-07/08:

- Chromium's screencast paints only about twenty frames a second at double scale, and the app's glides last 0.24 s. So the recording runs `SLOW` (4) times slower and its frames are put back at full speed: pauses, travel and typing take `SLOW` times longer in the browser, and every frame of the video is a frame of its own.
- Slowing the recording alone does not make a motion longer in the video, only smoother: slowed by 4 and sped up by 4 is the same quarter second. To make the app's motion readable, its clocks run `SLOW * MOTION` slower (`MOTION` = 2): an init script scales `performance.now` and the frame times, and sets `playbackRate` on every CSS and script animation as it starts.
- Never use CDP `Animation.setPlaybackRate`: it also slows `::view-transition` animations, and those then stood still half way until the next click (fan chart half drawn, the last switch of the views video showing nothing). Page changes keep their own pace.
- `session.scroll` eases in and out (never wheel steps); its `ms` is video time. After any change to the recorder, look at stills of every step of every video, not only at the part you changed.
- The recorder serves `apps/web/dist`, not the source. After merging main or changing the app, run `bun run --filter @urahn/web build` before recording, or the video shows the old app (2026-12-08: a pedigree fix was merged and the first new recording still showed the old pedigree).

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
- Every tutorial has a piece of its own, the same in every language (Manuel, 2026-12-07): open-gedcom `galaxies` (piano, the published one), add-relatives `prettyjohn` (soft lo-fi, 90 bpm), kinship `zephira` (lo-fi, 80 bpm, with breaks), backup `blesk`, views `chill`. The pieces Manuel collects are in the project folder `videos/music/`; a trap, a hip-hop and a sport piece there run only 32 to 54 s, too short for a tutorial of about a minute, so they wait for Shorts.
- The music steps back under the voice: 0.32 alone, 0.1 under speech, 1.5 s fades.
- Voice: Kokoro `af_heart`, English first. "Urahn" in Kokoro's own reading (no IPA override; Manuel found the forced German one awkward). Every line must fit its slot (`bun run voice --video <id> --list`). Other languages (Manuel, 2026-12-07): Azure Speech, German Seraphina HD and Spanish Ximena HD read as they are (HD read "Urahn" best, "Ur-Ahn" with the stress on "Ur", never like "Uran"), French Vivienne and Portuguese Thalita in the standard voices (Thalita HD sounded harsh). The French text names Geneanet and Heredis, not MyHeritage and RootsMagic.

## Content

- Only the demo family appears. Services (a speech service, say) may be used to make a video: the rule that nothing goes to a service is about family data while the app runs.
- Say it when the video shows one of several ways.
- On point (Manuel, 2026-12-07): say what to do and what it gives, nothing a viewer sees for themselves or does not need. No explaining a preset ("choose the two people", not who is already on the left), no inner workings (folded paths, kept unknown tags, change history), no trade-off of an option nobody asked about, no hedged opener ("one way to …"). A step may stay silent while the music carries the picture. Once per video is enough for anything, the closing benefits included.
- Nothing that sounds like a limit the app does not have: distant relatives are "many generations", not "eight". Show the simple case first and then one that shows off (kinship: her uncle, then a half great-uncle nine generations back, related in two ways), each with its picture well in frame.
- Each step follows from the one before and says what the picture shows now ("click her mother, and everything centers on her"; "the tree keeps her at the center"), never a cryptic aside like "now around her". No childish phrasing ("anyone can go in the middle"), and no word cut to a dangling hyphen ("Stief-").
- Optional steps are called optional, with a short reason why someone would take them.
- A step must change something a viewer can see. In the views video the switch between 4 and 5 generations of the pedigree only touched a column hidden behind the side panel, so the step was dropped (2026-12-08).
- Where a choice has an answer that suits most people, the video takes it and says what it gives: the GEDCOM export ticks "Include media files" ("and your photos come along").

## On YouTube and the site

- Title, description and chapter names differ in shape from video to video (a question, a how-to, a plain phrase); the same template five times reads as machine-made. Links carry `https://` (the channel is verified). German descriptions link urahn.app, every other language urahn.app/en/.
- Every language is a video of its own, with its own title, description, tags, thumbnail and SRT in its language; metadata of the 2026-12-08 uploads in the project folder `videos/youtube/sprachen/metadata.json`. Upload the SRT as subtitles ("with timing"); YouTube's automatic captions stay beside them. Afterwards check every video's `captionTracks` (one upload lost its SRT). Video language as spoken, not made for kids, altered or synthetic content "No" (the voice is named in the description).
- Each language has its own public playlist, videos in playlist order (open-gedcom, add-relatives in English, views, kinship, backup); the channel's Home tab has one row per playlist. Ids, playlists and how uploads are done from the cloud (Studio in Chrome) are in the project folder `videos/youtube/sprachen/published.md`. A replaced video is set to unlisted and taken out of its playlist, not deleted.
- The YouTube ids are kept per language in two tables: `TUTORIALS` in `apps/site/src/links.ts` (the site's languages, DE and EN) and in `packages/ui/src/components/tutorials/tutorials.ts` (all five; the app plays English where a language has none). `apps/site/src/__tests__/tutorials.test.ts` fails when the two disagree, so a new upload goes into both.
- On urahn.app a tutorial is that entry in `TUTORIALS` (YouTube id per language, poster, length), its texts in `videos.items` of both content files, and its poster in `apps/site/public/video` as `<name>.webp` (1280×720) and `<name>-640.webp`, made from the YouTube thumbnail; a German version has its own `<name>-de.webp` and `<name>-de-640.webp`. The app's posters are in `packages/ui/src/components/tutorials/posters` (`<name>-<locale>.webp` beside the English one). The home page shows only the videos spoken in its language (`videosIn`); an article shows the one in `ARTICLE_VIDEOS` (`pages/guides.ts`). A new place for videos also goes into the privacy page, section "Videos".
