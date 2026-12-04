// The music under the videos, each piece measured once from its file: its
// tempo, where its beats fall, and the two moments a video is cut to. The
// gains come in on `gains`, the logo on `logo`, a strong hit (kick, crash or
// where the drums set in), and the video ends `tail` beats later. Every
// scene before them is fully in view on the first beat of a bar.
//
// All pieces are under the Pixabay Content License (pixabay.com/service/
// license-summary): free, also commercially, no credit required, but not to
// be passed on as a file of their own, so they are not committed. Put each
// at its `file` under `public/`. YouTube may still claim one through
// Content ID; the licence is the answer to that claim.
//
// To measure a new piece: convert it to mono floats
// (`ffmpeg -i x.mp3 -ac 1 -ar 22050 -f f32le x.f32`), find tempo and phase
// from its onsets, then look at the kicks (energy below 150 Hz) to see
// where bars and phrases start. Check the result in the rendered video.

export interface Track {
  file: string;
  /** Seconds per beat. */
  beat: number;
  /** Seconds into the file of beat 0, the first beat of a bar. */
  firstBeat: number;
  /** The beat of the file where the gains come in, the first of a bar. */
  gains: number;
  /** The beat of the file where the logo comes in, on a hit. */
  logo: number;
  /** Beats after the logo until the video ends. */
  tail: number;
}

const BEATS_PER_MINUTE = 60;

export const TRACKS = {
  /**
   * "20 Galaxies (piano edit)" by JMidiBytes,
   * pixabay.com/music/soft-house-20-galaxies-piano-edit-128457. The piano
   * runs in steady quarters at 112 bpm; the drums come in on beat 64, the
   * first of a four-bar phrase, and beat 80 opens the next one with the
   * same crash.
   */
  galaxies: {
    beat: BEATS_PER_MINUTE / 112.005,
    file: "music/galaxies.mp3",
    firstBeat: 0.498,
    gains: 64,
    logo: 80,
    tail: 16,
  },
  /**
   * "Lo-fi Music" by Blesksound, Pixabay item 640993 (downloaded as
   * `blesksound-lo-fi-music-640993.mp3`), 78 bpm. After a breakdown the
   * drums return on beat 140; phrases of sixteen beats open with a heavy
   * kick on 172 and 204, where the beat also grows denser, so the logo
   * lands there.
   */
  blesk: {
    beat: BEATS_PER_MINUTE / 77.996,
    file: "music/blesk.mp3",
    firstBeat: 3.234,
    gains: 192,
    logo: 204,
    tail: 12,
  },
  /**
   * "Lo-fi Chill" by Kulakovka, Pixabay item 620585 (downloaded as
   * `kulakovka-lo-fi-chill-620585.mp3`), 81 bpm. The drums set in on beat 16; every sixteenth beat opens a
   * phrase with a kick, the last on 128, after which only the quiet outro
   * plays: the logo comes in on that last kick, the claim over the outro.
   */
  chill: {
    beat: BEATS_PER_MINUTE / 81,
    file: "music/chill.mp3",
    firstBeat: 0.003,
    gains: 116,
    logo: 128,
    tail: 12,
  },
} as const satisfies Record<string, Track>;

/** Seconds into the file of beat `n` of `track`. */
export const beatInFile = (track: Track, n: number): number =>
  track.firstBeat + n * track.beat;
