// Plain timing helpers, shared by the videos and the scripts beside them.

/** Frames per second of every video. */
export const FPS = 30;

/**
 * The end line is said the way a spot ends: the name alone on the hit,
 * a breath, then the claim on the next bar, slower, with room after it.
 */
export const CLAIM_BEAT = 4;

/** Seconds, rounded to a whole frame. */
export const onFrame = (seconds: number): number =>
  Math.round(seconds * FPS) / FPS;

/** A scene: from when it is fully in view, and how long it fades in before. */
export interface Cut<Name extends string> {
  name: Name;
  /** Seconds of the whole video, on a beat of the music. */
  at: number;
  /** Seconds of crossfade before `at`; 0 is a hard cut. */
  fade: number;
}

/** Where a scene's sequence starts and ends, and how it fades in. */
export interface Placed {
  /** Seconds: the sequence starts here, its fade-in included. */
  from: number;
  /** Seconds: here the next scene is fully in view (or the video ends). */
  to: number;
  fade: number;
}

/** Places the scenes so that each is fully in view on its beat. */
export const arrange = <Name extends string>(
  cuts: Cut<Name>[],
  end: number
): ((name: Name) => Placed) => {
  const placed = new Map<Name, Placed>();
  for (const [index, cut] of cuts.entries()) {
    const next = cuts[index + 1];
    placed.set(cut.name, {
      fade: onFrame(cut.fade),
      from: onFrame(cut.at) - onFrame(cut.fade),
      to: onFrame(next ? next.at : end),
    });
  }
  return (name) => {
    const found = placed.get(name);
    if (!found) {
      throw new Error(`No scene "${name}".`);
    }
    return found;
  };
};

/** A spoken line: its file name, its words and when it is said. */
export interface Line {
  id: string;
  text: string;
  at: number;
  /** Pace of a generated voice, 1 being its own; a slogan is said slower. */
  speed?: number;
  /** How a generated voice says it, in IPA, where its own reading of `text` is not wanted. */
  ipa?: string;
  /** Spoken by a person, not generated: `bun run voice` leaves its file alone. */
  recorded?: boolean;
  /** When the next line starts or the video ends; the subtitle shows until then. */
  until: number;
}

const GAP_S = 0.15;

/** Gives every line the time up to the next one. */
export const lineTimes = (lines: Omit<Line, "until">[], end: number): Line[] =>
  lines.map((line, index) => ({
    ...line,
    until: (lines[index + 1]?.at ?? end) - GAP_S,
  }));

/**
 * The opening shot flies for this share of the title scene and then rests on
 * the picture of the thumbnail, so the words can be read on empty paper.
 */
export const FLIGHT_SHARE = 0.7;
