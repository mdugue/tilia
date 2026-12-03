// Plain timing helpers, shared by the videos and the scripts beside them.

export interface Scene {
  /** Seconds, including the crossfade into the next scene. */
  length: number;
}

/** When scene `name` starts, when neighbours overlap by `fade` seconds. */
export const sceneStart = <Name extends string>(
  scenes: Record<Name, Scene>,
  fade: number,
  name: Name
): number => {
  let start = 0;
  for (const key in scenes) {
    if (!Object.hasOwn(scenes, key)) {
      continue;
    }
    if (key === name) {
      return start;
    }
    start += scenes[key].length - fade;
  }
  return start;
};

/** A spoken line: its file name, its words and when it is said. */
export interface Line {
  id: string;
  text: string;
  at: number;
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
