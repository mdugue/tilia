// The music under "Open a GEDCOM file": "20 Galaxies (piano edit)" by
// JMidiBytes, pixabay.com/music/soft-house-20-galaxies-piano-edit-128457,
// under the Pixabay Content License (free, also commercially, no credit
// required; not to be passed on as a file of its own, so it is not
// committed). Put it at `public/music/open-gedcom.mp3`.
//
// Its beat, measured once from the file: the piano intro runs in steady
// quarters at 112 bpm, and the drums come in on beat 64, the first of a
// four-bar phrase; beat 80 opens the next phrase with the same crash.
export const MUSIC = {
  file: "music/open-gedcom.mp3",
  /** Seconds per beat. */
  beat: 60 / 112.005,
  /** Seconds into the file of beat 0. */
  firstBeat: 0.498,
  /** The beat where the drums come in. */
  drop: 64,
} as const;

/** Seconds into the file of beat `n`. */
export const beatInFile = (n: number): number =>
  MUSIC.firstBeat + n * MUSIC.beat;
