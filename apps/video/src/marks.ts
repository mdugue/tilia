/** A place on the recorded page, in its CSS pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One step of a recording: when it happened (seconds from the first frame) and where. */
export interface Mark {
  id: string;
  t: number;
  box?: Box;
}

/** What `scripts/record.ts` writes next to a video's code. */
export interface Marks {
  /** Length of the recording in seconds. */
  duration: number;
  /** Size of the page in CSS pixels; the video is twice as large. */
  viewport: { width: number; height: number };
  marks: Mark[];
}
