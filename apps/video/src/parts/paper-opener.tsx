// The opening shot: a small landscape of cut paper that shows what the
// tutorial is about. The camera starts low and close and comes to rest where
// the YouTube thumbnail is taken, so the video begins with the picture people
// clicked on. The scenes are rendered by `scripts/paper` at the root and hold
// no words; clip and still are in `public/paper`.
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { DISPLAY, SANS } from "./brand";
import type { Tone } from "./brand";
import { Logo } from "./logo";
import { FLIGHT_SHARE } from "./timing";

export interface CoverWords {
  lines: readonly [string, string];
  tag: string;
}

interface PaperProps {
  id: string;
  /** Its middle tone is the colour of the words: ink of the topic on pale paper. */
  tone: Tone;
  words: CoverWords;
}

/** The words are laid out on a thumbnail and grow with the frame. */
const THUMBNAIL_WIDTH = 1280;
/** The words come once the flight has left them empty paper, the tag after them. */
const TITLE_AFTER = 0.6 * FLIGHT_SHARE;
const TAG_LATER_S = 0.25;
const RISE_S = 0.5;
const RISE_PX = 26;

const slowingDown = (part: number): number => 1 - (1 - part) ** 3;

/** How far something that starts at `after` has come, from 0 to 1. */
const useArrival = (after: number, moving: boolean): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!moving) {
    return 1;
  }
  return interpolate(frame, [after * fps, (after + RISE_S) * fps], [0, 1], {
    easing: slowingDown,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

const Words = ({
  seconds,
  tone,
  words,
}: {
  /** How long the scene lasts; a still has none, and all words stand. */
  seconds?: number;
  tone: Tone;
  words: CoverWords;
}) => {
  const { width } = useVideoConfig();
  const moving = seconds !== undefined;
  const after = (seconds ?? 0) * TITLE_AFTER;
  const title = useArrival(after, moving);
  const tag = useArrival(after + TAG_LATER_S, moving);
  return (
    <div
      style={{
        color: tone.mid,
        height: 720,
        position: "absolute",
        transform: `scale(${width / THUMBNAIL_WIDTH})`,
        transformOrigin: "0 0",
        width: THUMBNAIL_WIDTH,
      }}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          fontFamily: DISPLAY,
          fontSize: 30,
          fontWeight: 700,
          gap: 12,
          left: 64,
          letterSpacing: -0.6,
          opacity: title,
          position: "absolute",
          top: 50,
        }}
      >
        <Logo size={36} />
        Urahn
      </div>
      <div
        style={{
          fontFamily: DISPLAY,
          fontSize: 76,
          fontWeight: 680,
          left: 64,
          letterSpacing: -2.4,
          lineHeight: 0.98,
          opacity: title,
          position: "absolute",
          top: 146,
          translate: `0 ${(1 - title) * RISE_PX}px`,
          whiteSpace: "nowrap",
        }}
      >
        {words.lines[0]}
        <br />
        {words.lines[1]}
      </div>
      <div
        style={{
          bottom: 56,
          fontFamily: SANS,
          fontSize: 26,
          fontWeight: 550,
          left: 67,
          opacity: tag * 0.86,
          position: "absolute",
          translate: `0 ${(1 - tag) * RISE_PX}px`,
        }}
      >
        {words.tag}
      </div>
    </div>
  );
};

const FULL = { height: "100%", objectFit: "cover", width: "100%" } as const;

/** Where the shot lands, with the words: the YouTube thumbnail. */
export const PaperCover = ({ id, tone, words }: PaperProps) => (
  <AbsoluteFill>
    <Img src={staticFile(`paper/${id}.jpg`)} style={FULL} />
    <Words tone={tone} words={words} />
  </AbsoluteFill>
);

/** The shot under the title of a video. The clip is as long as the scene. */
export const PaperOpener = ({
  id,
  seconds,
  tone,
  words,
}: PaperProps & { seconds: number }) => (
  <AbsoluteFill>
    {/* Behind the clip, for a scene that is a frame longer than it. */}
    <Img src={staticFile(`paper/${id}.jpg`)} style={FULL} />
    <AbsoluteFill>
      <Video muted src={staticFile(`paper/${id}.mp4`)} style={FULL} />
    </AbsoluteFill>
    <Words seconds={seconds} tone={tone} words={words} />
  </AbsoluteFill>
);
